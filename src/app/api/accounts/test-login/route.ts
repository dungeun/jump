import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getWebSocketHub } from '@/lib/websocket-hub'
import { z } from 'zod'
import crypto from 'crypto'

const testLoginSchema = z.object({
  accountId: z.string().min(1, '계정 ID는 필수입니다'),
  testType: z.enum(['MANUAL', 'AUTO', 'SCHEDULED']).default('MANUAL'),
  agentId: z.string().optional(), // 특정 에이전트 지정
})

// 로그인 테스트 실행
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { accountId, testType, agentId } = testLoginSchema.parse(body)

    // 계정 정보 조회
    const account = await prisma.account.findUnique({
      where: { id: accountId },
      include: {
        site: {
          include: {
            siteConfigs: true,
            botPatterns: true,
            siteLimits: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    if (!account) {
      return NextResponse.json(
        { error: '존재하지 않는 계정입니다' },
        { status: 404 }
      )
    }

    if (!account.isActive) {
      return NextResponse.json(
        { error: '비활성화된 계정입니다' },
        { status: 400 }
      )
    }

    // 이미 진행 중인 테스트가 있는지 확인
    const ongoingTest = await prisma.loginTest.findFirst({
      where: {
        accountId,
        status: { in: ['PENDING', 'RUNNING'] }
      }
    })

    if (ongoingTest) {
      return NextResponse.json(
        { error: '이미 진행 중인 테스트가 있습니다' },
        { status: 409 }
      )
    }

    // 로그인 테스트 레코드 생성
    const testId = crypto.randomUUID()
    const loginTest = await prisma.loginTest.create({
      data: {
        id: testId,
        accountId,
        testType,
        status: 'PENDING',
        agentId
      }
    })

    // WebSocket을 통해 에이전트에게 테스트 요청 전송
    const wsHub = getWebSocketHub()
    if (wsHub) {
      const testTask = {
        taskId: testId,
        type: 'LOGIN_TEST',
        accountId,
        siteConfig: {
          url: account.site.url,
          loginUrl: account.site.loginUrl,
          selectors: account.site.siteConfigs.find(c => c.configType === 'LOGIN_SELECTORS')?.configData,
          botPatterns: account.site.botPatterns.filter(p => p.isActive),
          limits: account.site.siteLimits.filter(l => l.isActive)
        },
        credentials: {
          username: account.username,
          password: account.password // 에이전트에서 복호화 필요
        },
        priority: 10, // 로그인 테스트는 높은 우선순위
        agentId, // 특정 에이전트 지정 (선택사항)
        timeout: 60000 // 60초 타임아웃
      }

      await wsHub.queueJumpTask(testTask)

      // 테스트 상태를 RUNNING으로 업데이트
      await prisma.loginTest.update({
        where: { id: testId },
        data: {
          status: 'RUNNING',
          startTime: new Date()
        }
      })
    } else {
      // WebSocket 연결이 없으면 실패 처리
      await prisma.loginTest.update({
        where: { id: testId },
        data: {
          status: 'ERROR',
          errorMessage: 'WebSocket 연결을 찾을 수 없습니다',
          endTime: new Date()
        }
      })

      return NextResponse.json(
        { error: 'WebSocket 연결을 찾을 수 없습니다' },
        { status: 503 }
      )
    }

    return NextResponse.json({
      testId,
      message: '로그인 테스트가 시작되었습니다',
      status: 'RUNNING',
      account: {
        id: account.id,
        username: account.username,
        siteName: account.site.name,
        siteUrl: account.site.url
      }
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('로그인 테스트 시작 오류:', error)
    return NextResponse.json(
      { error: '로그인 테스트 시작 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 로그인 테스트 결과 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const testId = searchParams.get('testId')
    const accountId = searchParams.get('accountId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    const skip = (page - 1) * limit

    let where: any = {}

    if (testId) {
      // 특정 테스트 결과 조회
      where.id = testId
    } else if (accountId) {
      // 특정 계정의 모든 테스트 결과 조회
      where.accountId = accountId
    }

    const [tests, total] = await Promise.all([
      prisma.loginTest.findMany({
        where,
        skip,
        take: limit,
        include: {
          account: {
            include: {
              site: {
                select: {
                  id: true,
                  name: true,
                  url: true
                }
              },
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.loginTest.count({ where })
    ])

    return NextResponse.json({
      tests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('로그인 테스트 결과 조회 오류:', error)
    return NextResponse.json(
      { error: '로그인 테스트 결과 조회 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 로그인 테스트 결과 업데이트 (WebSocket에서 호출)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { testId, status, responseTime, errorMessage, errorCode, botDetected, captchaDetected, ipAddress, userAgent, metadata } = body

    if (!testId) {
      return NextResponse.json(
        { error: '테스트 ID는 필수입니다' },
        { status: 400 }
      )
    }

    // 테스트 결과 업데이트
    const updatedTest = await prisma.loginTest.update({
      where: { id: testId },
      data: {
        status,
        endTime: ['SUCCESS', 'FAILED', 'ERROR'].includes(status) ? new Date() : undefined,
        responseTime,
        errorMessage,
        errorCode,
        botDetected,
        captchaDetected,
        ipAddress,
        userAgent,
        metadata
      },
      include: {
        account: true
      }
    })

    // 성공한 경우 계정 상태 업데이트
    if (status === 'SUCCESS') {
      await prisma.account.update({
        where: { id: updatedTest.accountId },
        data: {
          loginStatus: 'SUCCESS',
          lastTestAt: new Date(),
          isVerified: true,
          lastLogin: new Date()
        }
      })
    } else if (status === 'FAILED' || status === 'ERROR') {
      await prisma.account.update({
        where: { id: updatedTest.accountId },
        data: {
          loginStatus: status,
          lastTestAt: new Date(),
          isVerified: false
        }
      })
    }

    return NextResponse.json({
      message: '로그인 테스트 결과가 업데이트되었습니다',
      test: updatedTest
    })

  } catch (error) {
    console.error('로그인 테스트 결과 업데이트 오류:', error)
    return NextResponse.json(
      { error: '로그인 테스트 결과 업데이트 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
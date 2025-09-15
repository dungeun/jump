import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const createJumpLogSchema = z.object({
  userId: z.string().min(1, '사용자 ID는 필수입니다'),
  siteId: z.string().min(1, '사이트 ID는 필수입니다'),
  accountId: z.string().min(1, '계정 ID는 필수입니다'),
  status: z.enum(['PENDING', 'RUNNING', 'SUCCESS', 'FAILED', 'CANCELLED']).optional().default('PENDING'),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  agentId: z.string().optional(),
})

// 점프 로그 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const siteId = searchParams.get('siteId')
    const accountId = searchParams.get('accountId')
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const skip = (page - 1) * limit

    const where: any = {}

    if (userId) {
      where.userId = userId
    }

    if (siteId) {
      where.siteId = siteId
    }

    if (accountId) {
      where.accountId = accountId
    }

    if (status) {
      where.status = status
    }

    if (startDate || endDate) {
      where.startTime = {}
      if (startDate) {
        where.startTime.gte = new Date(startDate)
      }
      if (endDate) {
        where.startTime.lte = new Date(endDate)
      }
    }

    const [jumpLogs, total] = await Promise.all([
      prisma.jumpLog.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          site: {
            select: {
              id: true,
              name: true,
              url: true,
              category: true
            }
          },
          account: {
            select: {
              id: true,
              username: true,
              accountName: true
            }
          }
        },
        orderBy: { startTime: 'desc' }
      }),
      prisma.jumpLog.count({ where })
    ])

    // 통계 계산
    const stats = await prisma.jumpLog.groupBy({
      by: ['status'],
      where,
      _count: {
        status: true
      }
    })

    const statusCounts = stats.reduce((acc, stat) => ({
      ...acc,
      [stat.status]: stat._count.status
    }), {
      PENDING: 0,
      RUNNING: 0,
      SUCCESS: 0,
      FAILED: 0,
      CANCELLED: 0
    })

    return NextResponse.json({
      jumpLogs,
      stats: {
        total,
        ...statusCounts,
        successRate: total > 0 ? ((statusCounts.SUCCESS / total) * 100).toFixed(2) : 0
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('점프 로그 조회 오류:', error)
    return NextResponse.json(
      { error: '점프 로그를 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 새 점프 로그 생성 (점프 시작)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = createJumpLogSchema.parse(body)

    // 계정 확인
    const account = await prisma.account.findUnique({
      where: { id: validatedData.accountId },
      include: { site: true }
    })

    if (!account) {
      return NextResponse.json(
        { error: '존재하지 않는 계정입니다' },
        { status: 400 }
      )
    }

    // 권한 확인
    if (account.userId !== validatedData.userId) {
      return NextResponse.json(
        { error: '권한이 없는 계정입니다' },
        { status: 403 }
      )
    }

    // 쿨다운 체크
    const cooldown = await prisma.accountCooldown.findUnique({
      where: { accountId: validatedData.accountId }
    })

    if (cooldown && cooldown.nextAvailable > new Date()) {
      return NextResponse.json(
        {
          error: '쿨다운 중입니다',
          nextAvailable: cooldown.nextAvailable
        },
        { status: 429 }
      )
    }

    // 점프 로그 생성
    const jumpLog = await prisma.jumpLog.create({
      data: {
        ...validatedData,
        status: 'RUNNING',
        startTime: new Date()
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        site: {
          select: {
            id: true,
            name: true,
            url: true
          }
        },
        account: {
          select: {
            id: true,
            username: true,
            accountName: true
          }
        }
      }
    })

    // 쿨다운 업데이트
    const nextAvailable = new Date()
    nextAvailable.setMinutes(nextAvailable.getMinutes() + (account.site.cooldownMinutes || 10))

    await prisma.accountCooldown.upsert({
      where: { accountId: validatedData.accountId },
      create: {
        accountId: validatedData.accountId,
        lastJump: new Date(),
        nextAvailable,
        jumpCount: 1
      },
      update: {
        lastJump: new Date(),
        nextAvailable,
        jumpCount: { increment: 1 }
      }
    })

    return NextResponse.json(jumpLog, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('점프 로그 생성 오류:', error)
    return NextResponse.json(
      { error: '점프 로그 생성 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 점프 로그 업데이트 (점프 완료/실패 처리)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { jumpLogId, status, error, executionTime, success, message } = body

    if (!jumpLogId) {
      return NextResponse.json(
        { error: '점프 로그 ID가 필요합니다' },
        { status: 400 }
      )
    }

    const jumpLog = await prisma.jumpLog.findUnique({
      where: { id: jumpLogId }
    })

    if (!jumpLog) {
      return NextResponse.json(
        { error: '존재하지 않는 점프 로그입니다' },
        { status: 404 }
      )
    }

    const updatedJumpLog = await prisma.jumpLog.update({
      where: { id: jumpLogId },
      data: {
        status,
        endTime: new Date(),
        error,
        executionTime,
        success,
        message
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        site: {
          select: {
            id: true,
            name: true,
            url: true
          }
        },
        account: {
          select: {
            id: true,
            username: true,
            accountName: true
          }
        }
      }
    })

    // 사이트 제한 업데이트
    if (status === 'SUCCESS') {
      const siteLimit = await prisma.siteLimit.findUnique({
        where: {
          siteId_limitType: {
            siteId: jumpLog.siteId,
            limitType: 'DAILY_VISITS'
          }
        }
      })

      if (siteLimit) {
        // 날짜가 바뀌었으면 리셋
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        if (!siteLimit.resetTime || siteLimit.resetTime < today) {
          await prisma.siteLimit.update({
            where: { id: siteLimit.id },
            data: {
              currentValue: 1,
              resetTime: new Date(today.getTime() + 24 * 60 * 60 * 1000)
            }
          })
        } else {
          await prisma.siteLimit.update({
            where: { id: siteLimit.id },
            data: {
              currentValue: { increment: 1 }
            }
          })
        }
      }
    }

    return NextResponse.json(updatedJumpLog)
  } catch (error) {
    console.error('점프 로그 업데이트 오류:', error)
    return NextResponse.json(
      { error: '점프 로그 업데이트 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 점프 로그 삭제
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const jumpLogId = searchParams.get('id')

    if (!jumpLogId) {
      return NextResponse.json(
        { error: '점프 로그 ID가 필요합니다' },
        { status: 400 }
      )
    }

    await prisma.jumpLog.delete({
      where: { id: jumpLogId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('점프 로그 삭제 오류:', error)
    return NextResponse.json(
      { error: '점프 로그 삭제 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// 특정 사이트의 계정 목록 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') // verified, unverified, failed

    const skip = (page - 1) * limit

    // 사이트 존재 확인
    const site = await prisma.site.findUnique({
      where: { id: params.id }
    })

    if (!site) {
      return NextResponse.json(
        { error: '존재하지 않는 사이트입니다' },
        { status: 404 }
      )
    }

    const where: any = {
      siteId: params.id
    }

    // 사용자별 필터
    if (userId) {
      where.userId = userId
    }

    // 상태별 필터
    if (status) {
      switch (status) {
        case 'verified':
          where.isVerified = true
          break
        case 'unverified':
          where.isVerified = false
          break
        case 'failed':
          where.loginStatus = 'FAILED'
          break
      }
    }

    // 검색 조건
    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' as const } },
        { accountName: { contains: search, mode: 'insensitive' as const } },
        { user: { name: { contains: search, mode: 'insensitive' as const } } },
        { user: { email: { contains: search, mode: 'insensitive' as const } } },
      ]
    }

    const [accounts, total] = await Promise.all([
      prisma.account.findMany({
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
          loginTests: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              status: true,
              endTime: true,
              botDetected: true,
              captchaDetected: true,
              responseTime: true
            }
          },
          _count: {
            select: {
              schedules: true,
              jumpLogs: true,
              loginTests: true
            }
          }
        },
        orderBy: [
          { accountOrder: 'asc' },
          { createdAt: 'desc' }
        ]
      }),
      prisma.account.count({ where })
    ])

    // 계정별 통계 정보 추가
    const accountsWithStats = accounts.map(account => {
      const latestTest = account.loginTests[0]

      return {
        ...account,
        password: undefined, // 비밀번호 제외
        latestTest: latestTest || null,
        totalSchedules: account._count.schedules,
        totalJumps: account._count.jumpLogs,
        totalTests: account._count.loginTests,
        lastTestStatus: latestTest?.status || null,
        lastTestTime: latestTest?.endTime || null
      }
    })

    return NextResponse.json({
      accounts: accountsWithStats,
      site: {
        id: site.id,
        name: site.name,
        url: site.url,
        category: site.category,
        botProtection: site.botProtection,
        maxDailyVisits: site.maxDailyVisits,
        cooldownMinutes: site.cooldownMinutes
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('사이트별 계정 목록 조회 오류:', error)
    return NextResponse.json(
      { error: '계정 목록을 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
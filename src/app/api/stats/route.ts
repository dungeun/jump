import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// 대시보드 통계 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'today' // today, week, month, all

    // 기간 계산
    let startDate = new Date()
    switch (period) {
      case 'today':
        startDate.setHours(0, 0, 0, 0)
        break
      case 'week':
        startDate.setDate(startDate.getDate() - 7)
        break
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1)
        break
      case 'all':
        startDate = new Date(0)
        break
    }

    // 사용자 통계
    const [totalUsers, activeUsers, newUsers] = await Promise.all([
      prisma.user.count({
        where: { role: 'USER' }
      }),
      prisma.user.count({
        where: {
          role: 'USER',
          subscription: {
            active: true
          }
        }
      }),
      prisma.user.count({
        where: {
          role: 'USER',
          createdAt: { gte: startDate }
        }
      })
    ])

    // 구독 통계
    const [basicSubscriptions, premiumSubscriptions] = await Promise.all([
      prisma.subscription.count({
        where: {
          active: true,
          plan: 'BASIC'
        }
      }),
      prisma.subscription.count({
        where: {
          active: true,
          plan: 'PREMIUM'
        }
      })
    ])

    // 매출 통계
    const revenueData = await prisma.payment.aggregate({
      where: {
        status: 'APPROVED',
        paymentDate: { gte: startDate }
      },
      _sum: {
        amount: true
      },
      _count: {
        id: true
      }
    })

    const monthlyRevenue = await prisma.payment.aggregate({
      where: {
        status: 'APPROVED',
        paymentDate: {
          gte: new Date(new Date().setDate(1))
        }
      },
      _sum: {
        amount: true
      }
    })

    // 결제 대기 통계
    const pendingPayments = await prisma.payment.count({
      where: {
        status: 'PENDING'
      }
    })

    const pendingAmount = await prisma.payment.aggregate({
      where: {
        status: 'PENDING'
      },
      _sum: {
        amount: true
      }
    })

    // 점프 통계
    const jumpStats = await prisma.jumpLog.groupBy({
      by: ['status'],
      where: {
        startTime: { gte: startDate }
      },
      _count: {
        status: true
      }
    })

    const jumpCounts = jumpStats.reduce((acc, stat) => ({
      ...acc,
      [stat.status]: stat._count.status
    }), {
      PENDING: 0,
      RUNNING: 0,
      SUCCESS: 0,
      FAILED: 0,
      CANCELLED: 0
    })

    const totalJumps = Object.values(jumpCounts).reduce((a: number, b: number) => a + b, 0) as number

    // 사이트 통계
    const [totalSites, activeSites] = await Promise.all([
      prisma.site.count(),
      prisma.site.count({
        where: { isActive: true }
      })
    ])

    // 계정 통계
    const [totalAccounts, verifiedAccounts] = await Promise.all([
      prisma.account.count(),
      prisma.account.count({
        where: { isVerified: true }
      })
    ])

    // 스케줄 통계
    const [totalSchedules, activeSchedules] = await Promise.all([
      prisma.schedule.count(),
      prisma.schedule.count({
        where: { isActive: true }
      })
    ])

    // 최근 가입 사용자
    const recentUsers = await prisma.user.findMany({
      where: { role: 'USER' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        subscription: {
          select: {
            active: true,
            plan: true
          }
        }
      }
    })

    // 최근 결제
    const recentPayments = await prisma.payment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    // 인기 사이트 (점프 수 기준)
    const popularSites = await prisma.site.findMany({
      take: 5,
      orderBy: {
        jumpLogs: {
          _count: 'desc'
        }
      },
      select: {
        id: true,
        name: true,
        url: true,
        category: true,
        _count: {
          select: {
            jumpLogs: true,
            accounts: true
          }
        }
      }
    })

    return NextResponse.json({
      users: {
        total: totalUsers,
        active: activeUsers,
        new: newUsers,
        recent: recentUsers
      },
      subscriptions: {
        basic: basicSubscriptions,
        premium: premiumSubscriptions,
        total: basicSubscriptions + premiumSubscriptions,
        basicRevenue: basicSubscriptions * 100000,
        premiumRevenue: premiumSubscriptions * 200000
      },
      revenue: {
        total: revenueData._sum.amount || 0,
        monthly: monthlyRevenue._sum.amount || 0,
        transactions: revenueData._count.id,
        pending: pendingAmount._sum.amount || 0,
        pendingCount: pendingPayments
      },
      jumps: {
        total: totalJumps,
        success: jumpCounts.SUCCESS,
        failed: jumpCounts.FAILED,
        running: jumpCounts.RUNNING,
        pending: jumpCounts.PENDING,
        cancelled: jumpCounts.CANCELLED,
        successRate: totalJumps > 0 ? ((jumpCounts.SUCCESS / totalJumps) * 100).toFixed(2) : 0
      },
      sites: {
        total: totalSites,
        active: activeSites,
        popular: popularSites
      },
      accounts: {
        total: totalAccounts,
        verified: verifiedAccounts,
        verificationRate: totalAccounts > 0 ? ((verifiedAccounts / totalAccounts) * 100).toFixed(2) : 0
      },
      schedules: {
        total: totalSchedules,
        active: activeSchedules
      },
      recentPayments,
      period
    })
  } catch (error) {
    console.error('통계 조회 오류:', error)
    return NextResponse.json(
      { error: '통계를 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
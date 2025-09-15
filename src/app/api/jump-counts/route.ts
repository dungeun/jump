import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // 사용자별 점프 사용 현황 조회
    const users = await prisma.user.findMany({
      where: {
        role: 'USER'
      },
      include: {
        subscription: true,
        payments: {
          where: {
            status: 'APPROVED'
          }
        },
        jumpLogs: {
          select: {
            id: true
          }
        },
        _count: {
          select: {
            jumpLogs: true
          }
        }
      }
    })

    // 점프 히스토리 조회 (최근 50개)
    const jumpHistory = await prisma.payment.findMany({
      take: 50,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    })

    // 사용자별 점프 데이터 계산
    const userJumpData = users.map(user => {
      // 총 구매한 점프 수 계산 (승인된 결제만)
      const totalPurchased = user.payments.reduce((sum, payment) => {
        const jumps = payment.plan === 'PREMIUM' ? 2000 : 1000
        return sum + jumps
      }, 0)

      // 사용한 점프 수
      const usedJumps = user._count.jumpLogs

      // 남은 점프 수
      const remainingJumps = totalPurchased - usedJumps

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        subscription: user.subscription,
        totalPurchased,
        usedJumps,
        remainingJumps,
        usageRate: totalPurchased > 0 ? (usedJumps / totalPurchased) * 100 : 0
      }
    })

    return NextResponse.json({
      users: userJumpData,
      history: jumpHistory
    })
  } catch (error) {
    console.error('Error fetching jump counts:', error)
    return NextResponse.json(
      { error: 'Failed to fetch jump counts' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { userId, amount, type, reason, adminId } = body

    // 유효성 검사
    if (!userId || !amount || !type || !reason) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // 사용자 조회
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        payments: {
          where: {
            status: 'APPROVED'
          }
        },
        _count: {
          select: {
            jumpLogs: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // 현재 점프 수 계산
    const totalPurchased = user.payments.reduce((sum, payment) => {
      const jumps = payment.plan === 'PREMIUM' ? 2000 : 1000
      return sum + jumps
    }, 0)
    const currentJumps = totalPurchased - user._count.jumpLogs

    // 차감 시 잔액 확인
    if (type === 'subtract' && currentJumps < amount) {
      return NextResponse.json(
        { error: 'Insufficient jump count' },
        { status: 400 }
      )
    }

    // 점프 추가/차감 처리
    if (type === 'add') {
      // 추가는 결제 레코드로 처리
      await prisma.payment.create({
        data: {
          userId,
          amount: Math.floor(amount / 10), // 10원당 1개 점프
          plan: amount >= 2000 ? 'PREMIUM' : 'BASIC',
          status: 'APPROVED',
          paymentDate: new Date(),
          approvedBy: adminId,
          approvedAt: new Date(),
          metadata: {
            type: 'manual_add',
            reason,
            adminId,
            jumpCount: amount
          }
        }
      })
    } else {
      // 차감은 점프 로그로 처리 (가상의 사용 기록 생성)
      for (let i = 0; i < amount; i++) {
        await prisma.jumpLog.create({
          data: {
            userId,
            siteId: user.payments[0]?.id || 'cmfkzwy010004ue2egbqmsv8w', // 임시 사이트 ID
            accountId: user.payments[0]?.id || 'cmfkzwyd3000kue2e92bgh0su', // 임시 계정 ID
            status: 'SUCCESS',
            startTime: new Date(),
            endTime: new Date(),
            success: true,
            message: `Manual deduction: ${reason}`,
            metadata: {
              type: 'manual_subtract',
              reason,
              adminId
            }
          }
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully ${type === 'add' ? 'added' : 'subtracted'} ${amount} jumps`
    })
  } catch (error) {
    console.error('Error updating jump count:', error)
    return NextResponse.json(
      { error: 'Failed to update jump count' },
      { status: 500 }
    )
  }
}
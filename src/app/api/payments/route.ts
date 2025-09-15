import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const createPaymentSchema = z.object({
  userId: z.string().min(1, '사용자 ID는 필수입니다'),
  amount: z.number().min(1, '결제 금액은 0보다 커야 합니다'),
  plan: z.enum(['BASIC', 'PREMIUM'], { required_error: '플랜을 선택해주세요' }),
  metadata: z.record(z.any()).optional(),
})

const updatePaymentSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
  approvedBy: z.string().optional(),
  rejectReason: z.string().optional(),
})

// 결제 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const skip = (page - 1) * limit

    const where: any = {}

    // 사용자별 필터
    if (userId) {
      where.userId = userId
    }

    // 상태별 필터
    if (status) {
      where.status = status
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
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
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.payment.count({ where })
    ])

    return NextResponse.json({
      payments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('결제 목록 조회 오류:', error)
    return NextResponse.json(
      { error: '결제 목록을 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 새 결제 요청 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, amount, plan, metadata } = createPaymentSchema.parse(body)

    // 사용자 존재 확인
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { subscription: true }
    })

    if (!user) {
      return NextResponse.json(
        { error: '존재하지 않는 사용자입니다' },
        { status: 400 }
      )
    }

    // 이미 대기 중인 결제가 있는지 확인
    const pendingPayment = await prisma.payment.findFirst({
      where: {
        userId,
        status: 'PENDING'
      }
    })

    if (pendingPayment) {
      return NextResponse.json(
        { error: '이미 처리 대기 중인 결제가 있습니다' },
        { status: 400 }
      )
    }

    const payment = await prisma.payment.create({
      data: {
        userId,
        amount,
        plan,
        status: 'PENDING',
        metadata
      },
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

    return NextResponse.json(payment, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('결제 생성 오류:', error)
    return NextResponse.json(
      { error: '결제 요청 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 결제 상태 업데이트 (승인/거부)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { paymentId, ...updateData } = body
    const validatedData = updatePaymentSchema.parse(updateData)

    if (!paymentId) {
      return NextResponse.json(
        { error: '결제 ID가 필요합니다' },
        { status: 400 }
      )
    }

    // 결제 정보 조회
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { user: { include: { subscription: true } } }
    })

    if (!payment) {
      return NextResponse.json(
        { error: '존재하지 않는 결제입니다' },
        { status: 404 }
      )
    }

    if (payment.status !== 'PENDING') {
      return NextResponse.json(
        { error: '이미 처리된 결제입니다' },
        { status: 400 }
      )
    }

    // 트랜잭션으로 결제 승인 처리
    const result = await prisma.$transaction(async (tx) => {
      // 결제 상태 업데이트
      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          ...validatedData,
          paymentDate: validatedData.status === 'APPROVED' ? new Date() : null,
          approvedAt: validatedData.status === 'APPROVED' ? new Date() : null,
          rejectedAt: validatedData.status === 'REJECTED' ? new Date() : null,
        }
      })

      // 승인된 경우 구독 정보 업데이트
      if (validatedData.status === 'APPROVED') {
        const expiresAt = new Date()
        expiresAt.setMonth(expiresAt.getMonth() + 1) // 1개월 후

        await tx.subscription.upsert({
          where: { userId: payment.userId },
          create: {
            userId: payment.userId,
            active: true,
            plan: payment.plan,
            price: payment.amount,
            expiresAt,
            paymentDate: new Date(),
            status: 'APPROVED'
          },
          update: {
            active: true,
            plan: payment.plan,
            price: payment.amount,
            expiresAt,
            paymentDate: new Date(),
            status: 'APPROVED'
          }
        })
      }

      return updatedPayment
    })

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('결제 업데이트 오류:', error)
    return NextResponse.json(
      { error: '결제 처리 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(['USER', 'ADMIN']).optional(),
})

// 특정 사용자 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        subscription: true,
        accounts: {
          include: {
            site: true
          }
        },
        schedules: {
          include: {
            account: {
              include: {
                site: true
              }
            }
          }
        },
        jumpLogs: {
          include: {
            site: true,
            account: true
          },
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 5
        },
        _count: {
          select: {
            accounts: true,
            schedules: true,
            jumpLogs: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: '사용자를 찾을 수 없습니다' },
        { status: 404 }
      )
    }

    // 비밀번호 제외하고 반환
    const { password, ...userWithoutPassword } = user

    return NextResponse.json({
      ...userWithoutPassword,
      stats: {
        totalAccounts: user._count.accounts,
        totalSchedules: user._count.schedules,
        totalJumps: user._count.jumpLogs,
        activeSites: user.accounts.filter(acc => acc.isActive).length
      }
    })
  } catch (error) {
    console.error('사용자 조회 오류:', error)
    return NextResponse.json(
      { error: '사용자 정보를 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 사용자 정보 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const validatedData = updateUserSchema.parse(body)

    // 이메일 변경 시 중복 확인
    if (validatedData.email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: validatedData.email,
          NOT: { id: params.id }
        }
      })

      if (existingUser) {
        return NextResponse.json(
          { error: '이미 사용 중인 이메일입니다' },
          { status: 400 }
        )
      }
    }

    // 비밀번호 해시화
    const updateData = { ...validatedData }
    if (validatedData.password) {
      updateData.password = await bcrypt.hash(validatedData.password, 12)
    }

    const updatedUser = await prisma.user.update({
      where: { id: params.id },
      data: updateData,
      include: {
        subscription: true
      }
    })

    // 비밀번호 제외하고 반환
    const { password, ...userWithoutPassword } = updatedUser

    return NextResponse.json(userWithoutPassword)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('사용자 수정 오류:', error)
    return NextResponse.json(
      { error: '사용자 정보 수정 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 사용자 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 사용자 존재 확인
    const user = await prisma.user.findUnique({
      where: { id: params.id }
    })

    if (!user) {
      return NextResponse.json(
        { error: '사용자를 찾을 수 없습니다' },
        { status: 404 }
      )
    }

    // 관련 데이터와 함께 삭제 (Cascade)
    await prisma.user.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: '사용자가 성공적으로 삭제되었습니다' })
  } catch (error) {
    console.error('사용자 삭제 오류:', error)
    return NextResponse.json(
      { error: '사용자 삭제 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const updateAccountSchema = z.object({
  username: z.string().min(1, '사용자명은 필수입니다').optional(),
  password: z.string().min(1, '비밀번호는 필수입니다').optional(),
  accountName: z.string().min(1, '계정 별칭은 필수입니다').optional(),
  isActive: z.boolean().optional(),
})

// 특정 계정 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const account = await prisma.account.findUnique({
      where: { id: params.id },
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
            category: true,
            botProtection: true,
            maxDailyVisits: true,
            cooldownMinutes: true
          }
        },
        loginTests: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            testType: true,
            status: true,
            startTime: true,
            endTime: true,
            responseTime: true,
            botDetected: true,
            captchaDetected: true,
            errorMessage: true
          }
        },
        _count: {
          select: {
            schedules: true,
            jumpLogs: true,
            loginTests: true
          }
        }
      }
    })

    if (!account) {
      return NextResponse.json(
        { error: '계정을 찾을 수 없습니다' },
        { status: 404 }
      )
    }

    // 비밀번호 제외하고 반환
    const { password, ...accountWithoutPassword } = account

    return NextResponse.json(accountWithoutPassword)
  } catch (error) {
    console.error('계정 조회 오류:', error)
    return NextResponse.json(
      { error: '계정 조회 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 계정 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const validatedData = updateAccountSchema.parse(body)

    // 계정 존재 확인
    const existingAccount = await prisma.account.findUnique({
      where: { id: params.id }
    })

    if (!existingAccount) {
      return NextResponse.json(
        { error: '계정을 찾을 수 없습니다' },
        { status: 404 }
      )
    }

    // 계정명 중복 확인 (변경하는 경우)
    if (validatedData.accountName && validatedData.accountName !== existingAccount.accountName) {
      const duplicateAccount = await prisma.account.findUnique({
        where: {
          userId_siteId_accountName: {
            userId: existingAccount.userId,
            siteId: existingAccount.siteId,
            accountName: validatedData.accountName
          }
        }
      })

      if (duplicateAccount) {
        return NextResponse.json(
          { error: '이미 동일한 계정 별칭이 해당 사이트에 등록되어 있습니다' },
          { status: 400 }
        )
      }
    }

    // 업데이트 데이터 준비
    const updateData: any = {}

    if (validatedData.username) updateData.username = validatedData.username
    if (validatedData.accountName) updateData.accountName = validatedData.accountName
    if (validatedData.isActive !== undefined) updateData.isActive = validatedData.isActive

    // 비밀번호 변경하는 경우 암호화
    if (validatedData.password) {
      updateData.password = await bcrypt.hash(validatedData.password, 12)
      updateData.isVerified = false // 비밀번호 변경 시 재검증 필요
      updateData.loginStatus = 'UNKNOWN'
    }

    const updatedAccount = await prisma.account.update({
      where: { id: params.id },
      data: updateData,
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
        }
      }
    })

    // 비밀번호 제외하고 반환
    const { password, ...accountWithoutPassword } = updatedAccount

    return NextResponse.json(accountWithoutPassword)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('계정 수정 오류:', error)
    return NextResponse.json(
      { error: '계정 수정 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 계정 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 계정 존재 확인
    const existingAccount = await prisma.account.findUnique({
      where: { id: params.id }
    })

    if (!existingAccount) {
      return NextResponse.json(
        { error: '계정을 찾을 수 없습니다' },
        { status: 404 }
      )
    }

    // 관련 데이터와 함께 삭제 (Cascade로 자동 삭제되지만 명시적으로 처리)
    await prisma.$transaction([
      // 먼저 관련된 스케줄 삭제
      prisma.schedule.deleteMany({
        where: { accountId: params.id }
      }),
      // 로그인 테스트 삭제
      prisma.loginTest.deleteMany({
        where: { accountId: params.id }
      }),
      // 계정 삭제
      prisma.account.delete({
        where: { id: params.id }
      })
    ])

    return NextResponse.json({
      message: '계정이 성공적으로 삭제되었습니다'
    })
  } catch (error) {
    console.error('계정 삭제 오류:', error)
    return NextResponse.json(
      { error: '계정 삭제 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
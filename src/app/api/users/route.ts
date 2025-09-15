import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

// 사용자 생성 스키마
const createUserSchema = z.object({
  email: z.string().email('올바른 이메일 형식이 아닙니다'),
  name: z.string().min(2, '이름은 2글자 이상이어야 합니다'),
  password: z.string().min(6, '비밀번호는 6글자 이상이어야 합니다'),
  role: z.enum(['USER', 'ADMIN']).optional().default('USER'),
})

// 사용자 목록 조회 (관리자용)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''

    const skip = (page - 1) * limit

    const where = search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' as const } },
        { email: { contains: search, mode: 'insensitive' as const } },
      ]
    } : {}

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        include: {
          subscription: true,
          accounts: {
            include: {
              site: true
            }
          },
          _count: {
            select: {
              accounts: true,
              jumpLogs: true,
              schedules: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ])

    return NextResponse.json({
      users: users.map(user => ({
        ...user,
        password: undefined, // 비밀번호 제외
        totalAccounts: user._count.accounts,
        totalJumps: user._count.jumpLogs,
        totalSchedules: user._count.schedules,
        activeSites: user.accounts.filter(acc => acc.isActive).length
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('사용자 목록 조회 오류:', error)
    return NextResponse.json(
      { error: '사용자 목록을 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 새 사용자 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, name, password, role } = createUserSchema.parse(body)

    // 이메일 중복 확인
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: '이미 존재하는 이메일입니다' },
        { status: 400 }
      )
    }

    // 비밀번호 해시화
    const hashedPassword = await bcrypt.hash(password, 12)

    // 사용자 생성
    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role,
      },
      include: {
        subscription: true
      }
    })

    // 비밀번호 제외하고 반환
    const { password: _, ...userWithoutPassword } = user

    return NextResponse.json(userWithoutPassword, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('사용자 생성 오류:', error)
    return NextResponse.json(
      { error: '사용자 생성 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const createAccountSchema = z.object({
  userId: z.string().min(1, '사용자 ID는 필수입니다'),
  siteId: z.string().min(1, '사이트 ID는 필수입니다'),
  username: z.string().min(1, '사용자명은 필수입니다'),
  password: z.string().min(1, '비밀번호는 필수입니다'),
  accountName: z.string().min(1, '계정 별칭은 필수입니다'),
  isActive: z.boolean().optional().default(true),
})

// 계정 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const siteId = searchParams.get('siteId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''

    const skip = (page - 1) * limit

    const where: any = {}

    // 사용자별 필터
    if (userId) {
      where.userId = userId
    }

    // 사이트별 필터
    if (siteId) {
      where.siteId = siteId
    }

    // 검색 조건
    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' as const } },
        { accountName: { contains: search, mode: 'insensitive' as const } },
        { site: { name: { contains: search, mode: 'insensitive' as const } } },
        { user: { name: { contains: search, mode: 'insensitive' as const } } },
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
          site: {
            select: {
              id: true,
              name: true,
              url: true,
              category: true
            }
          },
          schedules: {
            select: {
              id: true,
              name: true,
              isActive: true
            }
          },
          _count: {
            select: {
              schedules: true,
              jumpLogs: true
            }
          }
        },
        orderBy: [
          { siteId: 'asc' },
          { accountOrder: 'asc' },
          { createdAt: 'desc' }
        ]
      }),
      prisma.account.count({ where })
    ])

    return NextResponse.json({
      accounts: accounts.map(account => ({
        ...account,
        password: undefined, // 비밀번호 제외
        totalSchedules: account._count.schedules,
        totalJumps: account._count.jumpLogs
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('계정 목록 조회 오류:', error)
    return NextResponse.json(
      { error: '계정 목록을 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 새 계정 추가
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, siteId, username, password, accountName, isActive } = createAccountSchema.parse(body)

    // 동일 사용자-사이트-계정명 조합 중복 확인
    const existingAccount = await prisma.account.findUnique({
      where: {
        userId_siteId_accountName: {
          userId,
          siteId,
          accountName
        }
      }
    })

    if (existingAccount) {
      return NextResponse.json(
        { error: '이미 동일한 계정 별칭이 해당 사이트에 등록되어 있습니다' },
        { status: 400 }
      )
    }

    // 같은 사이트의 계정 개수 확인해서 accountOrder 설정
    const accountCount = await prisma.account.count({
      where: { userId, siteId }
    })
    const accountOrder = accountCount + 1

    // 사용자와 사이트 존재 확인
    const [user, site] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.site.findUnique({ where: { id: siteId } })
    ])

    if (!user) {
      return NextResponse.json(
        { error: '존재하지 않는 사용자입니다' },
        { status: 400 }
      )
    }

    if (!site) {
      return NextResponse.json(
        { error: '존재하지 않는 사이트입니다' },
        { status: 400 }
      )
    }

    // 비밀번호 암호화
    const hashedPassword = await bcrypt.hash(password, 12)

    const account = await prisma.account.create({
      data: {
        userId,
        siteId,
        username,
        password: hashedPassword,
        accountName,
        accountOrder,
        isActive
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
            url: true,
            category: true
          }
        }
      }
    })

    // 비밀번호 제외하고 반환
    const { password: _, ...accountWithoutPassword } = account

    return NextResponse.json(accountWithoutPassword, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('계정 생성 오류:', error)
    return NextResponse.json(
      { error: '계정 추가 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
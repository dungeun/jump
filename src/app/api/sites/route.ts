import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const createSiteSchema = z.object({
  name: z.string().min(1, '사이트 이름은 필수입니다'),
  url: z.string().url('올바른 URL 형식이 아닙니다'),
  loginUrl: z.string().url().optional(),
  jumpUrl: z.string().url().optional(),
  category: z.string().optional(),
  isActive: z.boolean().optional().default(true),
  supportsMultiAccount: z.boolean().optional().default(false),
  multiAccountUrl: z.string().url().optional(),
})

// 사이트 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const isActive = searchParams.get('isActive')

    const skip = (page - 1) * limit

    const where: any = {}

    // 검색 조건
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' as const } },
        { url: { contains: search, mode: 'insensitive' as const } },
      ]
    }

    // 카테고리 필터
    if (category) {
      where.category = category
    }

    // 활성화 상태 필터
    if (isActive !== null) {
      where.isActive = isActive === 'true'
    }

    const [sites, total] = await Promise.all([
      prisma.site.findMany({
        where,
        skip,
        take: limit,
        include: {
          _count: {
            select: {
              accounts: true,
              jumpLogs: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.site.count({ where })
    ])

    return NextResponse.json({
      sites: sites.map(site => ({
        ...site,
        totalAccounts: site._count.accounts,
        totalJumps: site._count.jumpLogs
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('사이트 목록 조회 오류:', error)
    return NextResponse.json(
      { error: '사이트 목록을 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 새 사이트 추가
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = createSiteSchema.parse(body)

    // URL 중복 확인
    const existingSite = await prisma.site.findFirst({
      where: { url: validatedData.url }
    })

    if (existingSite) {
      return NextResponse.json(
        { error: '이미 등록된 사이트 URL입니다' },
        { status: 400 }
      )
    }

    const site = await prisma.site.create({
      data: validatedData,
      include: {
        _count: {
          select: {
            accounts: true,
            jumpLogs: true
          }
        }
      }
    })

    return NextResponse.json({
      ...site,
      totalAccounts: site._count.accounts,
      totalJumps: site._count.jumpLogs
    }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('사이트 생성 오류:', error)
    return NextResponse.json(
      { error: '사이트 추가 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const createBotPatternSchema = z.object({
  siteId: z.string().optional(),
  patternType: z.enum(['CAPTCHA', 'HUMAN_CHECK', 'RATE_LIMIT', 'IP_BLOCK']),
  detectionSelector: z.string().optional(),
  bypassMethod: z.object({
    type: z.string(),
    config: z.any()
  }).optional(),
  isActive: z.boolean().optional().default(true),
})

// 봇 패턴 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const siteId = searchParams.get('siteId')
    const patternType = searchParams.get('patternType')
    const isActive = searchParams.get('isActive')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const skip = (page - 1) * limit

    const where: any = {}

    if (siteId) {
      where.siteId = siteId
    }

    if (patternType) {
      where.patternType = patternType
    }

    if (isActive !== null) {
      where.isActive = isActive === 'true'
    }

    const [patterns, total] = await Promise.all([
      prisma.botPattern.findMany({
        where,
        skip,
        take: limit,
        include: {
          site: {
            select: {
              id: true,
              name: true,
              url: true
            }
          }
        },
        orderBy: [
          { patternType: 'asc' },
          { successRate: 'desc' },
          { createdAt: 'desc' }
        ]
      }),
      prisma.botPattern.count({ where })
    ])

    return NextResponse.json({
      patterns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('봇 패턴 목록 조회 오류:', error)
    return NextResponse.json(
      { error: '봇 패턴 목록을 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 새 봇 패턴 추가
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = createBotPatternSchema.parse(body)

    // 사이트 존재 확인 (사이트 지정된 경우)
    if (validatedData.siteId) {
      const site = await prisma.site.findUnique({
        where: { id: validatedData.siteId }
      })

      if (!site) {
        return NextResponse.json(
          { error: '존재하지 않는 사이트입니다' },
          { status: 400 }
        )
      }
    }

    const pattern = await prisma.botPattern.create({
      data: validatedData,
      include: {
        site: {
          select: {
            id: true,
            name: true,
            url: true
          }
        }
      }
    })

    return NextResponse.json(pattern, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('봇 패턴 생성 오류:', error)
    return NextResponse.json(
      { error: '봇 패턴 추가 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
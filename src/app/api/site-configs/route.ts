import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const createSiteConfigSchema = z.object({
  siteId: z.string().min(1, '사이트 ID는 필수입니다'),
  configType: z.enum(['LOGIN_SELECTORS', 'BOT_DETECTION', 'CAPTCHA_HANDLING']),
  configData: z.object({}).passthrough(), // 유연한 JSON 데이터
  isActive: z.boolean().optional().default(true),
})

// 사이트 설정 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const siteId = searchParams.get('siteId')
    const configType = searchParams.get('configType')
    const isActive = searchParams.get('isActive')

    const where: any = {}

    if (siteId) {
      where.siteId = siteId
    }

    if (configType) {
      where.configType = configType
    }

    if (isActive !== null) {
      where.isActive = isActive === 'true'
    }

    const configs = await prisma.siteConfig.findMany({
      where,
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
        { siteId: 'asc' },
        { configType: 'asc' },
        { createdAt: 'desc' }
      ]
    })

    return NextResponse.json({ configs })
  } catch (error) {
    console.error('사이트 설정 목록 조회 오류:', error)
    return NextResponse.json(
      { error: '사이트 설정 목록을 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 새 사이트 설정 추가
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = createSiteConfigSchema.parse(body)

    // 사이트 존재 확인
    const site = await prisma.site.findUnique({
      where: { id: validatedData.siteId }
    })

    if (!site) {
      return NextResponse.json(
        { error: '존재하지 않는 사이트입니다' },
        { status: 400 }
      )
    }

    // 동일한 사이트-설정타입 조합 중복 확인
    const existingConfig = await prisma.siteConfig.findUnique({
      where: {
        siteId_configType: {
          siteId: validatedData.siteId,
          configType: validatedData.configType
        }
      }
    })

    if (existingConfig) {
      return NextResponse.json(
        { error: '해당 사이트에 동일한 설정 타입이 이미 존재합니다' },
        { status: 400 }
      )
    }

    const config = await prisma.siteConfig.create({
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

    return NextResponse.json(config, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('사이트 설정 생성 오류:', error)
    return NextResponse.json(
      { error: '사이트 설정 추가 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
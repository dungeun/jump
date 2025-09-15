import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const configSchema = z.object({
  key: z.string().min(1, '설정 키는 필수입니다'),
  value: z.string().min(1, '설정 값은 필수입니다'),
  type: z.enum(['string', 'number', 'boolean', 'json']).optional().default('string'),
})

// 시스템 설정 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')

    const where = key ? { key } : {}

    const configs = await prisma.systemConfig.findMany({
      where,
      orderBy: { key: 'asc' }
    })

    // 타입에 따라 값 변환
    const formattedConfigs = configs.map(config => {
      let parsedValue = config.value

      try {
        switch (config.type) {
          case 'number':
            parsedValue = parseFloat(config.value)
            break
          case 'boolean':
            parsedValue = config.value === 'true'
            break
          case 'json':
            parsedValue = JSON.parse(config.value)
            break
        }
      } catch (e) {
        console.error(`Failed to parse config ${config.key}:`, e)
      }

      return {
        ...config,
        parsedValue
      }
    })

    return NextResponse.json({
      configs: formattedConfigs,
      total: configs.length
    })
  } catch (error) {
    console.error('시스템 설정 조회 오류:', error)
    return NextResponse.json(
      { error: '시스템 설정을 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 시스템 설정 생성 또는 업데이트
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = configSchema.parse(body)

    // 값을 문자열로 변환
    let stringValue = validatedData.value
    if (validatedData.type === 'json' && typeof validatedData.value === 'object') {
      stringValue = JSON.stringify(validatedData.value)
    } else {
      stringValue = String(validatedData.value)
    }

    const config = await prisma.systemConfig.upsert({
      where: { key: validatedData.key },
      create: {
        key: validatedData.key,
        value: stringValue,
        type: validatedData.type
      },
      update: {
        value: stringValue,
        type: validatedData.type
      }
    })

    return NextResponse.json(config)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('시스템 설정 생성/업데이트 오류:', error)
    return NextResponse.json(
      { error: '시스템 설정 생성/업데이트 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 시스템 설정 삭제
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')

    if (!key) {
      return NextResponse.json(
        { error: '설정 키가 필요합니다' },
        { status: 400 }
      )
    }

    await prisma.systemConfig.delete({
      where: { key }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('시스템 설정 삭제 오류:', error)
    return NextResponse.json(
      { error: '시스템 설정 삭제 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 시스템 설정 일괄 업데이트
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { configs } = body

    if (!Array.isArray(configs)) {
      return NextResponse.json(
        { error: '설정 배열이 필요합니다' },
        { status: 400 }
      )
    }

    const results = await Promise.all(
      configs.map(async (config) => {
        const validatedData = configSchema.parse(config)

        let stringValue = validatedData.value
        if (validatedData.type === 'json' && typeof validatedData.value === 'object') {
          stringValue = JSON.stringify(validatedData.value)
        } else {
          stringValue = String(validatedData.value)
        }

        return prisma.systemConfig.upsert({
          where: { key: validatedData.key },
          create: {
            key: validatedData.key,
            value: stringValue,
            type: validatedData.type
          },
          update: {
            value: stringValue,
            type: validatedData.type
          }
        })
      })
    )

    return NextResponse.json({
      updated: results.length,
      configs: results
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('시스템 설정 일괄 업데이트 오류:', error)
    return NextResponse.json(
      { error: '시스템 설정 일괄 업데이트 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
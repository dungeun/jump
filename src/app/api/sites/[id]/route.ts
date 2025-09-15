import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const updateSiteSchema = z.object({
  name: z.string().min(1).optional(),
  url: z.string().url().optional(),
  loginUrl: z.string().url().optional(),
  jumpUrl: z.string().url().optional(),
  category: z.string().optional(),
  isActive: z.boolean().optional(),
})

// 특정 사이트 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const site = await prisma.site.findUnique({
      where: { id: params.id },
      include: {
        accounts: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        },
        jumpLogs: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: 20
        },
        _count: {
          select: {
            accounts: true,
            jumpLogs: true
          }
        }
      }
    })

    if (!site) {
      return NextResponse.json(
        { error: '사이트를 찾을 수 없습니다' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      ...site,
      stats: {
        totalAccounts: site._count.accounts,
        totalJumps: site._count.jumpLogs,
        activeAccounts: site.accounts.filter(acc => acc.isActive).length,
        successfulJumps: site.jumpLogs.filter(log => log.status === 'SUCCESS').length,
        failedJumps: site.jumpLogs.filter(log => log.status === 'FAILED').length
      }
    })
  } catch (error) {
    console.error('사이트 조회 오류:', error)
    return NextResponse.json(
      { error: '사이트 정보를 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 사이트 정보 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const validatedData = updateSiteSchema.parse(body)

    // URL 변경 시 중복 확인
    if (validatedData.url) {
      const existingSite = await prisma.site.findFirst({
        where: {
          url: validatedData.url,
          NOT: { id: params.id }
        }
      })

      if (existingSite) {
        return NextResponse.json(
          { error: '이미 사용 중인 URL입니다' },
          { status: 400 }
        )
      }
    }

    const updatedSite = await prisma.site.update({
      where: { id: params.id },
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
      ...updatedSite,
      totalAccounts: updatedSite._count.accounts,
      totalJumps: updatedSite._count.jumpLogs
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('사이트 수정 오류:', error)
    return NextResponse.json(
      { error: '사이트 정보 수정 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 사이트 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 사이트 존재 확인
    const site = await prisma.site.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            accounts: true,
            jumpLogs: true
          }
        }
      }
    })

    if (!site) {
      return NextResponse.json(
        { error: '사이트를 찾을 수 없습니다' },
        { status: 404 }
      )
    }

    // 연결된 계정이 있는 경우 경고
    if (site._count.accounts > 0) {
      return NextResponse.json(
        {
          error: '이 사이트에 연결된 계정이 있어 삭제할 수 없습니다',
          details: `연결된 계정 수: ${site._count.accounts}개`
        },
        { status: 400 }
      )
    }

    // 사이트 삭제
    await prisma.site.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: '사이트가 성공적으로 삭제되었습니다' })
  } catch (error) {
    console.error('사이트 삭제 오류:', error)
    return NextResponse.json(
      { error: '사이트 삭제 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
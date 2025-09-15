import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const createScheduleSchema = z.object({
  userId: z.string().min(1, '사용자 ID는 필수입니다'),
  accountId: z.string().min(1, '계정 ID는 필수입니다'),
  name: z.string().min(1, '스케줄 이름은 필수입니다'),
  frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM']).optional().default('DAILY'),
  times: z.array(z.string()).min(1, '최소 하나의 실행 시간이 필요합니다'),
  days: z.array(z.number()).optional().default([]),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  maxRuns: z.number().optional(),
  isActive: z.boolean().optional().default(true),
})

// 스케줄 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const accountId = searchParams.get('accountId')
    const isActive = searchParams.get('isActive')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const skip = (page - 1) * limit

    const where: any = {}

    if (userId) {
      where.userId = userId
    }

    if (accountId) {
      where.accountId = accountId
    }

    if (isActive !== null) {
      where.isActive = isActive === 'true'
    }

    const [schedules, total] = await Promise.all([
      prisma.schedule.findMany({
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
          account: {
            include: {
              site: {
                select: {
                  id: true,
                  name: true,
                  url: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.schedule.count({ where })
    ])

    // 다음 실행 시간 계산
    const schedulesWithNextRun = schedules.map(schedule => {
      const nextRun = calculateNextRun(schedule)
      return {
        ...schedule,
        nextRun
      }
    })

    return NextResponse.json({
      schedules: schedulesWithNextRun,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('스케줄 목록 조회 오류:', error)
    return NextResponse.json(
      { error: '스케줄 목록을 가져오는 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 새 스케줄 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = createScheduleSchema.parse(body)

    // 계정 존재 확인
    const account = await prisma.account.findUnique({
      where: { id: validatedData.accountId },
      include: { site: true }
    })

    if (!account) {
      return NextResponse.json(
        { error: '존재하지 않는 계정입니다' },
        { status: 400 }
      )
    }

    // 사용자 확인
    if (account.userId !== validatedData.userId) {
      return NextResponse.json(
        { error: '권한이 없는 계정입니다' },
        { status: 403 }
      )
    }

    const schedule = await prisma.schedule.create({
      data: {
        ...validatedData,
        startDate: validatedData.startDate ? new Date(validatedData.startDate) : null,
        endDate: validatedData.endDate ? new Date(validatedData.endDate) : null,
        nextRun: calculateNextRun({
          frequency: validatedData.frequency,
          times: validatedData.times,
          days: validatedData.days,
          startDate: validatedData.startDate ? new Date(validatedData.startDate) : null,
        })
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        account: {
          include: {
            site: {
              select: {
                id: true,
                name: true,
                url: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json(schedule, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.errors },
        { status: 400 }
      )
    }

    console.error('스케줄 생성 오류:', error)
    return NextResponse.json(
      { error: '스케줄 생성 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 스케줄 업데이트
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { scheduleId, ...updateData } = body

    if (!scheduleId) {
      return NextResponse.json(
        { error: '스케줄 ID가 필요합니다' },
        { status: 400 }
      )
    }

    const schedule = await prisma.schedule.findUnique({
      where: { id: scheduleId }
    })

    if (!schedule) {
      return NextResponse.json(
        { error: '존재하지 않는 스케줄입니다' },
        { status: 404 }
      )
    }

    const updatedSchedule = await prisma.schedule.update({
      where: { id: scheduleId },
      data: {
        ...updateData,
        nextRun: updateData.isActive ? calculateNextRun({
          ...schedule,
          ...updateData
        }) : null
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        account: {
          include: {
            site: {
              select: {
                id: true,
                name: true,
                url: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json(updatedSchedule)
  } catch (error) {
    console.error('스케줄 업데이트 오류:', error)
    return NextResponse.json(
      { error: '스케줄 업데이트 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 스케줄 삭제
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const scheduleId = searchParams.get('id')

    if (!scheduleId) {
      return NextResponse.json(
        { error: '스케줄 ID가 필요합니다' },
        { status: 400 }
      )
    }

    await prisma.schedule.delete({
      where: { id: scheduleId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('스케줄 삭제 오류:', error)
    return NextResponse.json(
      { error: '스케줄 삭제 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

// 다음 실행 시간 계산 함수
function calculateNextRun(schedule: any): Date | null {
  if (!schedule.isActive && schedule.isActive !== undefined) return null

  const now = new Date()
  const { frequency, times, days, startDate, endDate } = schedule

  // 종료일 체크
  if (endDate && new Date(endDate) < now) return null

  // 시작일 체크
  const effectiveStart = startDate ? new Date(startDate) : now

  if (frequency === 'DAILY') {
    // 오늘의 다음 실행 시간 찾기
    for (const time of times.sort()) {
      const [hours, minutes] = time.split(':').map(Number)
      const nextRun = new Date()
      nextRun.setHours(hours, minutes, 0, 0)

      if (nextRun > now && nextRun >= effectiveStart) {
        return nextRun
      }
    }

    // 내일 첫 실행 시간
    const [hours, minutes] = times.sort()[0].split(':').map(Number)
    const tomorrow = new Date(now)
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(hours, minutes, 0, 0)
    return tomorrow
  }

  if (frequency === 'WEEKLY') {
    // 주간 스케줄 처리
    const sortedDays = days.sort((a, b) => a - b)
    const currentDay = now.getDay()

    for (const day of sortedDays) {
      if (day >= currentDay) {
        for (const time of times.sort()) {
          const [hours, minutes] = time.split(':').map(Number)
          const nextRun = new Date()
          const daysToAdd = day - currentDay
          nextRun.setDate(nextRun.getDate() + daysToAdd)
          nextRun.setHours(hours, minutes, 0, 0)

          if (nextRun > now && nextRun >= effectiveStart) {
            return nextRun
          }
        }
      }
    }

    // 다음 주 첫 실행
    if (sortedDays.length > 0) {
      const firstDay = sortedDays[0]
      const [hours, minutes] = times.sort()[0].split(':').map(Number)
      const nextWeek = new Date(now)
      nextWeek.setDate(nextWeek.getDate() + (7 - currentDay + firstDay))
      nextWeek.setHours(hours, minutes, 0, 0)
      return nextWeek
    }
  }

  return null
}
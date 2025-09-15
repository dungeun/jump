import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/db';
import SmartJumpScheduler from '@/lib/jump-scheduler';
import { authOptions } from '@/lib/auth';

// 글로벌 스케줄러 인스턴스 (메모리 효율성을 위해)
let globalScheduler: SmartJumpScheduler | null = null;

function getScheduler(): SmartJumpScheduler {
  if (!globalScheduler) {
    globalScheduler = new SmartJumpScheduler();
  }
  return globalScheduler;
}

/**
 * 점프 실행 API
 */
export async function POST(request: NextRequest) {
  try {
    // 인증 확인
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      targetSites,
      options = {}
    } = body;

    // 사용자 구독 상태 확인
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: { subscription: true }
    });

    if (!user?.subscription || user.subscription.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: '활성 구독이 필요합니다' },
        { status: 403 }
      );
    }

    // 동시 실행 제한 확인
    const activeExecutions = await prisma.jumpSession.count({
      where: {
        userId: session.user.id,
        status: 'ACTIVE'
      }
    });

    if (activeExecutions >= 1) {
      return NextResponse.json(
        { error: '이미 실행 중인 점프가 있습니다' },
        { status: 429 }
      );
    }

    // 점프 세션 생성
    const jumpSession = await prisma.jumpSession.create({
      data: {
        userId: session.user.id,
        ipAddress: getClientIP(request),
        sessionStart: new Date(),
        expectedEnd: new Date(Date.now() + 30 * 60 * 1000), // 예상 30분
        sitesCount: targetSites?.length || 0,
        status: 'ACTIVE'
      }
    });

    // 스케줄러 인스턴스 가져오기
    const scheduler = getScheduler();

    try {
      // 최적 점프 계획 생성
      const executionPlans = await scheduler.scheduleOptimalJumps({
        userId: session.user.id,
        targetSites,
        options: {
          maxConcurrent: 10,
          respectCooldowns: options.respectCooldowns ?? true,
          forceExecution: options.forceExecution ?? false
        }
      });

      if (executionPlans.length === 0) {
        await prisma.jumpSession.update({
          where: { id: jumpSession.id },
          data: {
            status: 'COMPLETED',
            sessionEnd: new Date()
          }
        });

        return NextResponse.json({
          success: false,
          message: '실행 가능한 계정이 없습니다',
          sessionId: jumpSession.id,
          plans: []
        });
      }

      // 백그라운드에서 점프 실행
      executeJumpsInBackground(scheduler, executionPlans, jumpSession.id);

      return NextResponse.json({
        success: true,
        message: '점프 실행이 시작되었습니다',
        sessionId: jumpSession.id,
        plans: executionPlans.map(plan => ({
          siteId: plan.siteId,
          accountId: plan.accountId,
          priority: plan.priority,
          canExecuteNow: plan.canExecuteNow,
          cooldownEndTime: plan.cooldownEndTime
        })),
        estimatedDuration: Math.max(...executionPlans.map(p => p.estimatedDuration))
      });

    } catch (error) {
      console.error('Jump execution failed:', error);

      // 세션 실패로 업데이트
      await prisma.jumpSession.update({
        where: { id: jumpSession.id },
        data: {
          status: 'FAILED',
          sessionEnd: new Date()
        }
      });

      return NextResponse.json(
        { error: '점프 실행 중 오류가 발생했습니다' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}

/**
 * 점프 상태 조회 API
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (sessionId) {
      // 특정 세션 상태 조회
      const jumpSession = await prisma.jumpSession.findFirst({
        where: {
          id: sessionId,
          userId: session.user.id
        },
        include: {
          jumpLogs: {
            include: {
              account: {
                include: {
                  site: true
                }
              }
            },
            orderBy: {
              executionTime: 'desc'
            }
          }
        }
      });

      if (!jumpSession) {
        return NextResponse.json(
          { error: '세션을 찾을 수 없습니다' },
          { status: 404 }
        );
      }

      // 실행 결과 요약
      const summary = {
        totalSites: jumpSession.sitesCount,
        completedJumps: jumpSession.jumpLogs.filter(log => log.success).length,
        failedJumps: jumpSession.jumpLogs.filter(log => !log.success).length,
        successRate: jumpSession.jumpLogs.length > 0 ?
          (jumpSession.jumpLogs.filter(log => log.success).length / jumpSession.jumpLogs.length * 100).toFixed(1) : '0'
      };

      return NextResponse.json({
        session: jumpSession,
        summary,
        logs: jumpSession.jumpLogs
      });

    } else {
      // 최근 세션들 조회
      const recentSessions = await prisma.jumpSession.findMany({
        where: { userId: session.user.id },
        orderBy: { sessionStart: 'desc' },
        take: 10,
        include: {
          _count: {
            select: {
              jumpLogs: true
            }
          }
        }
      });

      return NextResponse.json({
        sessions: recentSessions
      });
    }

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}

/**
 * 백그라운드에서 점프 실행
 */
async function executeJumpsInBackground(
  scheduler: SmartJumpScheduler,
  plans: any[],
  sessionId: string
) {
  try {
    console.log(`Starting background execution for session ${sessionId}`);

    // 점프 실행
    const results = await scheduler.executeJumpGroups(plans);

    // 세션 완료 처리
    const successCount = results.filter(r => r.success).length;
    const totalCount = results.length;

    await prisma.jumpSession.update({
      where: { id: sessionId },
      data: {
        status: successCount > 0 ? 'COMPLETED' : 'FAILED',
        sessionEnd: new Date(),
        sitesCount: totalCount
      }
    });

    console.log(`Background execution completed for session ${sessionId}: ${successCount}/${totalCount} successful`);

  } catch (error) {
    console.error(`Background execution failed for session ${sessionId}:`, error);

    // 세션 실패로 업데이트
    await prisma.jumpSession.update({
      where: { id: sessionId },
      data: {
        status: 'FAILED',
        sessionEnd: new Date()
      }
    }).catch(console.error);
  }
}

/**
 * 클라이언트 IP 주소 추출
 */
function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');

  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  if (realIP) {
    return realIP;
  }

  return '0.0.0.0';
}

/**
 * 점프 중지 API
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      );
    }

    // 세션 소유권 확인
    const jumpSession = await prisma.jumpSession.findFirst({
      where: {
        id: sessionId,
        userId: session.user.id,
        status: 'ACTIVE'
      }
    });

    if (!jumpSession) {
      return NextResponse.json(
        { error: '활성 세션을 찾을 수 없습니다' },
        { status: 404 }
      );
    }

    // 세션 중지
    await prisma.jumpSession.update({
      where: { id: sessionId },
      data: {
        status: 'CANCELLED',
        sessionEnd: new Date()
      }
    });

    // 스케줄러에서 활성 실행 중지 (구현 필요)
    const scheduler = getScheduler();
    // scheduler.cancelActiveExecutions(sessionId);

    return NextResponse.json({
      success: true,
      message: '점프 실행이 중지되었습니다'
    });

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
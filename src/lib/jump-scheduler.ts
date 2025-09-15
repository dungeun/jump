import { prisma } from './db';
import BrowserPoolManager, { type BrowserSession } from './browser-pool';
import { EventEmitter } from 'events';

interface ScheduleRequest {
  userId: string;
  targetSites?: string[];
  options?: {
    maxConcurrent?: number;
    respectCooldowns?: boolean;
    forceExecution?: boolean;
  };
}

interface JumpExecutionPlan {
  sessionId: string;
  userId: string;
  siteId: string;
  accountId: string;
  priority: number;
  estimatedDuration: number;
  canExecuteNow: boolean;
  cooldownEndTime?: Date;
}

interface ExecutionResult {
  sessionId: string;
  success: boolean;
  message: string;
  visitCount: number;
  nextAvailableTime?: Date;
}

export class SmartJumpScheduler extends EventEmitter {
  private browserPool: BrowserPoolManager;
  private activeExecutions: Map<string, JumpExecutionPlan> = new Map();
  private cooldownManager: CooldownManager;
  private trafficAnalyzer: TrafficAnalyzer;

  constructor() {
    super();
    this.browserPool = new BrowserPoolManager();
    this.cooldownManager = new CooldownManager();
    this.trafficAnalyzer = new TrafficAnalyzer();

    // 이벤트 핸들러 등록
    this.setupEventHandlers();
  }

  /**
   * 이벤트 핸들러 설정
   */
  private setupEventHandlers(): void {
    this.browserPool.on('sessionCreated', (session: BrowserSession) => {
      this.emit('sessionStarted', session);
    });

    this.browserPool.on('sessionReleased', (session: BrowserSession) => {
      this.emit('sessionCompleted', session);
    });
  }

  /**
   * 사용자의 최적 점프 스케줄 생성
   */
  async scheduleOptimalJumps(request: ScheduleRequest): Promise<JumpExecutionPlan[]> {
    try {
      // 1. 사용자 계정 및 사이트 정보 수집
      const userAccounts = await this.getUserAccounts(request.userId);
      const userSites = await this.getUserSites(request.userId, request.targetSites);

      // 2. 각 사이트별 우선순위 계산
      const sitePriorities = await this.calculateSitePriorities(
        userSites,
        userAccounts
      );

      // 3. 계정별 쿨다운 상태 확인
      const cooldownStatus = await this.cooldownManager.checkAllCooldowns(
        userAccounts.map(acc => acc.id)
      );

      // 4. 실행 계획 생성
      const executionPlans = this.createExecutionPlans(
        userAccounts,
        sitePriorities,
        cooldownStatus,
        request.options
      );

      // 5. 병렬 실행 그룹 최적화
      const optimizedPlans = this.optimizeParallelExecution(executionPlans);

      return optimizedPlans;
    } catch (error) {
      console.error('Failed to schedule optimal jumps:', error);
      throw error;
    }
  }

  /**
   * 사용자 계정 정보 조회
   */
  private async getUserAccounts(userId: string) {
    return await prisma.account.findMany({
      where: { userId },
      include: {
        site: {
          include: {
            category: true
          }
        }
      }
    });
  }

  /**
   * 사용자 사이트 정보 조회
   */
  private async getUserSites(userId: string, targetSites?: string[]) {
    const whereClause: any = {
      accounts: {
        some: {
          userId
        }
      }
    };

    if (targetSites && targetSites.length > 0) {
      whereClause.id = {
        in: targetSites
      };
    }

    return await prisma.site.findMany({
      where: whereClause,
      include: {
        category: true,
        accounts: {
          where: { userId }
        }
      }
    });
  }

  /**
   * 사이트별 우선순위 계산
   */
  private async calculateSitePriorities(sites: any[], accounts: any[]) {
    const priorities = [];

    for (const site of sites) {
      // 트래픽 분석 기반 우선순위
      const trafficScore = await this.trafficAnalyzer.getSiteTrafficScore(site.id);

      // 사용자 선호도 기반 우선순위
      const userPreferenceScore = await this.getUserPreferenceScore(site.id, accounts);

      // 최근 성공률 기반 우선순위
      const successRateScore = await this.getSuccessRateScore(site.id);

      // 종합 우선순위 계산
      const totalScore = (
        trafficScore * 0.4 +
        userPreferenceScore * 0.3 +
        successRateScore * 0.3
      );

      priorities.push({
        siteId: site.id,
        siteName: site.name,
        priority: totalScore,
        trafficScore,
        userPreferenceScore,
        successRateScore,
        availableAccounts: site.accounts.length
      });
    }

    // 우선순위 순으로 정렬
    return priorities.sort((a, b) => b.priority - a.priority);
  }

  /**
   * 사용자 선호도 점수 계산
   */
  private async getUserPreferenceScore(siteId: string, accounts: any[]): Promise<number> {
    const siteAccounts = accounts.filter(acc => acc.site.id === siteId);

    if (siteAccounts.length === 0) return 0;

    // 최근 30일간 점프 로그 분석
    const recentJumps = await prisma.jumpLog.count({
      where: {
        accountId: {
          in: siteAccounts.map(acc => acc.id)
        },
        createdAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        }
      }
    });

    return Math.min(recentJumps / 10, 1.0); // 최대 1.0으로 정규화
  }

  /**
   * 성공률 점수 계산
   */
  private async getSuccessRateScore(siteId: string): Promise<number> {
    const last100Jumps = await prisma.jumpLog.findMany({
      where: {
        account: {
          siteId
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 100
    });

    if (last100Jumps.length === 0) return 0.5; // 기본값

    const successCount = last100Jumps.filter(log => log.success).length;
    return successCount / last100Jumps.length;
  }

  /**
   * 실행 계획 생성
   */
  private createExecutionPlans(
    accounts: any[],
    sitePriorities: any[],
    cooldownStatus: Map<string, Date>,
    options?: any
  ): JumpExecutionPlan[] {
    const plans: JumpExecutionPlan[] = [];

    for (const siteInfo of sitePriorities) {
      const siteAccounts = accounts.filter(acc => acc.site.id === siteInfo.siteId);

      for (const account of siteAccounts) {
        const cooldownEnd = cooldownStatus.get(account.id);
        const canExecuteNow = !cooldownEnd || cooldownEnd <= new Date();

        if (!canExecuteNow && !options?.forceExecution) {
          continue; // 쿨다운 중이면 스킵
        }

        plans.push({
          sessionId: `${siteInfo.siteId}_${account.id}_${Date.now()}`,
          userId: account.userId,
          siteId: siteInfo.siteId,
          accountId: account.id,
          priority: siteInfo.priority,
          estimatedDuration: this.estimateExecutionDuration(siteInfo.siteId),
          canExecuteNow,
          cooldownEndTime: cooldownEnd
        });
      }
    }

    return plans.sort((a, b) => b.priority - a.priority);
  }

  /**
   * 병렬 실행 최적화
   */
  private optimizeParallelExecution(plans: JumpExecutionPlan[]): JumpExecutionPlan[] {
    const maxConcurrent = 10;
    const optimizedPlans = [];

    // 즉시 실행 가능한 계획들을 우선순위순으로 선택
    const executableNow = plans
      .filter(plan => plan.canExecuteNow)
      .slice(0, maxConcurrent);

    optimizedPlans.push(...executableNow);

    // 나머지는 쿨다운 종료 시간순으로 정렬
    const remaining = plans
      .filter(plan => !plan.canExecuteNow)
      .sort((a, b) => {
        const timeA = a.cooldownEndTime?.getTime() || 0;
        const timeB = b.cooldownEndTime?.getTime() || 0;
        return timeA - timeB;
      });

    optimizedPlans.push(...remaining);

    return optimizedPlans;
  }

  /**
   * 실행 시간 추정
   */
  private estimateExecutionDuration(siteId: string): number {
    // 사이트별 평균 실행 시간 (초)
    const baseDuration = 30; // 기본 30초

    // 사이트별 특성을 고려한 조정
    // 실제로는 데이터베이스에서 과거 실행 시간 통계를 가져와야 함
    return baseDuration;
  }

  /**
   * 점프 실행 그룹 생성 및 실행
   */
  async executeJumpGroups(plans: JumpExecutionPlan[]): Promise<ExecutionResult[]> {
    const results: ExecutionResult[] = [];
    const executionPromises: Promise<ExecutionResult>[] = [];

    try {
      // 동시 실행 가능한 계획들을 배치로 처리
      const executablePlans = plans.filter(plan => plan.canExecuteNow).slice(0, 10);

      for (const plan of executablePlans) {
        const promise = this.executeSingleJump(plan);
        executionPromises.push(promise);
        this.activeExecutions.set(plan.sessionId, plan);
      }

      // 모든 점프 실행 완료 대기
      const executionResults = await Promise.allSettled(executionPromises);

      for (let i = 0; i < executionResults.length; i++) {
        const result = executionResults[i];
        const plan = executablePlans[i];

        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          results.push({
            sessionId: plan.sessionId,
            success: false,
            message: `실행 실패: ${result.reason}`,
            visitCount: 0
          });
        }

        this.activeExecutions.delete(plan.sessionId);
      }

      return results;
    } catch (error) {
      console.error('Failed to execute jump groups:', error);
      throw error;
    }
  }

  /**
   * 단일 점프 실행
   */
  private async executeSingleJump(plan: JumpExecutionPlan): Promise<ExecutionResult> {
    let session: BrowserSession | null = null;

    try {
      // 계정 및 사이트 정보 조회
      const account = await prisma.account.findUnique({
        where: { id: plan.accountId },
        include: { site: true }
      });

      if (!account) {
        throw new Error('Account not found');
      }

      // 브라우저 세션 할당
      session = await this.browserPool.allocateBrowser(
        plan.siteId,
        plan.accountId
      );

      // 사이트 설정 준비
      const siteConfig = {
        type: account.site.jumpType,
        baseUrl: account.site.url,
        loginUrl: account.site.url + '/bbs/login.php', // 사이트별로 조정 필요
        jumpPageUrl: account.site.url,
        username: account.username,
        password: account.password
      };

      // 로그인 수행
      const loginSuccess = await this.browserPool.loginToSite(session, siteConfig);

      if (!loginSuccess) {
        throw new Error('Login failed');
      }

      // 점프 실행
      const jumpResult = await this.browserPool.executeJump(session, siteConfig);

      // 결과를 데이터베이스에 기록
      await this.recordJumpResult(plan, jumpResult);

      // 쿨다운 설정 (성공한 경우만)
      if (jumpResult.success) {
        await this.cooldownManager.setCooldown(
          plan.accountId,
          new Date(Date.now() + 10 * 60 * 1000) // 10분 후
        );
      }

      return {
        sessionId: plan.sessionId,
        success: jumpResult.success,
        message: jumpResult.message,
        visitCount: jumpResult.visitCount,
        nextAvailableTime: jumpResult.success ?
          new Date(Date.now() + 10 * 60 * 1000) : undefined
      };

    } catch (error) {
      console.error(`Single jump execution failed for ${plan.sessionId}:`, error);

      return {
        sessionId: plan.sessionId,
        success: false,
        message: `실행 오류: ${error.message}`,
        visitCount: 0
      };
    } finally {
      // 브라우저 세션 정리
      if (session) {
        await this.browserPool.releaseSession(session.id);
      }
    }
  }

  /**
   * 점프 결과를 데이터베이스에 기록
   */
  private async recordJumpResult(plan: JumpExecutionPlan, result: any) {
    await prisma.jumpLog.create({
      data: {
        accountId: plan.accountId,
        success: result.success,
        message: result.message,
        ipAddress: '0.0.0.0', // 실제 IP 주소로 교체
        visitCount: result.visitCount,
        executionTime: new Date()
      }
    });
  }

  /**
   * 활성 실행 상태 조회
   */
  getActiveExecutions(): JumpExecutionPlan[] {
    return Array.from(this.activeExecutions.values());
  }

  /**
   * 스케줄러 종료
   */
  async shutdown(): Promise<void> {
    await this.browserPool.releaseAllSessions();
    this.removeAllListeners();
  }
}

/**
 * 쿨다운 관리자
 */
class CooldownManager {
  /**
   * 모든 계정의 쿨다운 상태 확인
   */
  async checkAllCooldowns(accountIds: string[]): Promise<Map<string, Date>> {
    const cooldowns = await prisma.accountCooldown.findMany({
      where: {
        accountId: {
          in: accountIds
        },
        nextAvailable: {
          gt: new Date()
        }
      }
    });

    const cooldownMap = new Map<string, Date>();

    for (const cooldown of cooldowns) {
      cooldownMap.set(cooldown.accountId, cooldown.nextAvailable);
    }

    return cooldownMap;
  }

  /**
   * 계정 쿨다운 설정
   */
  async setCooldown(accountId: string, nextAvailable: Date): Promise<void> {
    await prisma.accountCooldown.upsert({
      where: { accountId },
      update: {
        lastJump: new Date(),
        nextAvailable,
        jumpCount: {
          increment: 1
        }
      },
      create: {
        accountId,
        lastJump: new Date(),
        nextAvailable,
        jumpCount: 1
      }
    });
  }
}

/**
 * 트래픽 분석기
 */
class TrafficAnalyzer {
  /**
   * 사이트 트래픽 점수 계산
   */
  async getSiteTrafficScore(siteId: string): Promise<number> {
    const currentHour = new Date().getHours();

    const trafficStats = await prisma.siteTrafficStats.findFirst({
      where: {
        siteId,
        hourSlot: currentHour
      }
    });

    if (!trafficStats) {
      return 0.5; // 기본값
    }

    // 평균 부하를 기반으로 점수 계산 (부하가 높을수록 낮은 점수)
    return Math.max(0, 1 - (trafficStats.avgLoad / 100));
  }
}

export default SmartJumpScheduler;
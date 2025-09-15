import { Browser, Page, chromium } from 'playwright';
import { EventEmitter } from 'events';

interface BrowserSession {
  id: string;
  browser: Browser;
  page: Page;
  siteId: string;
  accountId: string;
  isActive: boolean;
  startTime: Date;
  visitCount: number;
}

interface JumpResult {
  success: boolean;
  siteId: string;
  accountId: string;
  message: string;
  visitCount: number;
  timestamp: Date;
}

export class BrowserPoolManager extends EventEmitter {
  private sessions: Map<string, BrowserSession> = new Map();
  private maxConcurrent: number = 10;
  private currentSessions: number = 0;
  private minVisitsPerIP: number = 10;

  constructor(options?: { maxConcurrent?: number; minVisitsPerIP?: number }) {
    super();
    this.maxConcurrent = options?.maxConcurrent || 10;
    this.minVisitsPerIP = options?.minVisitsPerIP || 10;
  }

  /**
   * 브라우저 세션 할당
   */
  async allocateBrowser(
    siteId: string,
    accountId: string,
    userAgent?: string
  ): Promise<BrowserSession> {
    if (this.currentSessions >= this.maxConcurrent) {
      throw new Error('Maximum concurrent sessions reached');
    }

    const sessionId = `${siteId}_${accountId}_${Date.now()}`;

    const browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });

    const page = await browser.newPage({
      userAgent: userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });

    const session: BrowserSession = {
      id: sessionId,
      browser,
      page,
      siteId,
      accountId,
      isActive: true,
      startTime: new Date(),
      visitCount: 0
    };

    this.sessions.set(sessionId, session);
    this.currentSessions++;

    this.emit('sessionCreated', session);
    return session;
  }

  /**
   * 사이트 로그인 처리
   */
  async loginToSite(
    session: BrowserSession,
    siteConfig: any
  ): Promise<boolean> {
    try {
      const { page } = session;

      // 로그인 페이지 이동
      await page.goto(siteConfig.loginUrl, {
        waitUntil: 'networkidle',
        timeout: 30000
      });

      // 사이트별 로그인 로직
      switch (siteConfig.type) {
        case 'gnuboard_ajax':
          return await this.handleGnuboardLogin(page, siteConfig);
        case 'opstar_ajax':
          return await this.handleOpstarLogin(page, siteConfig);
        case 'custom_ajax':
          return await this.handleCustomLogin(page, siteConfig);
        default:
          throw new Error(`Unsupported site type: ${siteConfig.type}`);
      }
    } catch (error) {
      console.error(`Login failed for site ${session.siteId}:`, error);
      return false;
    }
  }

  /**
   * 그누보드 로그인 처리
   */
  private async handleGnuboardLogin(page: Page, config: any): Promise<boolean> {
    await page.fill('input[name="mb_id"]', config.username);
    await page.fill('input[name="mb_password"]', config.password);

    await Promise.all([
      page.waitForResponse(response =>
        response.url().includes('login_check.php') && response.status() === 200
      ),
      page.click('button[type="submit"], input[type="submit"]')
    ]);

    // 로그인 성공 확인
    await page.waitForTimeout(2000);
    const content = await page.content();
    return content.includes('logout') || content.includes('로그아웃');
  }

  /**
   * 오피스타 로그인 처리
   */
  private async handleOpstarLogin(page: Page, config: any): Promise<boolean> {
    const loginData = {
      act: 'login',
      user_id: config.username,
      user_pw: config.password,
      referer: config.baseUrl
    };

    const response = await page.evaluate(async (data) => {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        formData.append(key, value as string);
      });

      const response = await fetch('/login/login_proc.php', {
        method: 'POST',
        body: formData,
        headers: {
          'X-Requested-With': 'XMLHttpRequest'
        }
      });

      return response.json();
    }, loginData);

    return response?.result === true;
  }

  /**
   * 커스텀 로그인 처리
   */
  private async handleCustomLogin(page: Page, config: any): Promise<boolean> {
    // 사이트별 커스텀 로직 구현
    // 줄마사지 등 특별한 로그인 과정이 필요한 사이트
    await page.fill('input[name="mb_id"]', config.username);
    await page.fill('input[name="mb_password"]', config.password);

    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);

    const content = await page.content();
    return content.includes('logout') || content.includes('로그아웃');
  }

  /**
   * 점프 실행
   */
  async executeJump(
    session: BrowserSession,
    siteConfig: any
  ): Promise<JumpResult> {
    try {
      const { page } = session;

      // 점프 페이지로 이동
      await page.goto(siteConfig.jumpPageUrl || siteConfig.baseUrl, {
        waitUntil: 'networkidle',
        timeout: 30000
      });

      // 남은 점프 횟수 확인
      const remainingJumps = await this.checkRemainingJumps(page, siteConfig);

      if (remainingJumps <= 0) {
        return {
          success: false,
          siteId: session.siteId,
          accountId: session.accountId,
          message: '점프 가능 횟수가 없습니다',
          visitCount: session.visitCount,
          timestamp: new Date()
        };
      }

      // 쿨다운 확인
      const canJump = await this.checkJumpCooldown(page, siteConfig);

      if (!canJump) {
        return {
          success: false,
          siteId: session.siteId,
          accountId: session.accountId,
          message: '쿨다운 시간이 남아있습니다',
          visitCount: session.visitCount,
          timestamp: new Date()
        };
      }

      // 실제 점프 실행
      const jumpSuccess = await this.performJump(page, siteConfig);

      if (jumpSuccess) {
        session.visitCount++;

        return {
          success: true,
          siteId: session.siteId,
          accountId: session.accountId,
          message: '점프 실행 성공',
          visitCount: session.visitCount,
          timestamp: new Date()
        };
      } else {
        return {
          success: false,
          siteId: session.siteId,
          accountId: session.accountId,
          message: '점프 실행 실패',
          visitCount: session.visitCount,
          timestamp: new Date()
        };
      }
    } catch (error) {
      console.error(`Jump execution failed for site ${session.siteId}:`, error);
      return {
        success: false,
        siteId: session.siteId,
        accountId: session.accountId,
        message: `오류: ${error.message}`,
        visitCount: session.visitCount,
        timestamp: new Date()
      };
    }
  }

  /**
   * 남은 점프 횟수 확인
   */
  private async checkRemainingJumps(page: Page, config: any): Promise<number> {
    try {
      const content = await page.content();

      // 사이트별 남은 점프 횟수 파싱 로직
      const remainingMatch = content.match(/남은점프\s*:\s*(\d+)|(\d+)개/);

      if (remainingMatch) {
        return parseInt(remainingMatch[1] || remainingMatch[2]);
      }

      return 0;
    } catch (error) {
      console.error('Failed to check remaining jumps:', error);
      return 0;
    }
  }

  /**
   * 점프 쿨다운 확인
   */
  private async checkJumpCooldown(page: Page, config: any): Promise<boolean> {
    try {
      const content = await page.content();

      // 타이머가 표시되는지 확인
      return !content.includes(':') || !content.match(/\d{2}:\d{2}/);
    } catch (error) {
      console.error('Failed to check jump cooldown:', error);
      return false;
    }
  }

  /**
   * 실제 점프 수행
   */
  private async performJump(page: Page, config: any): Promise<boolean> {
    try {
      switch (config.type) {
        case 'gnuboard_ajax':
          return await this.performGnuboardJump(page, config);
        case 'opstar_ajax':
          return await this.performOpstarJump(page, config);
        case 'custom_ajax':
          return await this.performCustomJump(page, config);
        default:
          throw new Error(`Unsupported jump type: ${config.type}`);
      }
    } catch (error) {
      console.error('Jump performance failed:', error);
      return false;
    }
  }

  /**
   * 그누보드 점프 수행
   */
  private async performGnuboardJump(page: Page, config: any): Promise<boolean> {
    const jumpData = {
      actType: 'actJump',
      mbId: ''
    };

    const response = await page.evaluate(async (data) => {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        formData.append(key, value as string);
      });

      const response = await fetch('/bbs/comp_jump.php', {
        method: 'POST',
        body: formData,
        headers: {
          'X-Requested-With': 'XMLHttpRequest'
        }
      });

      return response.status === 200;
    }, jumpData);

    return response;
  }

  /**
   * 오피스타 점프 수행
   */
  private async performOpstarJump(page: Page, config: any): Promise<boolean> {
    const jumpData = 'act=manual';

    const response = await page.evaluate(async (data) => {
      const response = await fetch('/c_member/jump_proc.php', {
        method: 'POST',
        body: data,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'X-Requested-With': 'XMLHttpRequest'
        }
      });

      const result = await response.json();
      return result?.result === true;
    }, jumpData);

    return response;
  }

  /**
   * 커스텀 점프 수행
   */
  private async performCustomJump(page: Page, config: any): Promise<boolean> {
    // seq 값 찾기
    const seqValue = await page.evaluate(() => {
      const scripts = document.querySelectorAll('script');
      for (const script of scripts) {
        if (script.textContent && script.textContent.includes('seq :')) {
          const match = script.textContent.match(/seq\s*:\s*["'](\d+)["']/);
          if (match) {
            return match[1];
          }
        }
      }
      return null;
    });

    if (!seqValue) {
      return false;
    }

    const response = await page.evaluate(async (seq) => {
      const formData = new FormData();
      formData.append('seq', seq);

      const response = await fetch('/ajax.jump.php', {
        method: 'POST',
        body: formData,
        headers: {
          'X-Requested-With': 'XMLHttpRequest'
        }
      });

      return response.status === 200;
    }, seqValue);

    return response;
  }

  /**
   * 세션 종료
   */
  async releaseSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);

    if (session) {
      try {
        await session.browser.close();
      } catch (error) {
        console.error('Error closing browser:', error);
      }

      this.sessions.delete(sessionId);
      this.currentSessions--;
      session.isActive = false;

      this.emit('sessionReleased', session);
    }
  }

  /**
   * 모든 세션 종료
   */
  async releaseAllSessions(): Promise<void> {
    const sessionIds = Array.from(this.sessions.keys());

    await Promise.all(
      sessionIds.map(sessionId => this.releaseSession(sessionId))
    );
  }

  /**
   * IP 변경이 필요한지 확인
   */
  shouldChangeIP(session: BrowserSession): boolean {
    return session.visitCount >= this.minVisitsPerIP;
  }

  /**
   * 현재 활성 세션 정보
   */
  getActiveSessionsInfo(): {
    total: number;
    active: number;
    sessions: BrowserSession[]
  } {
    const activeSessions = Array.from(this.sessions.values())
      .filter(session => session.isActive);

    return {
      total: this.sessions.size,
      active: activeSessions.length,
      sessions: activeSessions
    };
  }

  /**
   * 세션 상태 조회
   */
  getSessionById(sessionId: string): BrowserSession | undefined {
    return this.sessions.get(sessionId);
  }
}

export default BrowserPoolManager;
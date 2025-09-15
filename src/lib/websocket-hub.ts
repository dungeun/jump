import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { prisma } from './db';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

interface AgentConnection {
  socketId: string;
  agentId: string;
  ip: string;
  status: 'ONLINE' | 'BUSY' | 'OFFLINE';
  capabilities: {
    maxBrowsers: number;
    browserType: string;
    os: string;
    version: string;
  };
  lastSeen: Date;
  currentTasks: number;
}

interface JumpTask {
  taskId: string;
  type: 'JUMP' | 'LOGIN_TEST';
  userId: string;
  siteId: string;
  siteConfig: any;
  accountInfo: any;
  priority: number;
  agentId?: string;
  timeout?: number;
  credentials?: {
    username: string;
    password: string;
  };
  createdAt: Date;
}

interface TaskResult {
  agentId: string;
  result: {
    success: boolean;
    taskId: string;
    siteId?: string;
    error?: string;
    timestamp: string;
  };
}

export class WebSocketHub {
  private io: SocketIOServer;
  private agents: Map<string, AgentConnection> = new Map();
  private taskQueue: JumpTask[] = [];
  private activeTasks: Map<string, JumpTask> = new Map();
  private SECRET_KEY: string;

  constructor(httpServer: HTTPServer) {
    this.SECRET_KEY = process.env.WEBSOCKET_SECRET || 'default-secret-key';

    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      },
      transports: ['websocket']
    });

    this.setupHandlers();
    this.startTaskDistributor();
    this.startHealthCheck();
  }

  private setupHandlers(): void {
    this.io.use(async (socket, next) => {
      // 인증 미들웨어
      try {
        const token = socket.handshake.auth.token;
        const agentId = socket.handshake.auth.agent_id;

        if (!token || !agentId) {
          return next(new Error('Authentication error'));
        }

        // 토큰 검증
        const isValid = this.verifyAuthToken(token, agentId);
        if (!isValid) {
          return next(new Error('Invalid token'));
        }

        socket.data.agentId = agentId;
        next();
      } catch (err) {
        next(new Error('Authentication error'));
      }
    });

    this.io.on('connection', (socket) => {
      console.log(`New agent connection: ${socket.id}`);

      socket.on('register_agent', async (data) => {
        await this.handleAgentRegistration(socket, data);
      });

      socket.on('jump_result', async (data: TaskResult) => {
        await this.handleJumpResult(data);
      });

      socket.on('login_test_result', async (data: any) => {
        await this.handleLoginTestResult(data);
      });

      socket.on('heartbeat', async (data) => {
        await this.handleHeartbeat(socket.data.agentId);
      });

      socket.on('ip_changed', async (data) => {
        await this.handleIPChange(data);
      });

      socket.on('disconnect', () => {
        this.handleAgentDisconnect(socket.id);
      });

      socket.on('error', (error) => {
        console.error(`Socket error for ${socket.data.agentId}:`, error);
      });
    });
  }

  private verifyAuthToken(token: string, agentId: string): boolean {
    try {
      const [message, signature] = token.split(':').slice(0, -1).join(':').split(':');
      const [id, timestamp] = message.split(':');

      // 시간 확인 (5분 이내)
      const now = Math.floor(Date.now() / 1000);
      const tokenTime = parseInt(timestamp);
      if (now - tokenTime > 300) {
        return false;
      }

      // 서명 확인
      const expectedSignature = crypto
        .createHmac('sha256', this.SECRET_KEY)
        .update(message)
        .digest('hex');

      return signature === expectedSignature && id === agentId;
    } catch {
      return false;
    }
  }

  private async handleAgentRegistration(socket: any, data: any): Promise<void> {
    const agentId = socket.data.agentId;

    // 에이전트 정보 저장
    this.agents.set(agentId, {
      socketId: socket.id,
      agentId: agentId,
      ip: data.ip,
      status: 'ONLINE',
      capabilities: data.capabilities,
      lastSeen: new Date(),
      currentTasks: 0
    });

    // 소켓 ID 매핑
    socket.join(`agent:${agentId}`);

    // DB 업데이트
    try {
      await prisma.agent.upsert({
        where: { id: agentId },
        update: {
          ip: data.ip,
          status: 'ONLINE',
          lastSeen: new Date(),
          systemInfo: data.system_info,
          capabilities: data.capabilities
        },
        create: {
          id: agentId,
          ip: data.ip,
          status: 'ONLINE',
          systemInfo: data.system_info,
          capabilities: data.capabilities
        }
      });

      console.log(`Agent registered: ${agentId} from ${data.ip}`);
      socket.emit('registration_success', { agentId });

    } catch (error) {
      console.error(`Failed to register agent ${agentId}:`, error);
      socket.emit('registration_failed', { error: 'Database error' });
    }
  }

  private async handleLoginTestResult(data: any): Promise<void> {
    const { agentId, result } = data;
    const task = this.activeTasks.get(result.taskId);

    if (!task) {
      console.error(`Login test task not found: ${result.taskId}`);
      return;
    }

    // 작업 완료 처리
    this.activeTasks.delete(result.taskId);

    // 에이전트 상태 업데이트
    const agent = this.agents.get(agentId);
    if (agent) {
      agent.currentTasks--;
      if (agent.currentTasks === 0) {
        agent.status = 'ONLINE';
      }
    }

    // DB에 로그인 테스트 결과 저장
    try {
      await prisma.loginTest.update({
        where: { id: result.taskId },
        data: {
          status: result.success ? 'SUCCESS' : 'FAILED',
          endTime: new Date(),
          responseTime: result.responseTime,
          errorMessage: result.error,
          errorCode: result.errorCode,
          botDetected: result.botDetected || false,
          captchaDetected: result.captchaDetected || false,
          ipAddress: agent?.ip || '0.0.0.0',
          userAgent: result.userAgent,
          metadata: result.metadata
        }
      });

      // 성공한 경우 계정 상태 업데이트
      if (result.success) {
        await prisma.account.update({
          where: { id: task.accountInfo.id },
          data: {
            loginStatus: 'SUCCESS',
            lastTestAt: new Date(),
            isVerified: true,
            lastLogin: new Date()
          }
        });
      } else {
        await prisma.account.update({
          where: { id: task.accountInfo.id },
          data: {
            loginStatus: 'FAILED',
            lastTestAt: new Date(),
            isVerified: false
          }
        });
      }

      console.log(`Login test ${result.taskId} completed by ${agentId}: ${result.success}`);

    } catch (error) {
      console.error(`Failed to save login test result:`, error);
    }
  }

  private async handleJumpResult(data: TaskResult): Promise<void> {
    const { agentId, result } = data;
    const task = this.activeTasks.get(result.taskId);

    if (!task) {
      console.error(`Task not found: ${result.taskId}`);
      return;
    }

    // 작업 완료 처리
    this.activeTasks.delete(result.taskId);

    // 에이전트 상태 업데이트
    const agent = this.agents.get(agentId);
    if (agent) {
      agent.currentTasks--;
      if (agent.currentTasks === 0) {
        agent.status = 'ONLINE';
      }
    }

    // DB에 결과 저장
    try {
      await prisma.jumpLog.create({
        data: {
          accountId: task.accountInfo.id,
          success: result.result.success,
          message: result.result.error || 'Success',
          ipAddress: agent?.ip || '0.0.0.0',
          agentId: agentId,
          executionTime: new Date(result.result.timestamp)
        }
      });

      // 성공한 경우 쿨다운 설정
      if (result.result.success) {
        await prisma.accountCooldown.upsert({
          where: { accountId: task.accountInfo.id },
          update: {
            lastJump: new Date(),
            nextAvailable: new Date(Date.now() + 10 * 60 * 1000), // 10분 후
            jumpCount: { increment: 1 }
          },
          create: {
            accountId: task.accountInfo.id,
            lastJump: new Date(),
            nextAvailable: new Date(Date.now() + 10 * 60 * 1000),
            jumpCount: 1
          }
        });
      }

      console.log(`Task ${result.taskId} completed by ${agentId}: ${result.result.success}`);

    } catch (error) {
      console.error(`Failed to save jump result:`, error);
    }
  }

  private async handleHeartbeat(agentId: string): Promise<void> {
    const agent = this.agents.get(agentId);
    if (agent) {
      agent.lastSeen = new Date();
    }
  }

  private async handleIPChange(data: any): Promise<void> {
    const { agentId, newIp } = data;
    const agent = this.agents.get(agentId);

    if (agent) {
      agent.ip = newIp;

      // DB 업데이트
      await prisma.agent.update({
        where: { id: agentId },
        data: { ip: newIp }
      });

      console.log(`Agent ${agentId} IP changed to ${newIp}`);
    }
  }

  private handleAgentDisconnect(socketId: string): void {
    // 소켓 ID로 에이전트 찾기
    let disconnectedAgentId: string | null = null;

    for (const [agentId, agent] of this.agents.entries()) {
      if (agent.socketId === socketId) {
        disconnectedAgentId = agentId;
        break;
      }
    }

    if (disconnectedAgentId) {
      const agent = this.agents.get(disconnectedAgentId);
      if (agent) {
        agent.status = 'OFFLINE';

        // DB 업데이트
        prisma.agent.update({
          where: { id: disconnectedAgentId },
          data: { status: 'OFFLINE' }
        }).catch(console.error);

        console.log(`Agent disconnected: ${disconnectedAgentId}`);

        // 해당 에이전트의 활성 작업 재큐
        for (const [taskId, task] of this.activeTasks.entries()) {
          // 작업 재큐 로직
          this.taskQueue.push(task);
          this.activeTasks.delete(taskId);
        }
      }
    }
  }

  /**
   * 작업 분배기
   */
  private async startTaskDistributor(): Promise<void> {
    setInterval(() => {
      this.distributeQueuedTasks();
    }, 1000); // 1초마다 확인
  }

  private async distributeQueuedTasks(): Promise<void> {
    if (this.taskQueue.length === 0) return;

    // 가용 에이전트 찾기
    const availableAgents = Array.from(this.agents.values())
      .filter(agent =>
        agent.status === 'ONLINE' &&
        agent.currentTasks < agent.capabilities.maxBrowsers
      )
      .sort((a, b) => a.currentTasks - b.currentTasks); // 작업이 적은 에이전트 우선

    for (const agent of availableAgents) {
      if (this.taskQueue.length === 0) break;

      const tasksToAssign = Math.min(
        agent.capabilities.maxBrowsers - agent.currentTasks,
        this.taskQueue.length
      );

      for (let i = 0; i < tasksToAssign; i++) {
        const task = this.taskQueue.shift();
        if (!task) break;

        // 작업 전송
        const taskPayload = {
          task_id: task.taskId,
          task_type: task.type,
          site_id: task.siteId,
          site_config: task.siteConfig,
          account_info: task.accountInfo,
          priority: task.priority,
          timeout: task.timeout || 60000
        };

        if (task.type === 'LOGIN_TEST' && task.credentials) {
          taskPayload.credentials = task.credentials;
        }

        const eventName = task.type === 'LOGIN_TEST' ? 'execute_login_test' : 'execute_jump';
        this.io.to(`agent:${agent.agentId}`).emit(eventName, taskPayload);

        // 상태 업데이트
        agent.currentTasks++;
        if (agent.currentTasks >= agent.capabilities.maxBrowsers) {
          agent.status = 'BUSY';
        }

        this.activeTasks.set(task.taskId, task);

        console.log(`Task ${task.taskId} assigned to ${agent.agentId}`);
      }
    }
  }

  /**
   * 헬스 체크
   */
  private startHealthCheck(): void {
    setInterval(() => {
      const now = new Date();
      const timeout = 30000; // 30초

      for (const [agentId, agent] of this.agents.entries()) {
        if (now.getTime() - agent.lastSeen.getTime() > timeout) {
          if (agent.status !== 'OFFLINE') {
            agent.status = 'OFFLINE';
            console.log(`Agent ${agentId} marked as offline (timeout)`);

            // DB 업데이트
            prisma.agent.update({
              where: { id: agentId },
              data: { status: 'OFFLINE' }
            }).catch(console.error);
          }
        }
      }
    }, 10000); // 10초마다 확인
  }

  /**
   * 외부 API 메서드
   */
  public async queueJumpTask(task: JumpTask): Promise<void> {
    this.taskQueue.push(task);
    console.log(`${task.type} task ${task.taskId} queued. Queue size: ${this.taskQueue.length}`);
  }

  public async queueLoginTest(task: JumpTask): Promise<void> {
    task.type = 'LOGIN_TEST';
    this.taskQueue.push(task);
    console.log(`Login test task ${task.taskId} queued. Queue size: ${this.taskQueue.length}`);
  }

  public getAgentStatus(): Map<string, AgentConnection> {
    return this.agents;
  }

  public getQueueStatus(): { queued: number; active: number } {
    return {
      queued: this.taskQueue.length,
      active: this.activeTasks.size
    };
  }

  public async forceDisconnectAgent(agentId: string): Promise<void> {
    const agent = this.agents.get(agentId);
    if (agent) {
      this.io.to(`agent:${agentId}`).disconnectSockets(true);
      this.agents.delete(agentId);
    }
  }
}

// 싱글톤 인스턴스
let webSocketHub: WebSocketHub | null = null;

export function initializeWebSocketHub(httpServer: HTTPServer): WebSocketHub {
  if (!webSocketHub) {
    webSocketHub = new WebSocketHub(httpServer);
  }
  return webSocketHub;
}

export function getWebSocketHub(): WebSocketHub | null {
  return webSocketHub;
}
'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, CheckCircle, Clock, Play, Square, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ExecutionPlan {
  siteId: string;
  accountId: string;
  priority: number;
  canExecuteNow: boolean;
  cooldownEndTime?: string;
}

interface ExecutionResult {
  sessionId: string;
  success: boolean;
  message: string;
  visitCount: number;
  nextAvailableTime?: string;
}

interface JumpSession {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  sessionStart: string;
  sessionEnd?: string;
  sitesCount: number;
  ipAddress: string;
}

interface JumpExecutionPanelProps {
  userSites: any[];
  onExecutionComplete?: (results: any) => void;
}

export default function JumpExecutionPanel({ userSites, onExecutionComplete }: JumpExecutionPanelProps) {
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentSession, setCurrentSession] = useState<JumpSession | null>(null);
  const [executionPlans, setExecutionPlans] = useState<ExecutionPlan[]>([]);
  const [executionResults, setExecutionResults] = useState<any[]>([]);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  const [executionOptions, setExecutionOptions] = useState({
    respectCooldowns: true,
    forceExecution: false
  });

  // 자동 새로고침 타이머
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isExecuting && currentSession) {
      interval = setInterval(() => {
        fetchSessionStatus(currentSession.id);
      }, 2000); // 2초마다 상태 확인
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isExecuting, currentSession]);

  /**
   * 점프 실행 시작
   */
  const handleStartExecution = async () => {
    try {
      setIsExecuting(true);
      setError(null);
      setProgress(0);

      const response = await fetch('/api/jump/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          targetSites: selectedSites.length > 0 ? selectedSites : undefined,
          options: executionOptions
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '점프 실행 실패');
      }

      if (data.success) {
        setCurrentSession({
          id: data.sessionId,
          status: 'ACTIVE',
          sessionStart: new Date().toISOString(),
          sitesCount: data.plans?.length || 0,
          ipAddress: '0.0.0.0'
        });
        setExecutionPlans(data.plans || []);

        // 진행률 추적 시작
        trackExecutionProgress(data.sessionId);
      } else {
        setError(data.message || '실행 가능한 계정이 없습니다');
        setIsExecuting(false);
      }

    } catch (error) {
      console.error('Execution start failed:', error);
      setError(error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다');
      setIsExecuting(false);
    }
  };

  /**
   * 점프 실행 중지
   */
  const handleStopExecution = async () => {
    if (!currentSession) return;

    try {
      const response = await fetch(`/api/jump/execute?sessionId=${currentSession.id}`, {
        method: 'DELETE'
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setIsExecuting(false);
        setCurrentSession(prev => prev ? { ...prev, status: 'CANCELLED' } : null);
      } else {
        setError(data.error || '중지 실패');
      }

    } catch (error) {
      console.error('Execution stop failed:', error);
      setError('중지 중 오류가 발생했습니다');
    }
  };

  /**
   * 실행 진행률 추적
   */
  const trackExecutionProgress = async (sessionId: string) => {
    try {
      const response = await fetch(`/api/jump/execute?sessionId=${sessionId}`);
      const data = await response.json();

      if (response.ok && data.session) {
        const session = data.session;
        setCurrentSession(session);
        setExecutionResults(data.logs || []);

        // 진행률 계산
        if (session.sitesCount > 0) {
          const completedCount = (data.logs || []).length;
          const progressPercentage = Math.min((completedCount / session.sitesCount) * 100, 100);
          setProgress(progressPercentage);
        }

        // 실행 완료 확인
        if (session.status !== 'ACTIVE') {
          setIsExecuting(false);

          if (onExecutionComplete) {
            onExecutionComplete({
              session,
              summary: data.summary,
              results: data.logs
            });
          }
        }
      }

    } catch (error) {
      console.error('Failed to track progress:', error);
    }
  };

  /**
   * 세션 상태 조회
   */
  const fetchSessionStatus = async (sessionId: string) => {
    try {
      const response = await fetch(`/api/jump/execute?sessionId=${sessionId}`);
      const data = await response.json();

      if (response.ok && data.session) {
        setCurrentSession(data.session);
        setExecutionResults(data.logs || []);

        // 진행률 업데이트
        if (data.session.sitesCount > 0) {
          const completedCount = (data.logs || []).length;
          const progressPercentage = Math.min((completedCount / data.session.sitesCount) * 100, 100);
          setProgress(progressPercentage);
        }

        // 실행 완료 체크
        if (data.session.status !== 'ACTIVE' && isExecuting) {
          setIsExecuting(false);
        }
      }

    } catch (error) {
      console.error('Failed to fetch session status:', error);
    }
  };

  /**
   * 사이트 선택 토글
   */
  const toggleSiteSelection = (siteId: string) => {
    setSelectedSites(prev =>
      prev.includes(siteId)
        ? prev.filter(id => id !== siteId)
        : [...prev, siteId]
    );
  };

  /**
   * 모든 사이트 선택/해제
   */
  const toggleAllSites = () => {
    if (selectedSites.length === userSites.length) {
      setSelectedSites([]);
    } else {
      setSelectedSites(userSites.map(site => site.id));
    }
  };

  /**
   * 실행 결과 상태 아이콘
   */
  const getStatusIcon = (success: boolean) => {
    return success ? (
      <CheckCircle className="h-4 w-4 text-green-500" />
    ) : (
      <AlertCircle className="h-4 w-4 text-red-500" />
    );
  };

  /**
   * 쿨다운 시간 표시
   */
  const formatCooldownTime = (cooldownEndTime: string) => {
    const endTime = new Date(cooldownEndTime);
    const now = new Date();
    const diff = endTime.getTime() - now.getTime();

    if (diff <= 0) return '실행 가능';

    const minutes = Math.floor(diff / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return `${minutes}분 ${seconds}초 후`;
  };

  return (
    <div className="space-y-6">
      {/* 실행 제어 패널 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="h-5 w-5" />
            점프 실행 제어
          </CardTitle>
          <CardDescription>
            동시 실행으로 빠르고 효율적인 점프 처리
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 사이트 선택 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">대상 사이트 선택</label>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleAllSites}
              >
                {selectedSites.length === userSites.length ? '전체 해제' : '전체 선택'}
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {userSites.map((site) => (
                <div key={site.id} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id={`site-${site.id}`}
                    checked={selectedSites.includes(site.id)}
                    onChange={() => toggleSiteSelection(site.id)}
                    disabled={isExecuting}
                    className="rounded"
                  />
                  <label
                    htmlFor={`site-${site.id}`}
                    className="text-sm truncate cursor-pointer"
                  >
                    {site.name}
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* 실행 옵션 */}
          <div className="space-y-2">
            <label className="text-sm font-medium">실행 옵션</label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="respectCooldowns"
                  checked={executionOptions.respectCooldowns}
                  onChange={(e) => setExecutionOptions(prev => ({
                    ...prev,
                    respectCooldowns: e.target.checked
                  }))}
                  disabled={isExecuting}
                />
                <label htmlFor="respectCooldowns" className="text-sm">
                  쿨다운 시간 준수
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="forceExecution"
                  checked={executionOptions.forceExecution}
                  onChange={(e) => setExecutionOptions(prev => ({
                    ...prev,
                    forceExecution: e.target.checked
                  }))}
                  disabled={isExecuting}
                />
                <label htmlFor="forceExecution" className="text-sm">
                  강제 실행 (쿨다운 무시)
                </label>
              </div>
            </div>
          </div>

          {/* 실행 버튼 */}
          <div className="flex gap-2">
            <Button
              onClick={handleStartExecution}
              disabled={isExecuting || userSites.length === 0}
              className="flex-1"
            >
              {isExecuting ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  실행 중...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  점프 실행
                </>
              )}
            </Button>

            {isExecuting && (
              <Button
                variant="destructive"
                onClick={handleStopExecution}
              >
                <Square className="h-4 w-4 mr-2" />
                중지
              </Button>
            )}
          </div>

          {/* 에러 메시지 */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* 실행 상태 */}
      {currentSession && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>실행 상태</span>
              <Badge variant={
                currentSession.status === 'ACTIVE' ? 'default' :
                currentSession.status === 'COMPLETED' ? 'success' :
                'destructive'
              }>
                {currentSession.status === 'ACTIVE' ? '실행 중' :
                 currentSession.status === 'COMPLETED' ? '완료' :
                 currentSession.status === 'FAILED' ? '실패' : '중지'}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* 진행률 */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>진행률</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>

            {/* 세션 정보 */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">시작 시간:</span>
                <div>{new Date(currentSession.sessionStart).toLocaleString()}</div>
              </div>
              <div>
                <span className="font-medium">대상 사이트:</span>
                <div>{currentSession.sitesCount}개</div>
              </div>
              <div>
                <span className="font-medium">IP 주소:</span>
                <div>{currentSession.ipAddress}</div>
              </div>
              {currentSession.sessionEnd && (
                <div>
                  <span className="font-medium">종료 시간:</span>
                  <div>{new Date(currentSession.sessionEnd).toLocaleString()}</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 실행 결과 */}
      {(executionPlans.length > 0 || executionResults.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>실행 결과</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="results" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="results">실행 결과</TabsTrigger>
                <TabsTrigger value="plans">실행 계획</TabsTrigger>
              </TabsList>

              <TabsContent value="results" className="space-y-2">
                {executionResults.length > 0 ? (
                  executionResults.map((result, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(result.success)}
                        <div>
                          <div className="font-medium">{result.account?.site?.name}</div>
                          <div className="text-sm text-gray-600">{result.account?.username}</div>
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className={result.success ? 'text-green-600' : 'text-red-600'}>
                          {result.message}
                        </div>
                        <div className="text-gray-500">
                          {new Date(result.executionTime).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    실행 결과가 없습니다
                  </div>
                )}
              </TabsContent>

              <TabsContent value="plans" className="space-y-2">
                {executionPlans.length > 0 ? (
                  executionPlans.map((plan, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {plan.canExecuteNow ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <Clock className="h-4 w-4 text-yellow-500" />
                        )}
                        <div>
                          <div className="font-medium">사이트 {plan.siteId}</div>
                          <div className="text-sm text-gray-600">계정: {plan.accountId}</div>
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className="font-medium">우선순위: {plan.priority}</div>
                        {plan.cooldownEndTime && (
                          <div className="text-gray-500">
                            {formatCooldownTime(plan.cooldownEndTime)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    실행 계획이 없습니다
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
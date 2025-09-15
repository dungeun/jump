'use client'

import { useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { LogOut, Globe, Key, Calendar, Check, ChevronRight, ChevronLeft, List, Play, Pause, Trash2, Edit2 } from 'lucide-react'
import SiteSelectorNew from './SiteSelectorNew'
import AccountManagerStep from './AccountManagerStep'
import ScheduleManagerStep from './ScheduleManagerStep'
import ScheduleList from './ScheduleList'

type Step = 'sites' | 'accounts' | 'schedule' | 'complete' | 'list'

export default function UserDashboardStepper() {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const selectedSites = useAuthStore((state) => state.selectedSites)
  const [currentStep, setCurrentStep] = useState<Step>('sites')
  const [completedSteps, setCompletedSteps] = useState<Set<Step>>(new Set())

  const steps = [
    { id: 'sites' as const, label: '사이트 선택', icon: Globe, description: '점프할 사이트를 선택하세요' },
    { id: 'accounts' as const, label: '계정 등록', icon: Key, description: '선택한 사이트의 계정을 등록하세요' },
    { id: 'schedule' as const, label: '시간 설정', icon: Calendar, description: '점프 스케줄을 설정하세요' },
  ]

  const currentStepIndex = steps.findIndex(s => s.id === currentStep)

  const handleNext = () => {
    if (currentStep === 'sites' && selectedSites.length === 0) {
      alert('최소 1개 이상의 사이트를 선택해주세요.')
      return
    }

    const completed = new Set(completedSteps)
    completed.add(currentStep)
    setCompletedSteps(completed)

    if (currentStep === 'sites') {
      setCurrentStep('accounts')
    } else if (currentStep === 'accounts') {
      setCurrentStep('schedule')
    } else if (currentStep === 'schedule') {
      setCurrentStep('complete')
    }
  }

  const handlePrev = () => {
    if (currentStep === 'accounts') {
      setCurrentStep('sites')
    } else if (currentStep === 'schedule') {
      setCurrentStep('accounts')
    } else if (currentStep === 'complete') {
      setCurrentStep('schedule')
    }
  }

  const handleStepClick = (step: Step) => {
    const stepIndex = steps.findIndex(s => s.id === step)
    if (stepIndex <= currentStepIndex || completedSteps.has(steps[stepIndex - 1]?.id)) {
      setCurrentStep(step)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold">점프 플랫폼</h1>
              <span className="ml-4 text-sm text-gray-700 font-medium">
                사용자 대시보드
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-800 font-medium">
                {user?.name}님
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-2 text-sm text-gray-700 hover:text-gray-900 font-medium"
              >
                <LogOut className="w-4 h-4" />
                로그아웃
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Subscription Status */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-blue-900">구독 상태</h3>
              <p className="text-sm text-blue-700 mt-1">
                만료일: {user?.subscription.expiresAt ? new Date(user.subscription.expiresAt).toLocaleDateString() : '-'}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm font-medium text-blue-900">
                {user?.subscription.plan === 'basic' ? '기본 플랜 (10만원)' : '프리미엄 플랜 (20만원)'}
              </div>
              <button
                onClick={() => setCurrentStep('list')}
                className="flex items-center gap-2 px-4 py-2 bg-white text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
              >
                <List className="w-4 h-4" />
                스케줄 목록
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-8">
            {steps.map((step, index) => {
              const isActive = step.id === currentStep
              const isCompleted = completedSteps.has(step.id)
              const isClickable = index <= currentStepIndex || completedSteps.has(steps[index - 1]?.id)
              
              return (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex items-center">
                    <button
                      onClick={() => isClickable && handleStepClick(step.id)}
                      disabled={!isClickable}
                      className={`
                        relative flex items-center justify-center w-10 h-10 rounded-full transition-all
                        ${isActive ? 'bg-blue-600 text-white' : 
                          isCompleted ? 'bg-green-600 text-white' : 
                          isClickable ? 'bg-gray-200 text-gray-600 hover:bg-gray-300' :
                          'bg-gray-100 text-gray-400 cursor-not-allowed'}
                      `}
                    >
                      {isCompleted ? (
                        <Check className="w-5 h-5" />
                      ) : (
                        <span className="font-semibold">{index + 1}</span>
                      )}
                    </button>
                    <div className="ml-3">
                      <p className={`text-sm font-semibold ${
                        isActive ? 'text-gray-900' : 
                        isCompleted ? 'text-green-600' : 
                        'text-gray-700'
                      }`}>
                        {step.label}
                      </p>
                      <p className="text-xs text-gray-700 font-medium">{step.description}</p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-4 ${
                      isCompleted ? 'bg-green-600' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              )
            })}
          </div>

          {/* Step Content */}
          <div className="mt-8">
            {currentStep === 'sites' && (
              <div>
                <SiteSelectorNew />
                <div className="flex justify-end mt-6">
                  <button
                    onClick={handleNext}
                    disabled={selectedSites.length === 0}
                    className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    다음 단계
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {currentStep === 'accounts' && (
              <div>
                <AccountManagerStep />
                <div className="flex justify-between mt-6">
                  <button
                    onClick={handlePrev}
                    className="flex items-center gap-2 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    이전 단계
                  </button>
                  <button
                    onClick={handleNext}
                    className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    다음 단계
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {currentStep === 'schedule' && (
              <div>
                <ScheduleManagerStep />
                <div className="flex justify-between mt-6">
                  <button
                    onClick={handlePrev}
                    className="flex items-center gap-2 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    이전 단계
                  </button>
                  <button
                    onClick={handleNext}
                    className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    설정 완료
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {currentStep === 'complete' && (
              <div className="text-center py-12">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-2">설정 완료!</h3>
                <p className="text-gray-700 font-medium mb-8">
                  모든 설정이 완료되었습니다. 이제 점프 스케줄이 자동으로 실행됩니다.
                </p>
                <div className="flex justify-center gap-4">
                  <button
                    onClick={() => setCurrentStep('list')}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    스케줄 목록 보기
                  </button>
                  <button
                    onClick={() => {
                      setCurrentStep('sites')
                      setCompletedSteps(new Set())
                    }}
                    className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    새 스케줄 만들기
                  </button>
                </div>
              </div>
            )}

            {currentStep === 'list' && (
              <ScheduleList onNewSchedule={() => {
                setCurrentStep('sites')
                setCompletedSteps(new Set())
              }} />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
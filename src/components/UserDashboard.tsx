'use client'

import { useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { LogOut, Globe, Key, Calendar, Play, Pause } from 'lucide-react'
import SiteSelectorNew from './SiteSelectorNew'
import AccountManager from './AccountManager'
import ScheduleManager from './ScheduleManager'

export default function UserDashboard() {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const [activeTab, setActiveTab] = useState<'sites' | 'accounts' | 'schedules'>('sites')

  const tabs = [
    { id: 'sites' as const, label: '사이트 선택', icon: Globe },
    { id: 'accounts' as const, label: '계정 관리', icon: Key },
    { id: 'schedules' as const, label: '스케줄 관리', icon: Calendar },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold">점프 플랫폼</h1>
              <span className="ml-4 text-sm text-gray-500">
                사용자 대시보드
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-600">
                {user?.name}님
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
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
            <div className="text-sm font-medium text-blue-900">
              {user?.subscription.active ? '활성' : '비활성'}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm
                    ${activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 pb-12">
        {activeTab === 'sites' && <SiteSelectorNew />}
        {activeTab === 'accounts' && <AccountManager />}
        {activeTab === 'schedules' && <ScheduleManager />}
      </div>
    </div>
  )
}
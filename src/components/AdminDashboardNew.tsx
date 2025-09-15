'use client'

import { useState } from 'react'
import AdminLayout from './AdminLayout'
import PaymentManagementNew from './admin/PaymentManagementNew'
import SiteManagementNew from './admin/SiteManagementNew'
import UserAccountsManagement from './admin/UserAccountsManagement'
import { dummyUsers, getActiveUsers, getPendingPayments, calculateMonthlyRevenue, getSubscriptionStats } from '@/lib/dummy-data'
import { Users, Activity, DollarSign, TrendingUp, Package, CreditCard } from 'lucide-react'
import JumpCountManagement from './admin/JumpCountManagement'

export default function AdminDashboardNew() {
  const [activeMenu, setActiveMenu] = useState('overview')

  const stats = {
    totalUsers: dummyUsers.length,
    activeUsers: getActiveUsers().length,
    pendingPayments: getPendingPayments().length,
    monthlyRevenue: calculateMonthlyRevenue(),
  }

  const subscriptionStats = getSubscriptionStats()

  const renderContent = () => {
    switch (activeMenu) {
      case 'overview':
        return (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-700 font-medium">전체 사용자</p>
                    <p className="text-2xl font-semibold mt-1">{stats.totalUsers}</p>
                  </div>
                  <Users className="w-8 h-8 text-blue-500" />
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-700 font-medium">활성 사용자</p>
                    <p className="text-2xl font-semibold mt-1">{stats.activeUsers}</p>
                  </div>
                  <Activity className="w-8 h-8 text-green-500" />
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-700 font-medium">대기중 결제</p>
                    <p className="text-2xl font-semibold mt-1">{stats.pendingPayments}</p>
                  </div>
                  <CreditCard className="w-8 h-8 text-orange-500" />
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-700 font-medium">월 수익</p>
                    <p className="text-2xl font-semibold mt-1">₩{stats.monthlyRevenue.toLocaleString()}</p>
                  </div>
                  <DollarSign className="w-8 h-8 text-indigo-500" />
                </div>
              </div>
            </div>

            {/* Subscription Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold mb-4">상품별 가입 현황</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                    <div>
                      <p className="font-medium text-blue-900">기본 상품</p>
                      <p className="text-sm text-blue-700">월 10만원 / 계정 10개</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-900">{subscriptionStats.basic}</p>
                      <p className="text-sm text-blue-700">₩{subscriptionStats.basicRevenue.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                    <div>
                      <p className="font-medium text-purple-900">프리미엄 상품</p>
                      <p className="text-sm text-purple-700">월 20만원 / 계정 50개</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-purple-900">{subscriptionStats.premium}</p>
                      <p className="text-sm text-purple-700">₩{subscriptionStats.premiumRevenue.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold mb-4">시스템 사용 현황</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2">
                    <span className="text-gray-700 font-medium">총 등록 계정 수</span>
                    <span className="font-semibold">324개</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-gray-700 font-medium">활성 스케줄</span>
                    <span className="font-semibold">42개</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-gray-700 font-medium">오늘 점프 횟수</span>
                    <span className="font-semibold">8,421회</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-gray-700 font-medium">평균 성공률</span>
                    <span className="font-semibold text-green-600">98.5%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      
      case 'payments':
        return <PaymentManagementNew />
      
      case 'users':
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">사용자 관리</h2>
            <p className="text-gray-600">전체 사용자 목록 및 상세 관리 기능</p>
          </div>
        )
      
      case 'user-accounts':
        return <UserAccountsManagement />
      
      case 'sites':
        return <SiteManagementNew />
      
      case 'schedules':
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">스케줄 모니터링</h2>
            <p className="text-gray-600">실행 중인 스케줄 현황 및 로그</p>
          </div>
        )
      
      case 'api-keys':
        return <JumpCountManagement />
      
      case 'settings':
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">시스템 설정</h2>
            <p className="text-gray-600">전역 설정 및 환경 구성</p>
          </div>
        )
      
      default:
        return null
    }
  }

  return (
    <AdminLayout activeMenu={activeMenu} onMenuChange={setActiveMenu}>
      {renderContent()}
    </AdminLayout>
  )
}
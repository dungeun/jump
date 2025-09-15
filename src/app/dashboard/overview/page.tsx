'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import AdminLayout from '@/components/AdminLayout'
import { Users, Activity, DollarSign, CreditCard } from 'lucide-react'

export default function OverviewPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading } = useAuth()
  const [stats, setStats] = useState<any>(null)
  const [statsLoading, setStatsLoading] = useState(true)

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      router.push('/')
    }
  }, [isLoading, isAuthenticated, user, router])

  // Fetch statistics from API
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/stats?period=month')
        if (response.ok) {
          const data = await response.json()
          setStats(data)
        }
      } catch (error) {
        console.error('Failed to fetch stats:', error)
      } finally {
        setStatsLoading(false)
      }
    }

    if (user?.role === 'admin') {
      fetchStats()
    }
  }, [user])

  if (isLoading || statsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">로딩중...</div>
      </div>
    )
  }

  if (!user || user.role !== 'admin' || !stats) return null

  return (
    <AdminLayout activeMenu="overview" onMenuChange={(menu) => router.push(`/dashboard/${menu}`)}>
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-700 font-medium">전체 사용자</p>
                <p className="text-2xl font-semibold mt-1">{stats.users?.total || 0}</p>
              </div>
              <Users className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-700 font-medium">활성 사용자</p>
                <p className="text-2xl font-semibold mt-1">{stats.users?.active || 0}</p>
              </div>
              <Activity className="w-8 h-8 text-green-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-700 font-medium">대기중 결제</p>
                <p className="text-2xl font-semibold mt-1">{stats.revenue?.pendingCount || 0}</p>
              </div>
              <CreditCard className="w-8 h-8 text-orange-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-700 font-medium">월 수익</p>
                <p className="text-2xl font-semibold mt-1">₩{(stats.revenue?.monthly || 0).toLocaleString()}</p>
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
                  <p className="text-2xl font-bold text-blue-900">{stats.subscriptions?.basic || 0}</p>
                  <p className="text-sm text-blue-700">₩{(stats.subscriptions?.basicRevenue || 0).toLocaleString()}</p>
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                <div>
                  <p className="font-medium text-purple-900">프리미엄 상품</p>
                  <p className="text-sm text-purple-700">월 20만원 / 계정 50개</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-purple-900">{stats.subscriptions?.premium || 0}</p>
                  <p className="text-sm text-purple-700">₩{(stats.subscriptions?.premiumRevenue || 0).toLocaleString()}</p>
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
    </AdminLayout>
  )
}
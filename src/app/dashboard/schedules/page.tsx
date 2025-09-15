'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import AdminLayout from '@/components/AdminLayout'

export default function SchedulesPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading } = useAuth()

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      router.push('/')
    }
  }, [isLoading, isAuthenticated, user, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">로딩중...</div>
      </div>
    )
  }

  if (!user || user.role !== 'admin') return null

  return (
    <AdminLayout activeMenu="schedules" onMenuChange={(menu) => router.push(`/dashboard/${menu}`)}>
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">스케줄 모니터링</h2>
        <p className="text-gray-600">실행 중인 스케줄 현황 및 로그</p>
      </div>
    </AdminLayout>
  )
}
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import AdminLayout from '@/components/AdminLayout'

export default function UsersPage() {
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
    <AdminLayout activeMenu="users" onMenuChange={(menu) => router.push(`/dashboard/${menu}`)}>
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">사용자 관리</h2>
        <p className="text-gray-600">전체 사용자 목록 및 상세 관리 기능</p>
      </div>
    </AdminLayout>
  )
}
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import AdminLayout from '@/components/AdminLayout'
import JumpCountManagement from '@/components/admin/JumpCountManagement'

export default function ApiKeysPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading } = useAuth()

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'ADMIN')) {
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

  if (!user || user.role !== 'ADMIN') return null

  return (
    <AdminLayout activeMenu="api-keys" onMenuChange={(menu) => router.push(`/dashboard/${menu}`)}>
      <JumpCountManagement />
    </AdminLayout>
  )
}
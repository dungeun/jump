'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import AdminLayout from '@/components/AdminLayout'
import SiteManagementNew from '@/components/admin/SiteManagementNew'

export default function SitesPage() {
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
    <AdminLayout activeMenu="sites" onMenuChange={(menu) => router.push(`/dashboard/${menu}`)}>
      <SiteManagementNew />
    </AdminLayout>
  )
}
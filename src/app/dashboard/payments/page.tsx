'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import AdminLayout from '@/components/AdminLayout'
import PaymentManagementNew from '@/components/admin/PaymentManagementNew'

export default function PaymentsPage() {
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
    <AdminLayout activeMenu="payments" onMenuChange={(menu) => router.push(`/dashboard/${menu}`)}>
      <PaymentManagementNew />
    </AdminLayout>
  )
}
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import UserDashboardStepper from '@/components/UserDashboardStepper'
import AdminDashboardNew from '@/components/AdminDashboardNew'

export default function DashboardPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading } = useAuth()

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.push('/')
      } else if (user?.role === 'ADMIN') {
        // Redirect admin users to overview page
        router.push('/dashboard/overview')
      }
    }
  }, [isLoading, isAuthenticated, user, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">로딩중...</div>
      </div>
    )
  }

  if (!user) return null

  // Admin users will be redirected by useEffect
  if (user.role === 'ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">리다이렉팅...</div>
      </div>
    )
  }

  return <UserDashboardStepper />
}
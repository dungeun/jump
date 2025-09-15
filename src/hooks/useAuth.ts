'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'

export function useAuth() {
  const [isLoading, setIsLoading] = useState(true)
  const { user, isAuthenticated, hasHydrated, login, logout } = useAuthStore()

  useEffect(() => {
    if (hasHydrated) {
      setIsLoading(false)
    }
  }, [hasHydrated])

  return {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout
  }
}
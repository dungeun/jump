'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/lib/auth-store'
import { useAuth } from '@/hooks/useAuth'
import { Shield, Users, LogIn, UserPlus } from 'lucide-react'

export default function HomePage() {
  const router = useRouter()
  const { isAuthenticated, isLoading } = useAuth()
  const loginAsTestUser = useAuthStore((state) => state.loginAsTestUser)

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push('/dashboard')
    }
  }, [isLoading, isAuthenticated, router])

  const handleTestLogin = (role: 'USER' | 'ADMIN') => {
    loginAsTestUser(role)
    router.push('/dashboard')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-lg">로딩중...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Jump Platform</h1>
            <p className="text-gray-600">자동 점프 서비스 관리 시스템</p>
          </div>

          <div className="space-y-4">
            <Link
              href="/login"
              className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              <LogIn className="w-5 h-5" />
              로그인
            </Link>

            <Link
              href="/signup"
              className="w-full flex items-center justify-center gap-3 bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              <UserPlus className="w-5 h-5" />
              회원가입
            </Link>
          </div>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-gray-500">또는</span>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-gray-700 text-center mb-4">
              테스트 계정으로 빠른 로그인
            </h2>

            <button
              onClick={() => handleTestLogin('USER')}
              className="w-full flex items-center justify-center gap-3 bg-gray-600 hover:bg-gray-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              <Users className="w-5 h-5" />
              일반 사용자로 로그인
            </button>

            <button
              onClick={() => handleTestLogin('ADMIN')}
              className="w-full flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              <Shield className="w-5 h-5" />
              관리자로 로그인
            </button>
          </div>

          <div className="mt-8 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-medium text-gray-700 mb-2">테스트 계정 정보</h3>
            <div className="space-y-1 text-sm text-gray-600">
              <p>사용자: user@test.com / user123!</p>
              <p>관리자: admin@jump-platform.com / admin123!</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useStore } from '@/lib/simple-store'

export default function DebugPage() {
  const router = useRouter()
  const store = useStore()
  const [log, setLog] = useState<string[]>([])
  
  const addLog = (message: string) => {
    setLog(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }
  
  const testLogin = (role: 'user' | 'admin') => {
    addLog(`Attempting login as ${role}`)
    
    try {
      store.loginAsTestUser(role)
      
      const state = useStore.getState()
      addLog(`Login complete. isAuthenticated: ${state.isAuthenticated}`)
      addLog(`User: ${JSON.stringify(state.user)}`)
      
      if (state.isAuthenticated) {
        addLog('Redirecting to dashboard...')
        setTimeout(() => {
          router.push('/dashboard')
        }, 1000)
      } else {
        addLog('ERROR: Not authenticated after login')
      }
    } catch (error) {
      addLog(`ERROR: ${error}`)
    }
  }
  
  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">디버그 페이지</h1>
      
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold mb-2">현재 상태</h2>
          <div className="bg-gray-100 p-4 rounded">
            <pre className="text-sm">{JSON.stringify({
              isAuthenticated: store.isAuthenticated,
              user: store.user,
              selectedSites: store.selectedSites,
              accounts: store.accounts.length,
              schedules: store.schedules.length
            }, null, 2)}</pre>
          </div>
        </div>
        
        <div>
          <h2 className="text-lg font-semibold mb-2">테스트 액션</h2>
          <div className="flex gap-2">
            <button
              onClick={() => testLogin('user')}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              사용자 로그인 테스트
            </button>
            <button
              onClick={() => testLogin('admin')}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              관리자 로그인 테스트
            </button>
            <button
              onClick={() => {
                store.logout()
                addLog('Logged out')
              }}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              로그아웃
            </button>
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              홈으로
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
            >
              대시보드로
            </button>
          </div>
        </div>
        
        <div>
          <h2 className="text-lg font-semibold mb-2">로그</h2>
          <div className="bg-black text-green-400 p-4 rounded h-64 overflow-y-auto">
            {log.length === 0 ? (
              <p className="text-gray-500">로그가 비어있습니다</p>
            ) : (
              log.map((entry, index) => (
                <div key={index} className="font-mono text-sm">{entry}</div>
              ))
            )}
          </div>
          <button
            onClick={() => setLog([])}
            className="mt-2 text-sm text-gray-500 hover:text-gray-700"
          >
            로그 지우기
          </button>
        </div>
      </div>
    </div>
  )
}
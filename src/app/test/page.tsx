'use client'

import { useStore } from '@/lib/store'

export default function TestPage() {
  const store = useStore()
  
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Store 테스트</h1>
      
      <div className="mb-4">
        <button
          onClick={() => store.loginAsTestUser('user')}
          className="bg-blue-500 text-white px-4 py-2 rounded mr-2"
        >
          사용자 로그인
        </button>
        
        <button
          onClick={() => store.loginAsTestUser('admin')}
          className="bg-green-500 text-white px-4 py-2 rounded mr-2"
        >
          관리자 로그인
        </button>
        
        <button
          onClick={() => store.logout()}
          className="bg-red-500 text-white px-4 py-2 rounded"
        >
          로그아웃
        </button>
      </div>
      
      <div className="bg-gray-100 p-4 rounded">
        <h2 className="font-bold mb-2">현재 상태:</h2>
        <pre>{JSON.stringify({
          isAuthenticated: store.isAuthenticated,
          user: store.user
        }, null, 2)}</pre>
      </div>
    </div>
  )
}
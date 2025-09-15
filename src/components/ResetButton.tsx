'use client'

import { RefreshCw } from 'lucide-react'

export default function ResetButton() {
  const handleReset = () => {
    if (confirm('모든 데이터를 초기화하시겠습니까? 다시 로그인해야 합니다.')) {
      localStorage.removeItem('jump-platform-auth')
      window.location.href = '/'
    }
  }

  return (
    <button
      onClick={handleReset}
      className="fixed bottom-4 right-4 bg-red-600 text-white p-3 rounded-full shadow-lg hover:bg-red-700 transition-colors"
      title="데이터 초기화"
    >
      <RefreshCw className="w-5 h-5" />
    </button>
  )
}
'use client'

import { useState, useEffect } from 'react'
import { Plus, Minus, Search, Activity, TrendingUp, AlertCircle } from 'lucide-react'

interface User {
  id: string
  name: string
  email: string
  subscription: {
    plan: string
    active: boolean
  } | null
  totalPurchased: number
  usedJumps: number
  remainingJumps: number
  usageRate: number
}

interface JumpHistory {
  id: string
  userId: string
  amount: number
  plan: string
  status: string
  paymentDate: string | null
  approvedBy: string | null
  metadata: any
  user: {
    name: string
    email: string
  }
}

export default function JumpCountManagement() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedUser, setSelectedUser] = useState<string | null>(null)
  const [jumpAmount, setJumpAmount] = useState('')
  const [reason, setReason] = useState('')
  const [actionType, setActionType] = useState<'add' | 'subtract'>('add')
  const [users, setUsers] = useState<User[]>([])
  const [jumpHistory, setJumpHistory] = useState<JumpHistory[]>([])
  const [loading, setLoading] = useState(true)

  // 데이터 로드
  useEffect(() => {
    fetchJumpData()
  }, [])

  const fetchJumpData = async () => {
    try {
      const response = await fetch('/api/jump-counts')
      const data = await response.json()
      setUsers(data.users || [])
      setJumpHistory(data.history || [])
    } catch (error) {
      console.error('Failed to fetch jump data:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleJumpAction = async () => {
    if (!selectedUser || !jumpAmount || !reason) {
      alert('모든 필드를 입력해주세요.')
      return
    }

    const amount = parseInt(jumpAmount)
    if (isNaN(amount) || amount <= 0) {
      alert('올바른 숫자를 입력해주세요.')
      return
    }

    if (actionType === 'add' && amount % 1000 !== 0) {
      alert('점프 추가는 1000개 단위(10만원)로만 가능합니다.')
      return
    }

    const user = users.find(u => u.id === selectedUser)
    if (user) {
      const action = actionType === 'add' ? '추가' : '차감'
      const newTotal = actionType === 'add'
        ? user.remainingJumps + amount
        : user.remainingJumps - amount

      if (newTotal < 0) {
        alert('점프 갯수가 음수가 될 수 없습니다.')
        return
      }

      if (confirm(`${user.name}님의 점프 갯수를 ${amount}개 ${action}하시겠습니까?\n\n현재: ${user.remainingJumps}개\n변경 후: ${newTotal}개`)) {
        try {
          const response = await fetch('/api/jump-counts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              userId: selectedUser,
              amount,
              type: actionType,
              reason,
              adminId: 'admin' // 실제로는 로그인한 관리자 ID
            })
          })

          if (response.ok) {
            alert(`점프 갯수가 ${action}되었습니다.`)
            setSelectedUser(null)
            setJumpAmount('')
            setReason('')
            fetchJumpData() // 데이터 새로고침
          } else {
            const error = await response.json()
            alert(`오류: ${error.error}`)
          }
        } catch (error) {
          alert('처리 중 오류가 발생했습니다.')
        }
      }
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-lg text-gray-600">로딩중...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">점프 갯수 관리</h2>
          <p className="text-gray-700 font-medium mt-1">사용자별 점프 갯수를 수동으로 관리합니다</p>
        </div>
      </div>

      {/* Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
          <div className="text-sm text-amber-800">
            <p className="font-semibold mb-1">점프 갯수 관리 안내</p>
            <ul className="list-disc list-inside space-y-1">
              <li>점프 추가는 <span className="font-bold">10만원 단위(1,000개)</span>로만 가능합니다</li>
              <li>점프 차감은 자유롭게 가능하나, 사유를 명확히 기재해주세요</li>
              <li>모든 변경 내역은 기록됩니다</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5" />
          <input
            type="text"
            placeholder="사용자 이름 또는 이메일로 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>
      </div>

      {/* User List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                사용자
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                플랜
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                총 구매
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                사용량
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                잔여 점프
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                작업
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td className="px-6 py-4">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{user.name}</div>
                    <div className="text-sm text-gray-700">{user.email}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex text-sm font-bold ${
                    user.subscription?.plan === 'PREMIUM'
                      ? 'text-purple-700'
                      : 'text-blue-700'
                  }`}>
                    {user.subscription?.plan === 'PREMIUM' ? '프리미엄' : '기본'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-semibold text-gray-900">
                    {user.totalPurchased.toLocaleString()}개
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-semibold text-gray-900">
                    {user.usedJumps.toLocaleString()}개
                  </div>
                  {user.totalPurchased > 0 && (
                    <div className="text-xs text-gray-700">
                      {user.usageRate.toFixed(1)}% 사용
                    </div>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-green-600" />
                    <span className="text-lg font-bold text-gray-900">
                      {user.remainingJumps.toLocaleString()}개
                    </span>
                  </div>
                  {user.totalPurchased > 0 && (
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${(user.remainingJumps / user.totalPurchased) * 100}%` }}
                      />
                    </div>
                  )}
                </td>
                <td className="px-6 py-4">
                  <button
                    onClick={() => setSelectedUser(user.id)}
                    className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors font-semibold"
                  >
                    관리
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredUsers.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            검색 결과가 없습니다
          </div>
        )}
      </div>

      {/* Recent History */}
      {jumpHistory.length > 0 && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-900">최근 변경 내역</h3>
          </div>
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-2 text-left text-xs font-bold text-gray-800">사용자</th>
                  <th className="px-6 py-2 text-left text-xs font-bold text-gray-800">금액</th>
                  <th className="px-6 py-2 text-left text-xs font-bold text-gray-800">플랜</th>
                  <th className="px-6 py-2 text-left text-xs font-bold text-gray-800">상태</th>
                  <th className="px-6 py-2 text-left text-xs font-bold text-gray-800">날짜</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {jumpHistory.slice(0, 10).map((history) => (
                  <tr key={history.id}>
                    <td className="px-6 py-2">
                      <div className="text-sm">
                        <div className="font-semibold text-gray-900">{history.user.name}</div>
                        <div className="text-gray-600">{history.user.email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-2 text-sm font-semibold">
                      {history.amount.toLocaleString()}원
                    </td>
                    <td className="px-6 py-2">
                      <span className={`text-xs font-bold ${
                        history.plan === 'PREMIUM' ? 'text-purple-700' : 'text-blue-700'
                      }`}>
                        {history.plan === 'PREMIUM' ? '프리미엄' : '기본'}
                      </span>
                    </td>
                    <td className="px-6 py-2">
                      <span className={`text-xs font-bold ${
                        history.status === 'APPROVED' ? 'text-green-700' : 'text-gray-700'
                      }`}>
                        {history.status === 'APPROVED' ? '승인' : history.status}
                      </span>
                    </td>
                    <td className="px-6 py-2 text-sm text-gray-600">
                      {history.paymentDate ? new Date(history.paymentDate).toLocaleDateString() : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Jump Management Modal */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full">
            {(() => {
              const user = users.find(u => u.id === selectedUser)
              if (!user) return null

              return (
                <>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">점프 갯수 관리</h3>

                  <div className="bg-gray-50 p-4 rounded-lg mb-4">
                    <p className="font-semibold text-gray-900">{user.name}</p>
                    <p className="text-sm text-gray-700">{user.email}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-green-600" />
                      <span className="text-xl font-bold text-gray-900">
                        현재: {user.remainingJumps.toLocaleString()}개
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">
                        작업 유형
                      </label>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setActionType('add')}
                          className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 ${
                            actionType === 'add'
                              ? 'bg-green-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          <Plus className="w-4 h-4" />
                          추가
                        </button>
                        <button
                          onClick={() => setActionType('subtract')}
                          className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 ${
                            actionType === 'subtract'
                              ? 'bg-red-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          <Minus className="w-4 h-4" />
                          차감
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">
                        점프 갯수
                      </label>
                      <input
                        type="number"
                        value={jumpAmount}
                        onChange={(e) => setJumpAmount(e.target.value)}
                        placeholder={actionType === 'add' ? '1000 (10만원 단위)' : '갯수 입력'}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                      />
                      {actionType === 'add' && (
                        <p className="text-xs text-blue-700 mt-1 font-medium">
                          10만원 = 1,000개 / 20만원 = 2,000개
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">
                        사유
                      </label>
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="예: 추가 결제, 서비스 보상, 오류 수정 등"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                        rows={3}
                      />
                    </div>

                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={handleJumpAction}
                        className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${
                          actionType === 'add'
                            ? 'bg-green-600 text-white hover:bg-green-700'
                            : 'bg-red-600 text-white hover:bg-red-700'
                        }`}
                      >
                        {actionType === 'add' ? '추가' : '차감'}
                      </button>
                      <button
                        onClick={() => {
                          setSelectedUser(null)
                          setJumpAmount('')
                          setReason('')
                        }}
                        className="flex-1 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-semibold"
                      >
                        취소
                      </button>
                    </div>
                  </div>
                </>
              )
            })()}
          </div>
        </div>
      )}
    </div>
  )
}
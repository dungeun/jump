'use client'

import { useState } from 'react'
import { Check, X, Search, Filter } from 'lucide-react'
import { getPendingPayments, dummyUsers } from '@/lib/dummy-data'

export default function PaymentManagement() {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved'>('pending')
  
  const allPayments = dummyUsers.map(user => ({
    ...user,
    accountLimit: user.subscription.plan === 'premium' ? 50 : 10,
    siteLimit: 10
  }))

  const filteredPayments = allPayments.filter(payment => {
    const matchesSearch = payment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         payment.email.toLowerCase().includes(searchTerm.toLowerCase())
    
    if (filterStatus === 'all') return matchesSearch
    if (filterStatus === 'pending') return matchesSearch && payment.subscription.paymentStatus === 'pending'
    if (filterStatus === 'approved') return matchesSearch && payment.subscription.paymentStatus === 'approved'
    return false
  })

  const handleApprove = (userId: string) => {
    const user = allPayments.find(p => p.id === userId)
    if (user) {
      alert(`${user.name}님의 ${user.subscription.plan === 'premium' ? '프리미엄' : '기본'} 상품 결제를 승인했습니다.\n\n사용 가능 계정 수: ${user.accountLimit}개\n사용 가능 사이트: ${user.siteLimit}개`)
    }
  }

  const handleReject = (userId: string) => {
    const user = allPayments.find(p => p.id === userId)
    if (user) {
      if (confirm(`${user.name}님의 결제를 거절하시겠습니까?`)) {
        alert('결제가 거절되었습니다.')
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">결제 승인 관리</h2>
          <p className="text-gray-600 mt-1">입금 확인 후 사용자 계정을 활성화합니다</p>
        </div>
        <div className="bg-red-100 text-red-800 px-4 py-2 rounded-lg">
          <span className="font-semibold">대기중: {filteredPayments.filter(p => p.subscription.paymentStatus === 'pending').length}건</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="이름 또는 이메일로 검색..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filterStatus === 'all' 
                  ? 'bg-gray-800 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              전체
            </button>
            <button
              onClick={() => setFilterStatus('pending')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filterStatus === 'pending' 
                  ? 'bg-orange-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              대기중
            </button>
            <button
              onClick={() => setFilterStatus('approved')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filterStatus === 'approved' 
                  ? 'bg-green-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              승인됨
            </button>
          </div>
        </div>
      </div>

      {/* Payment List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                사용자 정보
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                상품
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                금액
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                입금일시
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                상태
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                작업
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredPayments.map((payment) => (
              <tr key={payment.id} className={payment.subscription.paymentStatus === 'pending' ? 'bg-yellow-50' : ''}>
                <td className="px-6 py-4">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{payment.name}</div>
                    <div className="text-sm text-gray-500">{payment.email}</div>
                    <div className="text-sm text-gray-500">{payment.phone}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className={`inline-flex text-sm font-semibold ${
                      payment.subscription.plan === 'premium' 
                        ? 'text-purple-600' 
                        : 'text-blue-600'
                    }`}>
                      {payment.subscription.plan === 'premium' ? '프리미엄' : '기본'}
                    </span>
                    <span className="text-xs text-gray-500">
                      계정 {payment.accountLimit}개, 사이트 {payment.siteLimit}개
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-gray-900">
                    ₩{payment.subscription.price.toLocaleString()}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900">
                    {new Date(payment.subscription.paymentDate || '').toLocaleDateString('ko-KR')}
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(payment.subscription.paymentDate || '').toLocaleTimeString('ko-KR')}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    payment.subscription.paymentStatus === 'approved'
                      ? 'bg-green-100 text-green-800'
                      : payment.subscription.paymentStatus === 'pending'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {payment.subscription.paymentStatus === 'approved' ? '승인됨' : 
                     payment.subscription.paymentStatus === 'pending' ? '대기중' : '거절됨'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  {payment.subscription.paymentStatus === 'pending' ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(payment.id)}
                        className="flex items-center gap-1 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                      >
                        <Check className="w-4 h-4" />
                        승인
                      </button>
                      <button
                        onClick={() => handleReject(payment.id)}
                        className="flex items-center gap-1 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                      >
                        <X className="w-4 h-4" />
                        거절
                      </button>
                    </div>
                  ) : (
                    <span className="text-gray-500">
                      {payment.subscription.paymentStatus === 'approved' ? '처리 완료' : '거절됨'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
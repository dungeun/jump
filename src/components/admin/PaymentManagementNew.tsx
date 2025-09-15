'use client'

import { useState } from 'react'
import { Check, X, Search, Filter, AlertCircle, Plus } from 'lucide-react'
import { getPendingPayments, dummyUsers } from '@/lib/dummy-data'

export default function PaymentManagementNew() {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved'>('pending')
  const [showConfirmModal, setShowConfirmModal] = useState<{ type: 'approve' | 'reject', userId: string } | null>(null)
  
  const allPayments = dummyUsers.map(user => ({
    ...user,
    accountLimit: user.subscription.plan === 'premium' ? 50 : 10,
    siteLimit: 10,
    remainingJumps: user.subscription.plan === 'premium' ? 2000 : 1000 // 기본 점프 갯수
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
    setShowConfirmModal({ type: 'approve', userId })
  }

  const handleReject = (userId: string) => {
    setShowConfirmModal({ type: 'reject', userId })
  }

  const confirmAction = () => {
    if (!showConfirmModal) return
    
    const user = allPayments.find(p => p.id === showConfirmModal.userId)
    if (user) {
      if (showConfirmModal.type === 'approve') {
        alert(`${user.name}님의 ${user.subscription.plan === 'premium' ? '프리미엄' : '기본'} 상품 결제를 승인했습니다.\n\n사용 가능 계정 수: ${user.accountLimit}개\n사용 가능 사이트: ${user.siteLimit}개\n점프 갯수: ${user.remainingJumps}개`)
      } else {
        alert('결제가 거절되었습니다.')
      }
    }
    setShowConfirmModal(null)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">결제 승인 관리</h2>
          <p className="text-gray-700 font-medium mt-1">입금 확인 후 사용자 계정을 활성화합니다</p>
        </div>
        <div className="bg-red-100 text-red-800 px-4 py-2 rounded-lg">
          <span className="font-semibold">대기중: {filteredPayments.filter(p => p.subscription.paymentStatus === 'pending').length}건</span>
        </div>
      </div>

      {/* Important Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">결제 승인 안내</p>
            <ul className="list-disc list-inside space-y-1">
              <li>기본 플랜 (10만원): 계정 10개, 점프 1,000개 제공</li>
              <li>프리미엄 플랜 (20만원): 계정 50개, 점프 2,000개 제공</li>
              <li className="font-semibold">추가 결제는 10만원 단위로만 가능합니다</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5" />
            <input
              type="text"
              placeholder="이름 또는 이메일로 검색..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filterStatus === 'all' 
                  ? 'bg-gray-800 text-white' 
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }`}
            >
              전체
            </button>
            <button
              onClick={() => setFilterStatus('pending')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filterStatus === 'pending' 
                  ? 'bg-orange-500 text-white' 
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }`}
            >
              대기중
            </button>
            <button
              onClick={() => setFilterStatus('approved')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filterStatus === 'approved' 
                  ? 'bg-green-500 text-white' 
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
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
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                사용자 정보
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                상품
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                금액
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                점프 갯수
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                입금일시
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                상태
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                작업
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredPayments.map((payment) => (
              <tr key={payment.id} className={payment.subscription.paymentStatus === 'pending' ? 'bg-yellow-50' : ''}>
                <td className="px-6 py-4">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{payment.name}</div>
                    <div className="text-sm text-gray-700 font-medium">{payment.email}</div>
                    <div className="text-sm text-gray-700">{payment.phone}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className={`inline-flex text-sm font-bold ${
                      payment.subscription.plan === 'premium' 
                        ? 'text-purple-700' 
                        : 'text-blue-700'
                    }`}>
                      {payment.subscription.plan === 'premium' ? '프리미엄' : '기본'}
                    </span>
                    <span className="text-xs text-gray-700 font-medium">
                      계정 {payment.accountLimit}개, 사이트 {payment.siteLimit}개
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-bold text-gray-900">
                    ₩{payment.subscription.price.toLocaleString()}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-bold text-gray-900">
                    {payment.remainingJumps.toLocaleString()}개
                  </div>
                  <div className="text-xs text-gray-700">
                    {payment.subscription.plan === 'premium' ? '프리미엄' : '기본'} 기본 제공
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-800 font-medium">
                    {new Date(payment.subscription.paymentDate || '').toLocaleDateString('ko-KR')}
                  </div>
                  <div className="text-xs text-gray-700">
                    {new Date(payment.subscription.paymentDate || '').toLocaleTimeString('ko-KR')}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 inline-flex text-xs leading-5 font-bold rounded-full ${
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
                        className="flex items-center gap-1 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors font-semibold"
                      >
                        <Check className="w-4 h-4" />
                        승인
                      </button>
                      <button
                        onClick={() => handleReject(payment.id)}
                        className="flex items-center gap-1 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors font-semibold"
                      >
                        <X className="w-4 h-4" />
                        거절
                      </button>
                    </div>
                  ) : (
                    <span className="text-gray-700 font-medium">
                      {payment.subscription.paymentStatus === 'approved' ? '처리 완료' : '거절됨'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              {showConfirmModal.type === 'approve' ? '결제 승인 확인' : '결제 거절 확인'}
            </h3>
            {(() => {
              const user = allPayments.find(p => p.id === showConfirmModal.userId)
              if (!user) return null
              
              return (
                <div className="space-y-3">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="font-semibold text-gray-900">{user.name}</p>
                    <p className="text-sm text-gray-700">{user.email}</p>
                    <div className="mt-2 space-y-1">
                      <p className="text-sm">
                        <span className="font-medium">플랜:</span> {user.subscription.plan === 'premium' ? '프리미엄 (20만원)' : '기본 (10만원)'}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">제공 내역:</span> 계정 {user.accountLimit}개, 점프 {user.remainingJumps}개
                      </p>
                    </div>
                  </div>
                  
                  {showConfirmModal.type === 'approve' && (
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-sm text-blue-800 font-medium">
                        승인하시면 사용자가 즉시 서비스를 이용할 수 있습니다.
                      </p>
                    </div>
                  )}
                  
                  <p className="text-gray-800 font-medium">
                    정말 {showConfirmModal.type === 'approve' ? '승인' : '거절'}하시겠습니까?
                  </p>
                  
                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={confirmAction}
                      className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${
                        showConfirmModal.type === 'approve'
                          ? 'bg-green-600 text-white hover:bg-green-700'
                          : 'bg-red-600 text-white hover:bg-red-700'
                      }`}
                    >
                      {showConfirmModal.type === 'approve' ? '승인' : '거절'}
                    </button>
                    <button
                      onClick={() => setShowConfirmModal(null)}
                      className="flex-1 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-semibold"
                    >
                      취소
                    </button>
                  </div>
                </div>
              )
            })()}
          </div>
        </div>
      )}
    </div>
  )
}
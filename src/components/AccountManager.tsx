'use client'

import { useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { Plus, Edit2, Trash2, Eye, EyeOff, Check, X } from 'lucide-react'

interface AccountForm {
  siteId: string
  username: string
  password: string
}

export default function AccountManager() {
  const sites = useAuthStore((state) => state.sites)
  const selectedSites = useAuthStore((state) => state.selectedSites)
  const accounts = useAuthStore((state) => state.accounts)
  const addAccount = useAuthStore((state) => state.addAccount)
  const updateAccount = useAuthStore((state) => state.updateAccount)
  const deleteAccount = useAuthStore((state) => state.deleteAccount)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({})
  const [formData, setFormData] = useState<AccountForm>({
    siteId: '',
    username: '',
    password: ''
  })

  const availableSites = sites.filter(site => selectedSites.includes(site.id))
  
  // 사이트별 계정 개수 계산
  const accountCountBySite = accounts.reduce((acc, account) => {
    acc[account.siteId] = (acc[account.siteId] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.siteId || !formData.username || !formData.password) {
      alert('모든 필드를 입력해주세요')
      return
    }

    // 사이트당 최대 10개 계정 제한
    if (accountCountBySite[formData.siteId] >= 10) {
      alert('해당 사이트는 이미 최대 계정 수(10개)에 도달했습니다')
      return
    }

    if (editingId) {
      updateAccount(editingId, formData)
      setEditingId(null)
    } else {
      addAccount({ ...formData, isActive: true })
    }

    setFormData({ siteId: '', username: '', password: '' })
    setShowAddForm(false)
  }

  const handleEdit = (account: any) => {
    setFormData({
      siteId: account.siteId,
      username: account.username,
      password: account.password
    })
    setEditingId(account.id)
    setShowAddForm(true)
  }

  const togglePassword = (accountId: string) => {
    setShowPasswords(prev => ({ ...prev, [accountId]: !prev[accountId] }))
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">계정 관리</h2>
          <p className="text-sm text-gray-600 mt-1">
            선택한 사이트별로 계정을 등록하세요 (사이트당 최대 10개)
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          계정 추가
        </button>
      </div>

      {/* 계정 추가/수정 폼 */}
      {showAddForm && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                사이트 선택
              </label>
              <select
                value={formData.siteId}
                onChange={(e) => setFormData({ ...formData, siteId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">사이트를 선택하세요</option>
                {availableSites.map(site => (
                  <option key={site.id} value={site.id}>
                    {site.name} ({accountCountBySite[site.id] || 0}/10)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                사용자명
              </label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="계정 사용자명"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                비밀번호
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="계정 비밀번호"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Check className="w-4 h-4" />
                {editingId ? '수정' : '추가'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false)
                  setEditingId(null)
                  setFormData({ siteId: '', username: '', password: '' })
                }}
                className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                <X className="w-4 h-4" />
                취소
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 사이트별 계정 목록 */}
      <div className="space-y-6">
        {availableSites.map(site => {
          const siteAccounts = accounts.filter(acc => acc.siteId === site.id)
          
          return (
            <div key={site.id} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900">{site.name}</h3>
                <span className="text-sm text-gray-500">
                  {siteAccounts.length}/10 계정
                </span>
              </div>

              {siteAccounts.length > 0 ? (
                <div className="space-y-2">
                  {siteAccounts.map(account => (
                    <div
                      key={account.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-medium text-gray-900">{account.username}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-sm text-gray-500">비밀번호:</span>
                            <span className="text-sm font-mono text-gray-600">
                              {showPasswords[account.id] ? account.password : '••••••••'}
                            </span>
                            <button
                              onClick={() => togglePassword(account.id)}
                              className="text-gray-400 hover:text-gray-600"
                            >
                              {showPasswords[account.id] ? 
                                <EyeOff className="w-3 h-3" /> : 
                                <Eye className="w-3 h-3" />
                              }
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(account)}
                          className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('정말 삭제하시겠습니까?')) {
                              deleteAccount(account.id)
                            }
                          }}
                          className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">
                  등록된 계정이 없습니다
                </p>
              )}
            </div>
          )
        })}

        {availableSites.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">먼저 사이트를 선택해주세요</p>
          </div>
        )}
      </div>
    </div>
  )
}
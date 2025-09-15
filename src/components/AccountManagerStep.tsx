'use client'

import { useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { Key, Plus, Trash2, Eye, EyeOff } from 'lucide-react'

export default function AccountManagerStep() {
  const sites = useAuthStore((state) => state.sites)
  const selectedSites = useAuthStore((state) => state.selectedSites)
  const accounts = useAuthStore((state) => state.accounts)
  const addAccount = useAuthStore((state) => state.addAccount)
  const deleteAccount = useAuthStore((state) => state.deleteAccount)
  
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({})
  const [newAccounts, setNewAccounts] = useState<Record<string, { username: string; password: string }[]>>({})

  // 선택된 사이트들
  const selectedSiteDetails = sites.filter(site => selectedSites.includes(site.id))

  const handleAddAccount = (siteId: string) => {
    const siteAccounts = newAccounts[siteId] || []
    if (siteAccounts.length >= 10) {
      alert('사이트당 최대 10개의 계정만 등록할 수 있습니다.')
      return
    }

    setNewAccounts({
      ...newAccounts,
      [siteId]: [...siteAccounts, { username: '', password: '' }]
    })
  }

  const handleUpdateAccount = (siteId: string, index: number, field: 'username' | 'password', value: string) => {
    const siteAccounts = newAccounts[siteId] || []
    const updatedAccounts = [...siteAccounts]
    updatedAccounts[index] = { ...updatedAccounts[index], [field]: value }
    
    setNewAccounts({
      ...newAccounts,
      [siteId]: updatedAccounts
    })
  }

  const handleRemoveAccount = (siteId: string, index: number) => {
    const siteAccounts = newAccounts[siteId] || []
    setNewAccounts({
      ...newAccounts,
      [siteId]: siteAccounts.filter((_, i) => i !== index)
    })
  }

  const handleSaveAccount = (siteId: string, index: number) => {
    const account = newAccounts[siteId]?.[index]
    if (!account?.username || !account?.password) {
      alert('계정 정보를 모두 입력해주세요.')
      return
    }

    addAccount({
      siteId,
      username: account.username,
      password: account.password,
      isActive: true
    })

    // 저장 후 해당 계정 입력 필드 제거
    handleRemoveAccount(siteId, index)
  }

  const togglePasswordVisibility = (accountId: string) => {
    setShowPasswords({
      ...showPasswords,
      [accountId]: !showPasswords[accountId]
    })
  }

  // 사이트별로 등록된 계정 수 계산
  const getAccountCountForSite = (siteId: string) => {
    return accounts.filter(acc => acc.siteId === siteId).length
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">계정 등록</h2>
        <p className="text-gray-700">선택한 사이트에 사용할 계정을 등록하세요. 각 사이트당 최대 10개까지 등록 가능합니다.</p>
      </div>

      <div className="space-y-6">
        {selectedSiteDetails.map((site) => {
          const siteAccounts = accounts.filter(acc => acc.siteId === site.id)
          const newSiteAccounts = newAccounts[site.id] || []
          const totalAccounts = siteAccounts.length + newSiteAccounts.length

          return (
            <div key={site.id} className="bg-white border rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">{site.name}</h3>
                  <p className="text-sm text-gray-600">{site.url}</p>
                </div>
                <div className="text-sm text-gray-800 font-medium">
                  등록된 계정: {siteAccounts.length}/10
                </div>
              </div>

              {/* 등록된 계정 목록 */}
              {siteAccounts.length > 0 && (
                <div className="mb-4 space-y-2">
                  {siteAccounts.map((account) => (
                    <div key={account.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Key className="w-4 h-4 text-gray-700" />
                        <span className="font-medium">{account.username}</span>
                        <div className="flex items-center gap-2">
                          <input
                            type={showPasswords[account.id] ? 'text' : 'password'}
                            value={account.password}
                            readOnly
                            className="text-sm bg-transparent border-none outline-none"
                          />
                          <button
                            onClick={() => togglePasswordVisibility(account.id)}
                            className="text-gray-600 hover:text-gray-800"
                          >
                            {showPasswords[account.id] ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteAccount(account.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* 새 계정 입력 필드 */}
              {newSiteAccounts.map((account, index) => (
                <div key={index} className="flex items-center gap-3 mb-3">
                  <input
                    type="text"
                    placeholder="사용자명"
                    value={account.username}
                    onChange={(e) => handleUpdateAccount(site.id, index, 'username', e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="password"
                    placeholder="비밀번호"
                    value={account.password}
                    onChange={(e) => handleUpdateAccount(site.id, index, 'password', e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => handleSaveAccount(site.id, index)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    저장
                  </button>
                  <button
                    onClick={() => handleRemoveAccount(site.id, index)}
                    className="p-2 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {/* 계정 추가 버튼 */}
              {totalAccounts < 10 && (
                <button
                  onClick={() => handleAddAccount(site.id)}
                  className="mt-3 flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  계정 추가
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* 요약 */}
      <div className="bg-blue-50 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-2">등록 현황</h4>
        <div className="space-y-1 text-sm text-blue-800 font-medium">
          {selectedSiteDetails.map((site) => {
            const count = getAccountCountForSite(site.id)
            return (
              <div key={site.id} className="flex justify-between">
                <span>{site.name}</span>
                <span className="font-medium">{count}개 계정</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
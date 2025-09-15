'use client'

import { useState } from 'react'
import { User, Key, Globe, Clock, Search, Filter } from 'lucide-react'
import { siteAccountsData } from '@/lib/site-accounts-data'
import { useAuthStore } from '@/lib/auth-store'

export default function UserAccountsManagement() {
  const sites = useAuthStore((state) => state.sites)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSite, setSelectedSite] = useState<string>('all')

  // 사이트별 계정 통계
  const accountStats = siteAccountsData.map(site => {
    const siteInfo = sites.find(s => s.id === site.siteId)
    return {
      ...site,
      siteInfo,
      totalAccounts: site.accounts.length
    }
  })

  // 필터링
  const filteredData = accountStats.filter(item => {
    const matchesSearch = 
      item.accounts.some(acc => 
        acc.username.toLowerCase().includes(searchTerm.toLowerCase())
      ) || item.siteName.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesSite = selectedSite === 'all' || item.siteId === selectedSite
    
    return matchesSearch && matchesSite
  })

  // 전체 통계
  const totalStats = {
    totalSites: siteAccountsData.length,
    totalAccounts: siteAccountsData.reduce((sum, site) => sum + site.accounts.length, 0),
    uniqueUsers: new Set(siteAccountsData.flatMap(site => site.accounts.map(acc => acc.username))).size
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">사용 계정 관리</h2>
          <p className="text-gray-600 mt-1">사용자들이 등록한 계정을 사이트별로 관리합니다</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">전체 사이트</p>
              <p className="text-2xl font-semibold">{totalStats.totalSites}개</p>
            </div>
            <Globe className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">총 계정 수</p>
              <p className="text-2xl font-semibold">{totalStats.totalAccounts}개</p>
            </div>
            <Key className="w-8 h-8 text-green-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">고유 사용자</p>
              <p className="text-2xl font-semibold">{totalStats.uniqueUsers}명</p>
            </div>
            <User className="w-8 h-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="사용자명 또는 사이트명으로 검색..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={selectedSite}
            onChange={(e) => setSelectedSite(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">모든 사이트</option>
            {sites.map(site => (
              <option key={site.id} value={site.id}>{site.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Site Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredData.map((site) => (
          <div key={site.siteId} className="bg-white rounded-lg shadow overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{site.siteName}</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    로그인: <a href={site.loginUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      {site.loginUrl}
                    </a>
                  </p>
                  {site.jumpUrl !== site.loginUrl && (
                    <p className="text-sm text-gray-600">
                      점프: <a href={site.jumpUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        {site.jumpUrl}
                      </a>
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-gray-900">{site.totalAccounts}</p>
                  <p className="text-sm text-gray-600">계정</p>
                </div>
              </div>
            </div>
            
            <div className="p-6">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm text-gray-600 border-b">
                    <th className="pb-2">사용자명</th>
                    <th className="pb-2">비밀번호</th>
                    <th className="pb-2">상태</th>
                  </tr>
                </thead>
                <tbody>
                  {site.accounts.map((account, index) => (
                    <tr key={index} className="border-b last:border-0">
                      <td className="py-3">
                        <span className="font-medium">{account.username}</span>
                      </td>
                      <td className="py-3">
                        <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                          {account.password}
                        </code>
                      </td>
                      <td className="py-3">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          활성
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* User Summary */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">사용자별 계정 현황</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(
            siteAccountsData.reduce((acc, site) => {
              site.accounts.forEach(account => {
                if (!acc[account.username]) {
                  acc[account.username] = []
                }
                acc[account.username].push(site.siteName)
              })
              return acc
            }, {} as Record<string, string[]>)
          ).map(([username, sites]) => (
            <div key={username} className="bg-white p-4 rounded-lg border">
              <p className="font-medium text-gray-900">{username}</p>
              <p className="text-sm text-gray-600 mt-1">
                {sites.length}개 사이트: {sites.join(', ')}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
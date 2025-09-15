'use client'

import { useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { Check, Globe, Link, Key, Grid3X3, List } from 'lucide-react'

// 사이트별 계정 정보
const siteAccounts: Record<string, { username: string; password: string }> = {
  '1': { username: 'rororo0407', password: 'plm00980098' }, // 오피가이드
  '2': { username: 'leejw070839', password: 'ssuny02856~' }, // 오피스타
  '3': { username: 'brian89ma1', password: 'ggtt0810' }, // 밤의제국
  '4': { username: 'ssqqaa12', password: '225qjswl' }, // 인천달리기
  '5': { username: 'rororo0407', password: 'plm00980098' }, // 오피아트
  '6': { username: 'ssqqaa12', password: '225qjswl' }, // 마사지몬
  '7': { username: 'ssqqaa12', password: '225qjswl' }, // 즐거운마사지
  '8': { username: 'jps0609', password: 'zhffk3727' }, // 헬로밤
  '9': { username: 'Jk3310', password: 'qwer4321' }, // 오피뷰
  '10': { username: 'ssqqaa12', password: '225qjswl' }, // VIP인포
  '11': { username: 'zzuaz', password: 'ez77425!' }, // 오피러브
  '12': { username: 'jps0609', password: 'zhffk3727' }, // 오피나라
  '13': { username: 'ssqqaa12', password: '225qjswl' }, // 여우알바
  '14': { username: 'pushman7', password: 'kmcclue70119' }, // 퀸알바
  '15': { username: 'zlzlaoa1', password: 'dmsal@2373' }, // 대한민국달리기
}

export default function SiteSelectorNew() {
  const sites = useAuthStore((state) => state.sites)
  const selectedSites = useAuthStore((state) => state.selectedSites)
  const toggleSiteSelection = useAuthStore((state) => state.toggleSiteSelection)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">사이트 선택</h2>
          <p className="text-sm text-gray-700 mt-1">
            점프할 사이트를 선택하세요 (최대 10개)
          </p>
        </div>
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded transition-colors ${
              viewMode === 'grid' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
            }`}
            title="카드형 보기"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded transition-colors ${
              viewMode === 'list' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
            }`}
            title="목록형 보기"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sites.map((site) => {
            const isSelected = selectedSites.includes(site.id)
            const isDisabled = !isSelected && selectedSites.length >= 10
            const account = siteAccounts[site.id]

            return (
              <div
                key={site.id}
                onClick={() => !isDisabled && toggleSiteSelection(site.id)}
                className={`
                  relative p-4 rounded-lg border-2 cursor-pointer transition-all
                  ${isSelected
                    ? 'border-blue-500 bg-blue-50'
                    : isDisabled
                    ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                  }
                `}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${isSelected ? 'bg-blue-100' : 'bg-gray-100'}`}>
                      <Globe className={`w-5 h-5 ${isSelected ? 'text-blue-600' : 'text-gray-600'}`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{site.name}</h3>
                      <p className="text-sm text-gray-600 mt-1">{site.url}</p>
                      {account && (
                        <div className="mt-2 text-xs text-gray-700">
                          <div className="flex items-center gap-1">
                            <Key className="w-3 h-3" />
                            <code className="bg-gray-100 px-1 py-0.5 rounded font-medium">{account.username}</code>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <div className="absolute top-4 right-4 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  선택
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  사이트명
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  계정
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  URL
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sites.map((site) => {
                const isSelected = selectedSites.includes(site.id)
                const isDisabled = !isSelected && selectedSites.length >= 10
                const account = siteAccounts[site.id]

                return (
                  <tr 
                    key={site.id} 
                    onClick={() => !isDisabled && toggleSiteSelection(site.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50' : 
                      isDisabled ? 'opacity-50 cursor-not-allowed' : 
                      'hover:bg-gray-50'
                    }`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                          isSelected 
                            ? 'bg-blue-500 border-blue-500' 
                            : 'border-gray-300'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Globe className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-gray-700'}`} />
                        <span className="text-sm font-medium text-gray-900">{site.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {account && (
                        <div>
                          <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{account.username}</code>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <a 
                        href={site.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                      >
                        {site.url}
                        <Link className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-gray-800 font-medium">
          선택된 사이트: {selectedSites.length}/10
        </p>
        {selectedSites.length === 10 && (
          <p className="text-sm text-orange-600">
            최대 선택 개수에 도달했습니다
          </p>
        )}
      </div>
    </div>
  )
}
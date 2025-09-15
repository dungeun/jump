'use client'

import { useState } from 'react'
import { Globe, CheckCircle, XCircle, RefreshCw, Edit2, Trash2, Plus, Loader2 } from 'lucide-react'
import { useAuthStore } from '@/lib/auth-store'

interface SiteTest {
  siteId: string
  testing: boolean
  lastTested: string | null
  status: 'success' | 'failed' | 'untested'
  responseTime?: number
}

export default function SiteManagement() {
  const sites = useAuthStore((state) => state.sites)
  const [siteTests, setSiteTests] = useState<Record<string, SiteTest>>({})
  const [editingSite, setEditingSite] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newSite, setNewSite] = useState({ name: '', url: '' })

  const testSite = async (siteId: string) => {
    setSiteTests(prev => ({
      ...prev,
      [siteId]: { ...prev[siteId], siteId, testing: true }
    }))

    // 실제로는 API 호출
    setTimeout(() => {
      const isSuccess = Math.random() > 0.2 // 80% 성공률
      const responseTime = Math.floor(Math.random() * 2000) + 500 // 500-2500ms

      setSiteTests(prev => ({
        ...prev,
        [siteId]: {
          siteId,
          testing: false,
          lastTested: new Date().toISOString(),
          status: isSuccess ? 'success' : 'failed',
          responseTime: isSuccess ? responseTime : undefined
        }
      }))
    }, 2000)
  }

  const testAllSites = () => {
    sites.forEach(site => {
      testSite(site.id)
    })
  }

  const handleEdit = (siteId: string) => {
    setEditingSite(siteId)
  }

  const handleDelete = (siteId: string) => {
    if (confirm('정말 이 사이트를 삭제하시겠습니까?')) {
      alert('사이트가 삭제되었습니다.')
    }
  }

  const handleAddSite = () => {
    if (newSite.name && newSite.url) {
      alert(`새 사이트 "${newSite.name}"가 추가되었습니다.`)
      setNewSite({ name: '', url: '' })
      setShowAddForm(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">사이트 관리</h2>
          <p className="text-gray-600 mt-1">점프 대상 사이트를 관리하고 연결 상태를 확인합니다</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={testAllSites}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            전체 테스트
          </button>
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            사이트 추가
          </button>
        </div>
      </div>

      {/* Add Site Form */}
      {showAddForm && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">새 사이트 추가</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                사이트 이름
              </label>
              <input
                type="text"
                value={newSite.name}
                onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="예: 사이트 P"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                URL
              </label>
              <input
                type="url"
                value={newSite.url}
                onChange={(e) => setNewSite({ ...newSite, url: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://example.com"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleAddSite}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              추가
            </button>
            <button
              onClick={() => {
                setShowAddForm(false)
                setNewSite({ name: '', url: '' })
              }}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* Sites Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sites.map((site) => {
          const test = siteTests[site.id]
          const isActive = site.isActive

          return (
            <div
              key={site.id}
              className={`bg-white rounded-lg shadow-sm border-2 p-6 ${
                !isActive ? 'border-gray-200 opacity-60' : 
                test?.status === 'success' ? 'border-green-200' :
                test?.status === 'failed' ? 'border-red-200' :
                'border-gray-200'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${
                    test?.status === 'success' ? 'bg-green-100' :
                    test?.status === 'failed' ? 'bg-red-100' :
                    'bg-gray-100'
                  }`}>
                    <Globe className={`w-5 h-5 ${
                      test?.status === 'success' ? 'text-green-600' :
                      test?.status === 'failed' ? 'text-red-600' :
                      'text-gray-600'
                    }`} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{site.name}</h3>
                    <p className="text-sm text-gray-500">{site.url}</p>
                    {site.jumpUrl && site.jumpUrl !== site.url && (
                      <p className="text-xs text-blue-600 mt-1">점프: {site.jumpUrl}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => handleEdit(site.id)}
                    className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(site.id)}
                    className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {/* Status */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">상태</span>
                  <div className="flex items-center gap-2">
                    {test?.testing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        <span className="text-sm text-blue-600">테스트 중...</span>
                      </>
                    ) : test?.status === 'success' ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-green-600">정상</span>
                      </>
                    ) : test?.status === 'failed' ? (
                      <>
                        <XCircle className="w-4 h-4 text-red-600" />
                        <span className="text-sm text-red-600">연결 실패</span>
                      </>
                    ) : (
                      <span className="text-sm text-gray-500">미확인</span>
                    )}
                  </div>
                </div>

                {/* Response Time */}
                {test?.responseTime && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">응답 시간</span>
                    <span className="text-sm font-medium">{test.responseTime}ms</span>
                  </div>
                )}

                {/* Last Tested */}
                {test?.lastTested && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">마지막 테스트</span>
                    <span className="text-sm text-gray-500">
                      {new Date(test.lastTested).toLocaleTimeString('ko-KR')}
                    </span>
                  </div>
                )}

                {/* Active Status */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">활성화</span>
                  <span className={`text-sm font-medium ${isActive ? 'text-green-600' : 'text-gray-400'}`}>
                    {isActive ? '활성' : '비활성'}
                  </span>
                </div>

                {/* Test Button */}
                <button
                  onClick={() => testSite(site.id)}
                  disabled={test?.testing}
                  className="w-full mt-3 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${test?.testing ? 'animate-spin' : ''}`} />
                  {test?.testing ? '테스트 중...' : '연결 테스트'}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Summary */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">사이트 요약</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-600">전체 사이트</p>
            <p className="text-2xl font-semibold">{sites.length}개</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">활성 사이트</p>
            <p className="text-2xl font-semibold text-green-600">
              {sites.filter(s => s.isActive).length}개
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">정상 연결</p>
            <p className="text-2xl font-semibold text-green-600">
              {Object.values(siteTests).filter(t => t.status === 'success').length}개
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">연결 실패</p>
            <p className="text-2xl font-semibold text-red-600">
              {Object.values(siteTests).filter(t => t.status === 'failed').length}개
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
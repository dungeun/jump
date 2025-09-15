'use client'

import { useState } from 'react'
import { Globe, CheckCircle, XCircle, RefreshCw, Edit2, Trash2, Plus, Loader2, Grid3X3, List, Link, Key, Users } from 'lucide-react'
import { useAuthStore } from '@/lib/auth-store'

interface SiteTest {
  siteId: string
  testing: boolean
  lastTested: string | null
  status: 'success' | 'failed' | 'untested'
  responseTime?: number
}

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

export default function SiteManagementNew() {
  const sites = useAuthStore((state) => state.sites)
  const [siteTests, setSiteTests] = useState<Record<string, SiteTest>>({})
  const [editingSite, setEditingSite] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newSite, setNewSite] = useState({
    name: '',
    url: '',
    supportsMultiAccount: false,
    multiAccountUrl: ''
  })
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const testSite = async (siteId: string) => {
    setSiteTests(prev => ({
      ...prev,
      [siteId]: { ...prev[siteId], siteId, testing: true }
    }))

    try {
      // 사이트 계정 정보 가져오기
      const accountInfo = siteAccounts[siteId]
      if (!accountInfo) {
        throw new Error('사이트 계정 정보를 찾을 수 없습니다')
      }

      // 먼저 계정 ID를 찾기 위해 accounts API 호출
      const accountsResponse = await fetch(`/api/accounts?siteId=${siteId}`)
      if (!accountsResponse.ok) {
        throw new Error('계정 정보를 가져올 수 없습니다')
      }

      const accountsData = await accountsResponse.json()
      const account = accountsData.accounts?.find((acc: any) =>
        acc.username === accountInfo.username
      )

      if (!account) {
        throw new Error('일치하는 계정을 찾을 수 없습니다')
      }

      // 로그인 테스트 API 호출
      const response = await fetch('/api/accounts/test-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          accountId: account.id,
          testType: 'MANUAL'
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '테스트 실행 실패')
      }

      const result = await response.json()
      const testId = result.testId

      // 테스트 결과 폴링 (최대 30초)
      let attempts = 0
      const maxAttempts = 30

      const checkResult = setInterval(async () => {
        attempts++

        try {
          const statusResponse = await fetch(`/api/accounts/test-login?testId=${testId}`)
          const statusData = await statusResponse.json()

          if (statusData.tests && statusData.tests.length > 0) {
            const test = statusData.tests[0]

            if (test.status === 'SUCCESS') {
              clearInterval(checkResult)
              setSiteTests(prev => ({
                ...prev,
                [siteId]: {
                  siteId,
                  testing: false,
                  lastTested: new Date().toISOString(),
                  status: 'success',
                  responseTime: test.responseTime || 0
                }
              }))
            } else if (test.status === 'FAILED' || test.status === 'ERROR') {
              clearInterval(checkResult)
              setSiteTests(prev => ({
                ...prev,
                [siteId]: {
                  siteId,
                  testing: false,
                  lastTested: new Date().toISOString(),
                  status: 'failed',
                  responseTime: undefined
                }
              }))
            }
          }

          if (attempts >= maxAttempts) {
            clearInterval(checkResult)
            setSiteTests(prev => ({
              ...prev,
              [siteId]: {
                siteId,
                testing: false,
                lastTested: new Date().toISOString(),
                status: 'failed',
                responseTime: undefined
              }
            }))
          }
        } catch (error) {
          console.error('테스트 상태 확인 오류:', error)
        }
      }, 1000)

    } catch (error: any) {
      console.error('사이트 테스트 오류:', error)
      setSiteTests(prev => ({
        ...prev,
        [siteId]: {
          siteId,
          testing: false,
          lastTested: new Date().toISOString(),
          status: 'failed',
          responseTime: undefined
        }
      }))
    }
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

  const handleAddSite = async () => {
    if (!newSite.name || !newSite.url) {
      alert('사이트 이름과 URL을 입력해주세요.')
      return
    }

    try {
      const response = await fetch('/api/sites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newSite.name,
          url: newSite.url,
          supportsMultiAccount: newSite.supportsMultiAccount,
          multiAccountUrl: newSite.multiAccountUrl || null,
          category: '기타'
        })
      })

      if (response.ok) {
        const result = await response.json()
        alert(`새 사이트 "${newSite.name}"가 추가되었습니다.`)
        setNewSite({
          name: '',
          url: '',
          supportsMultiAccount: false,
          multiAccountUrl: ''
        })
        setShowAddForm(false)

        // 사이트 목록 새로고침 (실제로는 상태 업데이트가 필요)
        window.location.reload()
      } else {
        const error = await response.json()
        alert(`사이트 추가 실패: ${error.error}`)
      }
    } catch (error) {
      console.error('사이트 추가 오류:', error)
      alert('사이트 추가 중 오류가 발생했습니다.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">사이트 관리</h2>
          <p className="text-gray-700 mt-1">점프 대상 사이트를 관리하고 연결 상태를 확인합니다</p>
        </div>
        <div className="flex gap-3">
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                placeholder="https://example.com"
              />
            </div>
          </div>

          {/* 멀티계정 지원 옵션 */}
          <div className="mt-4 space-y-3">
            <div className="flex items-center">
              <input
                id="supportsMultiAccount"
                type="checkbox"
                checked={newSite.supportsMultiAccount}
                onChange={(e) => setNewSite({ ...newSite, supportsMultiAccount: e.target.checked })}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="supportsMultiAccount" className="ml-2 text-sm font-medium text-gray-700">
                멀티계정 관리 지원
                <span className="ml-1 text-xs text-gray-500">(로그인 후 멀티 아이디 관리 페이지가 있는 사이트)</span>
              </label>
            </div>

            {newSite.supportsMultiAccount && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  멀티계정 관리 URL
                  <span className="text-xs text-gray-500 ml-1">(선택사항)</span>
                </label>
                <input
                  type="url"
                  value={newSite.multiAccountUrl}
                  onChange={(e) => setNewSite({ ...newSite, multiAccountUrl: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                  placeholder="https://example.com/account/manage"
                />
              </div>
            )}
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

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sites.map((site) => {
            const test = siteTests[site.id]
            const isActive = site.isActive
            const account = siteAccounts[site.id]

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
                      <p className="text-sm text-gray-600">{site.url}</p>
                      {site.jumpUrl && site.jumpUrl !== site.url && (
                        <p className="text-xs text-blue-600 mt-1">점프: {site.jumpUrl}</p>
                      )}
                      {site.supportsMultiAccount && (
                        <div className="flex items-center mt-2">
                          <Users className="w-4 h-4 text-green-600 mr-1" />
                          <span className="text-xs text-green-600 font-medium">멀티계정 지원</span>
                        </div>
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

                {/* Account Info */}
                {account && (
                  <div className="bg-gray-50 rounded-lg p-3 mb-3">
                    <div className="flex items-center gap-2 text-sm">
                      <Key className="w-4 h-4 text-gray-700" />
                      <span className="text-gray-700 font-medium">계정:</span>
                      <code className="bg-white px-2 py-0.5 rounded">{account.username}</code>
                    </div>
                  </div>
                )}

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
                        <span className="text-sm text-gray-600">미확인</span>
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
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  사이트
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  계정 정보
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  URL
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  상태
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  응답시간
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  작업
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sites.map((site) => {
                const test = siteTests[site.id]
                const account = siteAccounts[site.id]
                
                return (
                  <tr key={site.id} className={!site.isActive ? 'opacity-60' : ''}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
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
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">{site.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {account && (
                        <div>
                          <div className="text-sm text-gray-900">
                            <code className="bg-gray-100 px-2 py-0.5 rounded">{account.username}</code>
                          </div>
                          <div className="text-xs text-gray-500">
                            <code className="bg-gray-100 px-2 py-0.5 rounded">{account.password}</code>
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <a href={site.url} target="_blank" rel="noopener noreferrer" 
                           className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                          {site.url}
                          <Link className="w-3 h-3" />
                        </a>
                        {site.jumpUrl && site.jumpUrl !== site.url && (
                          <a href={site.jumpUrl} target="_blank" rel="noopener noreferrer"
                             className="text-xs text-blue-600 hover:underline">
                            점프: {site.jumpUrl}
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {test?.testing ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                            <span className="text-sm text-blue-600">테스트 중</span>
                          </>
                        ) : test?.status === 'success' ? (
                          <>
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <span className="text-sm text-green-600">정상</span>
                          </>
                        ) : test?.status === 'failed' ? (
                          <>
                            <XCircle className="w-4 h-4 text-red-600" />
                            <span className="text-sm text-red-600">실패</span>
                          </>
                        ) : (
                          <span className="text-sm text-gray-600">미확인</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {test?.responseTime ? `${test.responseTime}ms` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => testSite(site.id)}
                          disabled={test?.testing}
                          className="text-blue-600 hover:text-blue-900 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          테스트
                        </button>
                        <button
                          onClick={() => handleEdit(site.id)}
                          className="text-gray-600 hover:text-gray-900"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => handleDelete(site.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">사이트 요약</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-700 font-medium">전체 사이트</p>
            <p className="text-2xl font-semibold">{sites.length}개</p>
          </div>
          <div>
            <p className="text-sm text-gray-700 font-medium">활성 사이트</p>
            <p className="text-2xl font-semibold text-green-600">
              {sites.filter(s => s.isActive).length}개
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-700 font-medium">정상 연결</p>
            <p className="text-2xl font-semibold text-green-600">
              {Object.values(siteTests).filter(t => t.status === 'success').length}개
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-700 font-medium">연결 실패</p>
            <p className="text-2xl font-semibold text-red-600">
              {Object.values(siteTests).filter(t => t.status === 'failed').length}개
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
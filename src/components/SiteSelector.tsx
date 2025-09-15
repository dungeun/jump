'use client'

import { useAuthStore } from '@/lib/auth-store'
import { Check, Globe } from 'lucide-react'

export default function SiteSelector() {
  const sites = useAuthStore((state) => state.sites)
  const selectedSites = useAuthStore((state) => state.selectedSites)
  const toggleSiteSelection = useAuthStore((state) => state.toggleSiteSelection)

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900">사이트 선택</h2>
        <p className="text-sm text-gray-600 mt-1">
          점프할 사이트를 선택하세요 (최대 10개)
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sites.map((site) => {
          const isSelected = selectedSites.includes(site.id)
          const isDisabled = !isSelected && selectedSites.length >= 10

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
                  <div>
                    <h3 className="font-medium text-gray-900">{site.name}</h3>
                    <p className="text-sm text-gray-500 mt-1">{site.url}</p>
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

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-gray-600">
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
'use client'

import { useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { Calendar, Clock, Plus, Trash2 } from 'lucide-react'

interface TimeSlot {
  start: string
  end: string
}

interface NewSchedule {
  name: string
  selectedSites: string[]
  interval: number
  timeSlots: TimeSlot[]
}

export default function ScheduleManagerStep() {
  const sites = useAuthStore((state) => state.sites)
  const selectedSites = useAuthStore((state) => state.selectedSites)
  const accounts = useAuthStore((state) => state.accounts)
  const addSchedule = useAuthStore((state) => state.addSchedule)
  
  const [newSchedule, setNewSchedule] = useState<NewSchedule>({
    name: '',
    selectedSites: [],
    interval: 10, // 기본 10분
    timeSlots: [{ start: '09:00', end: '18:00' }]
  })

  const selectedSiteDetails = sites.filter(site => selectedSites.includes(site.id))
  
  // 계정이 등록된 사이트만 필터링
  const sitesWithAccounts = selectedSiteDetails.filter(site => 
    accounts.some(acc => acc.siteId === site.id)
  )

  const handleAddTimeSlot = () => {
    setNewSchedule({
      ...newSchedule,
      timeSlots: [...newSchedule.timeSlots, { start: '09:00', end: '18:00' }]
    })
  }

  const handleRemoveTimeSlot = (index: number) => {
    setNewSchedule({
      ...newSchedule,
      timeSlots: newSchedule.timeSlots.filter((_, i) => i !== index)
    })
  }

  const handleUpdateTimeSlot = (index: number, field: 'start' | 'end', value: string) => {
    const updatedSlots = [...newSchedule.timeSlots]
    updatedSlots[index] = { ...updatedSlots[index], [field]: value }
    setNewSchedule({
      ...newSchedule,
      timeSlots: updatedSlots
    })
  }

  const formatTimeInput = (value: string) => {
    // Remove non-numeric characters
    const numbers = value.replace(/\D/g, '')
    
    // Format as HH:MM
    if (numbers.length >= 3) {
      const hours = numbers.slice(0, 2)
      const minutes = numbers.slice(2, 4)
      return `${hours}:${minutes}`
    }
    return numbers
  }

  const handleToggleSite = (siteId: string) => {
    const isSelected = newSchedule.selectedSites.includes(siteId)
    setNewSchedule({
      ...newSchedule,
      selectedSites: isSelected 
        ? newSchedule.selectedSites.filter(id => id !== siteId)
        : [...newSchedule.selectedSites, siteId]
    })
  }

  const handleSaveSchedule = () => {
    if (!newSchedule.name) {
      alert('스케줄 이름을 입력해주세요.')
      return
    }
    if (newSchedule.selectedSites.length === 0) {
      alert('최소 1개 이상의 사이트를 선택해주세요.')
      return
    }

    // 선택한 사이트의 모든 계정 ID 수집
    const accountIds = accounts
      .filter(acc => newSchedule.selectedSites.includes(acc.siteId))
      .map(acc => acc.id)

    addSchedule({
      userId: '1', // 현재 사용자 ID
      name: newSchedule.name,
      sites: newSchedule.selectedSites,
      accounts: accountIds,
      interval: newSchedule.interval,
      timeSlots: newSchedule.timeSlots,
      isActive: true
    })

    // 초기화
    setNewSchedule({
      name: '',
      selectedSites: [],
      interval: 10,
      timeSlots: [{ start: '09:00', end: '18:00' }]
    })

    alert('스케줄이 생성되었습니다!')
  }

  // 시간 유효성 검사
  const validateTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">스케줄 설정</h2>
        <p className="text-gray-700">점프 시간과 간격을 설정하세요. 여러 시간대를 추가할 수 있습니다.</p>
      </div>

      <div className="bg-white border rounded-lg p-6 space-y-6">
        {/* 스케줄 이름 */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">
            스케줄 이름
          </label>
          <input
            type="text"
            placeholder="예: 평일 주간 스케줄"
            value={newSchedule.name}
            onChange={(e) => setNewSchedule({ ...newSchedule, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* 사이트 선택 */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">
            적용할 사이트 선택
          </label>
          <div className="space-y-2">
            {sitesWithAccounts.map((site) => {
              const accountCount = accounts.filter(acc => acc.siteId === site.id).length
              const isSelected = newSchedule.selectedSites.includes(site.id)
              
              return (
                <label
                  key={site.id}
                  className="flex items-center justify-between p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSite(site.id)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <div>
                      <span className="font-medium text-gray-900">{site.name}</span>
                      <span className="text-sm text-gray-600 ml-2">({accountCount}개 계정)</span>
                    </div>
                  </div>
                </label>
              )
            })}
          </div>
          {sitesWithAccounts.length === 0 && (
            <p className="text-sm text-gray-700 font-medium">계정이 등록된 사이트가 없습니다. 이전 단곈4에서 계정을 등록해주세요.</p>
          )}
        </div>

        {/* 점프 간격 */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">
            점프 간격
          </label>
          <select
            value={newSchedule.interval}
            onChange={(e) => setNewSchedule({ ...newSchedule, interval: parseInt(e.target.value) })}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value={10}>10분</option>
            <option value={20}>20분</option>
            <option value={30}>30분</option>
            <option value={40}>40분</option>
            <option value={50}>50분</option>
            <option value={60}>60분</option>
          </select>
        </div>

        {/* 시간대 설정 */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">
            운영 시간대
          </label>
          <p className="text-xs text-gray-700 font-medium mb-3">시간은 24시간 형식으로 입력하세요 (예: 09:00, 18:00)</p>
          <div className="space-y-3">
            {newSchedule.timeSlots.map((slot, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <input
                    type="text"
                    placeholder="09:00"
                    value={slot.start}
                    onChange={(e) => {
                      const formatted = formatTimeInput(e.target.value)
                      if (formatted.length <= 5) {
                        handleUpdateTimeSlot(index, 'start', formatted)
                      }
                    }}
                    onBlur={(e) => {
                      // Validate and format on blur
                      const time = e.target.value
                      if (time.length === 5 && validateTime(time)) {
                        // Valid time, keep it
                      } else {
                        // Reset to default
                        handleUpdateTimeSlot(index, 'start', '09:00')
                      }
                    }}
                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center font-medium"
                    maxLength={5}
                  />
                  <span className="text-gray-700 font-medium">~</span>
                  <input
                    type="text"
                    placeholder="18:00"
                    value={slot.end}
                    onChange={(e) => {
                      const formatted = formatTimeInput(e.target.value)
                      if (formatted.length <= 5) {
                        handleUpdateTimeSlot(index, 'end', formatted)
                      }
                    }}
                    onBlur={(e) => {
                      // Validate and format on blur
                      const time = e.target.value
                      if (time.length === 5 && validateTime(time)) {
                        // Valid time, keep it
                      } else {
                        // Reset to default
                        handleUpdateTimeSlot(index, 'end', '18:00')
                      }
                    }}
                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center font-medium"
                    maxLength={5}
                  />
                </div>
                {newSchedule.timeSlots.length > 1 && (
                  <button
                    onClick={() => handleRemoveTimeSlot(index)}
                    className="p-2 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            onClick={handleAddTimeSlot}
            className="mt-3 flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Plus className="w-4 h-4" />
            시간대 추가
          </button>
        </div>

        {/* 저장 버튼 */}
        <div className="pt-4 border-t">
          <button
            onClick={handleSaveSchedule}
            disabled={newSchedule.selectedSites.length === 0 || !newSchedule.name}
            className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            스케줄 생성
          </button>
        </div>
      </div>

      {/* 스케줄 예시 */}
      <div className="bg-blue-50 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">스케줄 동작 예시</h4>
        <p className="text-sm text-blue-800">
          {newSchedule.interval}분 간격으로 선택한 사이트의 모든 계정에 순차적으로 점프합니다.
          {newSchedule.timeSlots.length > 0 && (
            <span> 운영 시간: {newSchedule.timeSlots.map(slot => `${slot.start}~${slot.end}`).join(', ')}</span>
          )}
        </p>
      </div>
    </div>
  )
}
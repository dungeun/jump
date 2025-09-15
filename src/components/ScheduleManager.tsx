'use client'

import { useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { Plus, Play, Pause, Edit2, Trash2, Clock, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

interface ScheduleForm {
  name: string
  interval: number
  timeSlots: { start: string; end: string }[]
}

export default function ScheduleManager() {
  const user = useAuthStore((state) => state.user)
  const sites = useAuthStore((state) => state.sites)
  const selectedSites = useAuthStore((state) => state.selectedSites)
  const accounts = useAuthStore((state) => state.accounts)
  const schedules = useAuthStore((state) => state.schedules)
  const addSchedule = useAuthStore((state) => state.addSchedule)
  const updateSchedule = useAuthStore((state) => state.updateSchedule)
  const deleteSchedule = useAuthStore((state) => state.deleteSchedule)
  const toggleSchedule = useAuthStore((state) => state.toggleSchedule)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<ScheduleForm>({
    name: '',
    interval: 10,
    timeSlots: [{ start: '20:00', end: '02:00' }]
  })

  const availableSites = sites.filter(site => selectedSites.includes(site.id))
  const availableAccounts = accounts.filter(acc => selectedSites.includes(acc.siteId))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name) {
      alert('스케줄 이름을 입력해주세요')
      return
    }

    if (selectedSites.length === 0) {
      alert('먼저 사이트를 선택해주세요')
      return
    }

    if (availableAccounts.length === 0) {
      alert('먼저 계정을 등록해주세요')
      return
    }

    const scheduleData = {
      userId: user?.id || '',
      name: formData.name,
      sites: selectedSites,
      accounts: availableAccounts.map(acc => acc.id),
      interval: formData.interval,
      timeSlots: formData.timeSlots,
      isActive: false
    }

    if (editingId) {
      updateSchedule(editingId, scheduleData)
      setEditingId(null)
    } else {
      addSchedule(scheduleData)
    }

    setFormData({
      name: '',
      interval: 10,
      timeSlots: [{ start: '20:00', end: '02:00' }]
    })
    setShowAddForm(false)
  }

  const handleEdit = (schedule: any) => {
    setFormData({
      name: schedule.name,
      interval: schedule.interval,
      timeSlots: schedule.timeSlots
    })
    setEditingId(schedule.id)
    setShowAddForm(true)
  }

  const addTimeSlot = () => {
    setFormData({
      ...formData,
      timeSlots: [...formData.timeSlots, { start: '00:00', end: '00:00' }]
    })
  }

  const removeTimeSlot = (index: number) => {
    setFormData({
      ...formData,
      timeSlots: formData.timeSlots.filter((_, i) => i !== index)
    })
  }

  const updateTimeSlot = (index: number, field: 'start' | 'end', value: string) => {
    const newTimeSlots = [...formData.timeSlots]
    newTimeSlots[index] = { ...newTimeSlots[index], [field]: value }
    setFormData({ ...formData, timeSlots: newTimeSlots })
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">스케줄 관리</h2>
          <p className="text-sm text-gray-600 mt-1">
            자동 점프 스케줄을 설정하세요 (10분 단위)
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          스케줄 추가
        </button>
      </div>

      {/* 스케줄 추가/수정 폼 */}
      {showAddForm && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                스케줄 이름
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="예: 평일 저녁 스케줄"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                점프 간격 (분)
              </label>
              <select
                value={formData.interval}
                onChange={(e) => setFormData({ ...formData, interval: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={10}>10분</option>
                <option value={20}>20분</option>
                <option value={30}>30분</option>
                <option value={40}>40분</option>
                <option value={50}>50분</option>
                <option value={60}>60분</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  활동 시간대
                </label>
                <button
                  type="button"
                  onClick={addTimeSlot}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  + 시간대 추가
                </button>
              </div>
              <div className="space-y-2">
                {formData.timeSlots.map((slot, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="time"
                      value={slot.start}
                      onChange={(e) => updateTimeSlot(index, 'start', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-gray-500">~</span>
                    <input
                      type="time"
                      value={slot.end}
                      onChange={(e) => updateTimeSlot(index, 'end', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {formData.timeSlots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTimeSlot(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-blue-50 p-3 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>선택된 정보:</strong><br/>
                사이트: {availableSites.length}개<br/>
                계정: {availableAccounts.length}개<br/>
                예상 처리: {availableAccounts.length}개 계정 × {availableSites.length}개 사이트 = {availableAccounts.length * availableSites.length}개 점프/{formData.interval}분
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                {editingId ? '수정' : '추가'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false)
                  setEditingId(null)
                  setFormData({
                    name: '',
                    interval: 10,
                    timeSlots: [{ start: '20:00', end: '02:00' }]
                  })
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                취소
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 스케줄 목록 */}
      <div className="space-y-4">
        {schedules.map(schedule => {
          const scheduleSites = sites.filter(site => schedule.sites.includes(site.id))
          const scheduleAccounts = accounts.filter(acc => schedule.accounts.includes(acc.id))

          return (
            <div
              key={schedule.id}
              className={`border rounded-lg p-4 ${schedule.isActive ? 'border-green-300 bg-green-50' : 'border-gray-200'}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-medium text-gray-900">{schedule.name}</h3>
                    {schedule.isActive && (
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                        실행중
                      </span>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>{schedule.interval}분 간격</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {schedule.timeSlots.map(slot => `${slot.start}-${slot.end}`).join(', ')}
                      </span>
                    </div>
                    <div>
                      <span>{scheduleSites.length}개 사이트, {scheduleAccounts.length}개 계정</span>
                    </div>
                  </div>

                  <div className="mt-2 text-xs text-gray-500">
                    생성일: {format(new Date(schedule.createdAt), 'yyyy년 MM월 dd일 HH:mm', { locale: ko })}
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => toggleSchedule(schedule.id)}
                    className={`p-2 rounded-lg transition-colors ${
                      schedule.isActive
                        ? 'text-red-600 hover:bg-red-50'
                        : 'text-green-600 hover:bg-green-50'
                    }`}
                  >
                    {schedule.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleEdit(schedule)}
                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('정말 삭제하시겠습니까?')) {
                        deleteSchedule(schedule.id)
                      }
                    }}
                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}

        {schedules.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">등록된 스케줄이 없습니다</p>
          </div>
        )}
      </div>
    </div>
  )
}
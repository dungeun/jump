'use client'

import { useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { Calendar, Clock, Play, Pause, Trash2, Edit2, Plus, Globe, Key } from 'lucide-react'

interface Props {
  onNewSchedule: () => void
}

export default function ScheduleList({ onNewSchedule }: Props) {
  const schedules = useAuthStore((state) => state.schedules)
  const sites = useAuthStore((state) => state.sites)
  const accounts = useAuthStore((state) => state.accounts)
  const toggleSchedule = useAuthStore((state) => state.toggleSchedule)
  const deleteSchedule = useAuthStore((state) => state.deleteSchedule)
  
  const [expandedSchedule, setExpandedSchedule] = useState<string | null>(null)

  const handleDelete = (scheduleId: string) => {
    if (confirm('정말 이 스케줄을 삭제하시겠습니까?')) {
      deleteSchedule(scheduleId)
    }
  }

  const getScheduleDetails = (schedule: typeof schedules[0]) => {
    const scheduleSites = sites.filter(site => schedule.sites.includes(site.id))
    const scheduleAccounts = accounts.filter(acc => schedule.accounts.includes(acc.id))
    
    return { scheduleSites, scheduleAccounts }
  }

  const formatTimeSlots = (timeSlots: { start: string; end: string }[]) => {
    return timeSlots.map(slot => `${slot.start}~${slot.end}`).join(', ')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">스케줄 목록</h2>
          <p className="text-gray-700 mt-1">생성된 점프 스케줄을 관리합니다.</p>
        </div>
        <button
          onClick={onNewSchedule}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          새 스케줄 만들기
        </button>
      </div>

      {schedules.length === 0 ? (
        <div className="bg-gray-50 rounded-lg p-12 text-center">
          <Calendar className="w-12 h-12 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-700 mb-4">아직 생성된 스케줄이 없습니다.</p>
          <button
            onClick={onNewSchedule}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            첫 스케줄 만들기
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {schedules.map((schedule) => {
            const { scheduleSites, scheduleAccounts } = getScheduleDetails(schedule)
            const isExpanded = expandedSchedule === schedule.id
            
            return (
              <div key={schedule.id} className="bg-white border rounded-lg shadow-sm">
                {/* 스케줄 헤더 */}
                <div className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{schedule.name}</h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          schedule.isActive 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {schedule.isActive ? '실행중' : '일시정지'}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-700">
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4" />
                          <span>{scheduleSites.length}개 사이트</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Key className="w-4 h-4" />
                          <span>{scheduleAccounts.length}개 계정</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          <span>{schedule.interval}분 간격</span>
                        </div>
                      </div>
                      
                      <div className="mt-2 text-sm text-gray-700 font-medium">
                        운영시간: {formatTimeSlots(schedule.timeSlots)}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleSchedule(schedule.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          schedule.isActive
                            ? 'bg-red-100 text-red-600 hover:bg-red-200'
                            : 'bg-green-100 text-green-600 hover:bg-green-200'
                        }`}
                        title={schedule.isActive ? '일시정지' : '실행'}
                      >
                        {schedule.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => setExpandedSchedule(isExpanded ? null : schedule.id)}
                        className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
                        title="상세보기"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(schedule.id)}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                        title="삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
                
                {/* 상세 정보 (확장 시) */}
                {isExpanded && (
                  <div className="border-t px-6 py-4 bg-gray-50">
                    <div className="space-y-4">
                      {/* 적용된 사이트 */}
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">적용된 사이트</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                          {scheduleSites.map(site => (
                            <div key={site.id} className="flex items-center gap-2 p-2 bg-white rounded border">
                              <Globe className="w-4 h-4 text-gray-700" />
                              <span className="text-sm">{site.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {/* 사이트별 계정 */}
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">등록된 계정</h4>
                        <div className="space-y-2">
                          {scheduleSites.map(site => {
                            const siteAccounts = scheduleAccounts.filter(acc => acc.siteId === site.id)
                            if (siteAccounts.length === 0) return null
                            
                            return (
                              <div key={site.id} className="bg-white rounded border p-3">
                                <p className="font-medium text-sm text-gray-900 mb-1">{site.name}</p>
                                <div className="flex flex-wrap gap-2">
                                  {siteAccounts.map(acc => (
                                    <span key={acc.id} className="text-xs bg-gray-100 px-2 py-1 rounded">
                                      {acc.username}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                      
                      {/* 생성 정보 */}
                      <div className="text-sm text-gray-600">
                        생성일: {new Date(schedule.createdAt).toLocaleString('ko-KR')}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
      
      {/* 스케줄 요약 */}
      {schedules.length > 0 && (
        <div className="bg-blue-50 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">스케줄 요약</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-blue-700">전체 스케줄</p>
              <p className="font-semibold text-blue-900">{schedules.length}개</p>
            </div>
            <div>
              <p className="text-blue-700">실행 중</p>
              <p className="font-semibold text-green-600">
                {schedules.filter(s => s.isActive).length}개
              </p>
            </div>
            <div>
              <p className="text-blue-700">총 사이트</p>
              <p className="font-semibold text-blue-900">
                {new Set(schedules.flatMap(s => s.sites)).size}개
              </p>
            </div>
            <div>
              <p className="text-blue-700">총 계정</p>
              <p className="font-semibold text-blue-900">
                {new Set(schedules.flatMap(s => s.accounts)).size}개
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/auth-store'
import { 
  LogOut, 
  Users, 
  Activity, 
  DollarSign, 
  Settings,
  Menu,
  X,
  Home,
  UserCheck,
  CreditCard,
  Globe,
  Key,
  Calendar
} from 'lucide-react'

interface MenuItem {
  id: string
  label: string
  icon: any
  badge?: number
}

interface AdminLayoutProps {
  children: React.ReactNode
  activeMenu: string
  onMenuChange: (menuId: string) => void
}

export default function AdminLayout({ children, activeMenu, onMenuChange }: AdminLayoutProps) {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const menuItems: MenuItem[] = [
    { id: 'overview', label: '대시보드', icon: Home },
    { id: 'payments', label: '결제 승인', icon: CreditCard, badge: 3 },
    { id: 'users', label: '사용자 관리', icon: Users },
    { id: 'user-accounts', label: '사용 계정 관리', icon: UserCheck },
    { id: 'sites', label: '사이트 관리', icon: Globe },
    { id: 'schedules', label: '스케줄 모니터링', icon: Calendar },
    { id: 'api-keys', label: '점프 갯수 관리', icon: Activity },
    { id: 'settings', label: '시스템 설정', icon: Settings },
  ]

  const handleLogout = () => {
    logout()
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-gray-900 text-white transition-all duration-300 flex flex-col`}>
        <div className="p-4 flex items-center justify-between">
          <h1 className={`font-bold text-xl ${!sidebarOpen && 'hidden'}`}>점프 플랫폼</h1>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-800 rounded-lg"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => onMenuChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors relative ${
                  activeMenu === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && (
                  <>
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.badge && (
                      <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-gray-800">
          {sidebarOpen && (
            <div className="mb-3">
              <p className="text-sm text-gray-400">관리자</p>
              <p className="text-sm font-medium">{user?.name}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-gray-300 hover:bg-gray-800 hover:text-white rounded-lg transition-colors"
          >
            <LogOut className="w-5 h-5" />
            {sidebarOpen && <span>로그아웃</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <header className="bg-white shadow-sm h-16 flex items-center px-6">
          <h2 className="text-xl font-semibold text-gray-800">
            {menuItems.find(item => item.id === activeMenu)?.label || '관리자 대시보드'}
          </h2>
        </header>
        
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
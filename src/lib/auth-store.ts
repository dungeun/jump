import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: string
  email: string
  name: string
  role: 'USER' | 'ADMIN'
  subscription: {
    active: boolean
    expiresAt: string
    plan: 'basic' | 'premium' // basic: 10만원, premium: 20만원
    price: number
    paymentDate?: string
    paymentStatus?: 'pending' | 'approved' | 'rejected'
  }
}

export interface Site {
  id: string
  name: string
  url: string
  loginUrl?: string
  jumpUrl?: string
  isActive: boolean
}

export interface Account {
  id: string
  siteId: string
  username: string
  password: string
  isActive: boolean
  lastJumpTime?: string
}

export interface Schedule {
  id: string
  userId: string
  name: string
  sites: string[]
  accounts: string[]
  interval: number
  timeSlots: {
    start: string
    end: string
  }[]
  isActive: boolean
  createdAt: string
}

interface AppState {
  // Auth
  user: User | null
  isAuthenticated: boolean
  login: (user: any) => void
  loginAsTestUser: (role: 'USER' | 'ADMIN') => void
  logout: () => void

  // Sites
  sites: Site[]
  selectedSites: string[]
  toggleSiteSelection: (siteId: string) => void
  
  // Accounts
  accounts: Account[]
  addAccount: (account: Omit<Account, 'id'>) => void
  updateAccount: (id: string, account: Partial<Account>) => void
  deleteAccount: (id: string) => void
  
  // Schedules
  schedules: Schedule[]
  addSchedule: (schedule: Omit<Schedule, 'id' | 'createdAt'>) => void
  updateSchedule: (id: string, schedule: Partial<Schedule>) => void
  deleteSchedule: (id: string) => void
  toggleSchedule: (id: string) => void
  
  // Hydration
  hasHydrated: boolean
  setHasHydrated: (state: boolean) => void
}

// 초기 사이트 데이터
const initialSites: Site[] = [
  { 
    id: '1', 
    name: '오피가이드', 
    url: 'https://opga15.net',
    loginUrl: 'https://opga15.net/bbs/board.php?bo_table=op_partner_posting',
    jumpUrl: 'https://opga15.net/bbs/board.php?bo_table=op_partner_posting',
    isActive: true 
  },
  { 
    id: '2', 
    name: '오피스타', 
    url: 'https://opnoon.com',
    loginUrl: 'https://opnoon.com/',
    jumpUrl: 'https://opopgo.com/c_member/jump.php',
    isActive: true 
  },
  { 
    id: '3', 
    name: '밤의제국', 
    url: 'https://bamje47.com',
    loginUrl: 'https://bamje47.com/bbs/login.php',
    jumpUrl: 'https://bamje47.com/bbs/userinfo.php',
    isActive: true 
  },
  { 
    id: '4', 
    name: '인천달리기', 
    url: 'https://indal666.com',
    loginUrl: 'https://indal666.com/',
    jumpUrl: 'https://indal666.com/bbs/mypage.php',
    isActive: true 
  },
  { 
    id: '5', 
    name: '오피아트', 
    url: 'https://dkxm7.com',
    loginUrl: 'https://dkxm7.com/',
    jumpUrl: 'https://dkxm7.com/bbs/board.php?bo_table=main',
    isActive: true 
  },
  { 
    id: '6', 
    name: '마사지몬', 
    url: 'https://msgmon.com',
    loginUrl: 'https://msgmon.com/',
    jumpUrl: 'https://msgmon.com/user/storelist',
    isActive: true 
  },
  { 
    id: '7', 
    name: '즐거운마사지', 
    url: 'https://www.zulmassage.com',
    loginUrl: 'https://www.zulmassage.com/',
    jumpUrl: 'https://www.zulmassage.com/',
    isActive: true 
  },
  { 
    id: '8', 
    name: '헬로밤', 
    url: 'https://hlbam26.com',
    loginUrl: 'https://hlbam26.com/',
    jumpUrl: 'https://hlbam26.com/',
    isActive: true 
  },
  { 
    id: '9', 
    name: '오피뷰', 
    url: 'https://opview76.com',
    loginUrl: 'https://opview76.com/',
    jumpUrl: 'https://opview76.com/',
    isActive: true 
  },
  { 
    id: '10', 
    name: 'VIP인포', 
    url: 'https://vipgunma.com',
    loginUrl: 'https://vipgunma.com/',
    jumpUrl: 'https://vipgunma.com/myPage/',
    isActive: true 
  },
  { 
    id: '11', 
    name: '오피러브', 
    url: 'https://oplove28.com',
    loginUrl: 'https://oplove28.com/',
    jumpUrl: 'https://oplove28.com/',
    isActive: true 
  },
  { 
    id: '12', 
    name: '오피나라', 
    url: 'https://opnara3.com',
    loginUrl: 'https://opnara3.com/',
    jumpUrl: 'https://opnara3.com/',
    isActive: true 
  },
  { 
    id: '13', 
    name: '여우알바', 
    url: 'https://www.foxalba.com',
    loginUrl: 'https://www.foxalba.com/',
    jumpUrl: 'https://www.foxalba.com/',
    isActive: true 
  },
  { 
    id: '14', 
    name: '퀸알바', 
    url: 'https://queenalba.net',
    loginUrl: 'https://queenalba.net/',
    jumpUrl: 'https://queenalba.net/happy_member.php?mode=mypage',
    isActive: true 
  },
  { 
    id: '15', 
    name: '대한민국달리기', 
    url: 'https://jdal33.com',
    loginUrl: 'https://jdal33.com/',
    jumpUrl: 'https://jdal33.com/',
    isActive: true 
  },
]

export const useAuthStore = create<AppState>()(
  persist(
    (set) => ({
      // Auth State
      user: null,
      isAuthenticated: false,
      hasHydrated: false,
      
      setHasHydrated: (state) => set({ hasHydrated: state }),
      
      login: (user) => {
        set({
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            subscription: {
              active: true,
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
              plan: 'basic',
              price: 100000,
              paymentDate: new Date().toISOString(),
              paymentStatus: 'approved'
            }
          },
          isAuthenticated: true
        })
      },

      loginAsTestUser: (role: 'USER' | 'ADMIN') => {
        console.log('Login as:', role)
        if (role === 'USER') {
          set({
            user: {
              id: '1',
              email: 'user@test.com',
              name: '테스트 사용자',
              role: 'USER',
              subscription: {
                active: true,
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                plan: 'basic',
                price: 100000,
                paymentDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
                paymentStatus: 'approved'
              }
            },
            isAuthenticated: true
          })
        } else {
          set({
            user: {
              id: '2',
              email: 'admin@test.com',
              name: '관리자',
              role: 'ADMIN',
              subscription: {
                active: true,
                expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                plan: 'premium',
                price: 200000,
                paymentDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
                paymentStatus: 'approved'
              }
            },
            isAuthenticated: true
          })
        }
      },
      
      logout: () => {
        set({
          user: null,
          isAuthenticated: false,
          selectedSites: [],
          accounts: [],
          schedules: []
        })
      },

      // Sites State
      sites: initialSites,
      selectedSites: [],
      
      toggleSiteSelection: (siteId: string) => {
        set((state) => ({
          selectedSites: state.selectedSites.includes(siteId)
            ? state.selectedSites.filter(id => id !== siteId)
            : [...state.selectedSites, siteId]
        }))
      },

      // Accounts State
      accounts: [],
      
      addAccount: (account) => {
        set((state) => ({
          accounts: [...state.accounts, { ...account, id: Date.now().toString() }]
        }))
      },
      
      updateAccount: (id, account) => {
        set((state) => ({
          accounts: state.accounts.map(a => a.id === id ? { ...a, ...account } : a)
        }))
      },
      
      deleteAccount: (id) => {
        set((state) => ({
          accounts: state.accounts.filter(a => a.id !== id)
        }))
      },

      // Schedules State
      schedules: [],
      
      addSchedule: (schedule) => {
        set((state) => ({
          schedules: [...state.schedules, {
            ...schedule,
            id: Date.now().toString(),
            createdAt: new Date().toISOString()
          }]
        }))
      },
      
      updateSchedule: (id, schedule) => {
        set((state) => ({
          schedules: state.schedules.map(s => s.id === id ? { ...s, ...schedule } : s)
        }))
      },
      
      deleteSchedule: (id) => {
        set((state) => ({
          schedules: state.schedules.filter(s => s.id !== id)
        }))
      },
      
      toggleSchedule: (id) => {
        set((state) => ({
          schedules: state.schedules.map(s => 
            s.id === id ? { ...s, isActive: !s.isActive } : s
          )
        }))
      }
    }),
    {
      name: 'jump-platform-auth',
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      }
    }
  )
)
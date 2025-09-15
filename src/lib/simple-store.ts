import { create } from 'zustand'

export interface User {
  id: string
  email: string
  name: string
  role: 'user' | 'admin'
  subscription: {
    active: boolean
    expiresAt: string
  }
}

export interface Site {
  id: string
  name: string
  url: string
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
  loginAsTestUser: (role: 'user' | 'admin') => void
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
}

// 초기 사이트 데이터
const initialSites: Site[] = [
  { id: '1', name: '사이트 A', url: 'https://sitea.example.com', isActive: true },
  { id: '2', name: '사이트 B', url: 'https://siteb.example.com', isActive: true },
  { id: '3', name: '사이트 C', url: 'https://sitec.example.com', isActive: true },
  { id: '4', name: '사이트 D', url: 'https://sited.example.com', isActive: true },
  { id: '5', name: '사이트 E', url: 'https://sitee.example.com', isActive: true },
  { id: '6', name: '사이트 F', url: 'https://sitef.example.com', isActive: true },
  { id: '7', name: '사이트 G', url: 'https://siteg.example.com', isActive: true },
  { id: '8', name: '사이트 H', url: 'https://siteh.example.com', isActive: true },
  { id: '9', name: '사이트 I', url: 'https://sitei.example.com', isActive: true },
  { id: '10', name: '사이트 J', url: 'https://sitej.example.com', isActive: true },
]

export const useStore = create<AppState>((set) => ({
  // Auth State
  user: null,
  isAuthenticated: false,
  
  loginAsTestUser: (role: 'user' | 'admin') => {
    console.log('Login as:', role)
    if (role === 'user') {
      set({
        user: {
          id: '1',
          email: 'user@test.com',
          name: '테스트 사용자',
          role: 'user',
          subscription: {
            active: true,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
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
          role: 'admin',
          subscription: {
            active: true,
            expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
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
}))
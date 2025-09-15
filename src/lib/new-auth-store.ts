import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userApi, siteApi, accountApi, scheduleApi, paymentApi } from './api'

// 타입 정의
export interface User {
  id: string
  email: string
  name: string
  role: 'USER' | 'ADMIN'
  createdAt: string
  updatedAt: string
  subscription?: Subscription
}

export interface Subscription {
  id: string
  userId: string
  active: boolean
  plan: 'BASIC' | 'PREMIUM'
  price: number
  expiresAt?: string
  paymentDate?: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
}

export interface Site {
  id: string
  name: string
  url: string
  loginUrl?: string
  jumpUrl?: string
  isActive: boolean
  category?: string
  totalAccounts?: number
  totalJumps?: number
}

export interface Account {
  id: string
  userId: string
  siteId: string
  username: string
  isActive: boolean
  lastLogin?: string
  site?: Site
  user?: User
  totalSchedules?: number
  totalJumps?: number
}

export interface Schedule {
  id: string
  userId: string
  accountId: string
  name: string
  isActive: boolean
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM'
  times: string[]
  days: number[]
  startDate?: string
  endDate?: string
  runCount: number
  maxRuns?: number
  lastRun?: string
  nextRun?: string
}

export interface Payment {
  id: string
  userId: string
  amount: number
  plan: 'BASIC' | 'PREMIUM'
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  paymentDate?: string
  approvedBy?: string
  approvedAt?: string
  rejectedAt?: string
  rejectReason?: string
  createdAt: string
  user?: User
}

interface AuthState {
  // 인증 상태
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean

  // 데이터 상태
  users: User[]
  sites: Site[]
  selectedSites: string[]
  accounts: Account[]
  schedules: Schedule[]
  payments: Payment[]

  // 로딩 상태
  usersLoading: boolean
  sitesLoading: boolean
  accountsLoading: boolean
  schedulesLoading: boolean
  paymentsLoading: boolean

  // 인증 액션
  loginAsTestUser: (role: 'user' | 'admin') => Promise<void>
  logout: () => void
  setUser: (user: User | null) => void

  // 사용자 관리 액션
  fetchUsers: (params?: { page?: number; limit?: number; search?: string }) => Promise<void>
  createUser: (userData: { email: string; name: string; password: string; role?: 'USER' | 'ADMIN' }) => Promise<User>
  updateUser: (id: string, userData: Partial<User>) => Promise<User>
  deleteUser: (id: string) => Promise<void>

  // 사이트 관리 액션
  fetchSites: (params?: { page?: number; limit?: number; search?: string }) => Promise<void>
  createSite: (siteData: { name: string; url: string; loginUrl?: string; jumpUrl?: string; category?: string }) => Promise<Site>
  updateSite: (id: string, siteData: Partial<Site>) => Promise<Site>
  deleteSite: (id: string) => Promise<void>
  setSelectedSites: (siteIds: string[]) => void

  // 계정 관리 액션
  fetchAccounts: (params?: { userId?: string; siteId?: string }) => Promise<void>
  createAccount: (accountData: { userId: string; siteId: string; username: string; password: string }) => Promise<Account>
  updateAccount: (id: string, accountData: Partial<Account>) => Promise<Account>
  deleteAccount: (id: string) => Promise<void>

  // 스케줄 관리 액션
  fetchSchedules: (params?: { userId?: string; accountId?: string }) => Promise<void>
  createSchedule: (scheduleData: any) => Promise<Schedule>
  updateSchedule: (id: string, scheduleData: Partial<Schedule>) => Promise<Schedule>
  deleteSchedule: (id: string) => Promise<void>

  // 결제 관리 액션
  fetchPayments: (params?: { userId?: string; status?: string }) => Promise<void>
  createPayment: (paymentData: { userId: string; amount: number; plan: 'BASIC' | 'PREMIUM' }) => Promise<Payment>
  updatePayment: (id: string, status: 'APPROVED' | 'REJECTED', rejectReason?: string) => Promise<Payment>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // 초기 상태
      user: null,
      isAuthenticated: false,
      isLoading: false,
      users: [],
      sites: [],
      selectedSites: [],
      accounts: [],
      schedules: [],
      payments: [],
      usersLoading: false,
      sitesLoading: false,
      accountsLoading: false,
      schedulesLoading: false,
      paymentsLoading: false,

      // 인증 액션
      loginAsTestUser: async (role: 'user' | 'admin') => {
        set({ isLoading: true })
        try {
          // 테스트 사용자 데이터 (실제로는 API 호출)
          const testUser: User = {
            id: role === 'admin' ? 'admin-1' : 'user-1',
            email: role === 'admin' ? 'admin@jump-platform.com' : 'user@test.com',
            name: role === 'admin' ? '관리자' : '테스트 사용자',
            role: role === 'admin' ? 'ADMIN' : 'USER',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            subscription: role === 'user' ? {
              id: 'sub-1',
              userId: 'user-1',
              active: true,
              plan: 'BASIC',
              price: 100000,
              status: 'APPROVED',
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
              paymentDate: new Date().toISOString()
            } : undefined
          }

          set({
            user: testUser,
            isAuthenticated: true,
            isLoading: false
          })

          // 초기 데이터 로드
          if (role === 'admin') {
            await get().fetchUsers()
            await get().fetchPayments()
          }
          await get().fetchSites()
        } catch (error) {
          console.error('Login failed:', error)
          set({ isLoading: false })
        }
      },

      logout: () => {
        set({
          user: null,
          isAuthenticated: false,
          users: [],
          sites: [],
          selectedSites: [],
          accounts: [],
          schedules: [],
          payments: []
        })
      },

      setUser: (user: User | null) => {
        set({ user, isAuthenticated: !!user })
      },

      // 사용자 관리
      fetchUsers: async (params) => {
        set({ usersLoading: true })
        try {
          const response = await userApi.getUsers(params)
          set({ users: response.data.users, usersLoading: false })
        } catch (error) {
          console.error('Failed to fetch users:', error)
          set({ usersLoading: false })
        }
      },

      createUser: async (userData) => {
        try {
          const response = await userApi.createUser(userData)
          const newUser = response.data
          set(state => ({ users: [newUser, ...state.users] }))
          return newUser
        } catch (error) {
          console.error('Failed to create user:', error)
          throw error
        }
      },

      updateUser: async (id, userData) => {
        try {
          const response = await userApi.updateUser(id, userData)
          const updatedUser = response.data
          set(state => ({
            users: state.users.map(user =>
              user.id === id ? updatedUser : user
            )
          }))
          return updatedUser
        } catch (error) {
          console.error('Failed to update user:', error)
          throw error
        }
      },

      deleteUser: async (id) => {
        try {
          await userApi.deleteUser(id)
          set(state => ({
            users: state.users.filter(user => user.id !== id)
          }))
        } catch (error) {
          console.error('Failed to delete user:', error)
          throw error
        }
      },

      // 사이트 관리
      fetchSites: async (params) => {
        set({ sitesLoading: true })
        try {
          const response = await siteApi.getSites(params)
          set({ sites: response.data.sites, sitesLoading: false })
        } catch (error) {
          console.error('Failed to fetch sites:', error)
          set({ sitesLoading: false })
        }
      },

      createSite: async (siteData) => {
        try {
          const response = await siteApi.createSite(siteData)
          const newSite = response.data
          set(state => ({ sites: [newSite, ...state.sites] }))
          return newSite
        } catch (error) {
          console.error('Failed to create site:', error)
          throw error
        }
      },

      updateSite: async (id, siteData) => {
        try {
          const response = await siteApi.updateSite(id, siteData)
          const updatedSite = response.data
          set(state => ({
            sites: state.sites.map(site =>
              site.id === id ? updatedSite : site
            )
          }))
          return updatedSite
        } catch (error) {
          console.error('Failed to update site:', error)
          throw error
        }
      },

      deleteSite: async (id) => {
        try {
          await siteApi.deleteSite(id)
          set(state => ({
            sites: state.sites.filter(site => site.id !== id)
          }))
        } catch (error) {
          console.error('Failed to delete site:', error)
          throw error
        }
      },

      setSelectedSites: (siteIds: string[]) => {
        set({ selectedSites: siteIds })
      },

      // 계정 관리
      fetchAccounts: async (params) => {
        set({ accountsLoading: true })
        try {
          const response = await accountApi.getAccounts(params)
          set({ accounts: response.data.accounts, accountsLoading: false })
        } catch (error) {
          console.error('Failed to fetch accounts:', error)
          set({ accountsLoading: false })
        }
      },

      createAccount: async (accountData) => {
        try {
          const response = await accountApi.createAccount(accountData)
          const newAccount = response.data
          set(state => ({ accounts: [newAccount, ...state.accounts] }))
          return newAccount
        } catch (error) {
          console.error('Failed to create account:', error)
          throw error
        }
      },

      updateAccount: async (id, accountData) => {
        try {
          const response = await accountApi.updateAccount(id, accountData)
          const updatedAccount = response.data
          set(state => ({
            accounts: state.accounts.map(account =>
              account.id === id ? updatedAccount : account
            )
          }))
          return updatedAccount
        } catch (error) {
          console.error('Failed to update account:', error)
          throw error
        }
      },

      deleteAccount: async (id) => {
        try {
          await accountApi.deleteAccount(id)
          set(state => ({
            accounts: state.accounts.filter(account => account.id !== id)
          }))
        } catch (error) {
          console.error('Failed to delete account:', error)
          throw error
        }
      },

      // 스케줄 관리
      fetchSchedules: async (params) => {
        set({ schedulesLoading: true })
        try {
          const response = await scheduleApi.getSchedules(params)
          set({ schedules: response.data.schedules, schedulesLoading: false })
        } catch (error) {
          console.error('Failed to fetch schedules:', error)
          set({ schedulesLoading: false })
        }
      },

      createSchedule: async (scheduleData) => {
        try {
          const response = await scheduleApi.createSchedule(scheduleData)
          const newSchedule = response.data
          set(state => ({ schedules: [newSchedule, ...state.schedules] }))
          return newSchedule
        } catch (error) {
          console.error('Failed to create schedule:', error)
          throw error
        }
      },

      updateSchedule: async (id, scheduleData) => {
        try {
          const response = await scheduleApi.updateSchedule(id, scheduleData)
          const updatedSchedule = response.data
          set(state => ({
            schedules: state.schedules.map(schedule =>
              schedule.id === id ? updatedSchedule : schedule
            )
          }))
          return updatedSchedule
        } catch (error) {
          console.error('Failed to update schedule:', error)
          throw error
        }
      },

      deleteSchedule: async (id) => {
        try {
          await scheduleApi.deleteSchedule(id)
          set(state => ({
            schedules: state.schedules.filter(schedule => schedule.id !== id)
          }))
        } catch (error) {
          console.error('Failed to delete schedule:', error)
          throw error
        }
      },

      // 결제 관리
      fetchPayments: async (params) => {
        set({ paymentsLoading: true })
        try {
          const response = await paymentApi.getPayments(params)
          set({ payments: response.data.payments, paymentsLoading: false })
        } catch (error) {
          console.error('Failed to fetch payments:', error)
          set({ paymentsLoading: false })
        }
      },

      createPayment: async (paymentData) => {
        try {
          const response = await paymentApi.createPayment(paymentData)
          const newPayment = response.data
          set(state => ({ payments: [newPayment, ...state.payments] }))
          return newPayment
        } catch (error) {
          console.error('Failed to create payment:', error)
          throw error
        }
      },

      updatePayment: async (id, status, rejectReason) => {
        try {
          const response = await paymentApi.updatePayment(id, {
            status,
            rejectReason,
            approvedBy: status === 'APPROVED' ? get().user?.id : undefined
          })
          const updatedPayment = response.data
          set(state => ({
            payments: state.payments.map(payment =>
              payment.id === id ? updatedPayment : payment
            )
          }))
          return updatedPayment
        } catch (error) {
          console.error('Failed to update payment:', error)
          throw error
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        selectedSites: state.selectedSites
      })
    }
  )
)
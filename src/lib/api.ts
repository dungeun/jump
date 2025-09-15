import axios from 'axios'

// API 클라이언트 설정
const api = axios.create({
  baseURL: process.env.NODE_ENV === 'development'
    ? 'http://localhost:3000/api'
    : '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 요청 인터셉터
api.interceptors.request.use(
  (config) => {
    // 토큰이 있으면 헤더에 추가 (추후 인증 구현 시)
    // const token = localStorage.getItem('token')
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`
    // }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 응답 인터셉터
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // 인증 오류 시 로그인 페이지로 리다이렉트
      // window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// 사용자 API
export const userApi = {
  getUsers: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get('/users', { params }),
  getUser: (id: string) =>
    api.get(`/users/${id}`),
  createUser: (data: { email: string; name: string; password: string; role?: 'USER' | 'ADMIN' }) =>
    api.post('/users', data),
  updateUser: (id: string, data: Partial<{ name: string; email: string; password: string; role: 'USER' | 'ADMIN' }>) =>
    api.put(`/users/${id}`, data),
  deleteUser: (id: string) =>
    api.delete(`/users/${id}`),
}

// 사이트 API
export const siteApi = {
  getSites: (params?: { page?: number; limit?: number; search?: string; category?: string; isActive?: boolean }) =>
    api.get('/sites', { params }),
  getSite: (id: string) =>
    api.get(`/sites/${id}`),
  createSite: (data: { name: string; url: string; loginUrl?: string; jumpUrl?: string; category?: string; isActive?: boolean }) =>
    api.post('/sites', data),
  updateSite: (id: string, data: Partial<{ name: string; url: string; loginUrl: string; jumpUrl: string; category: string; isActive: boolean }>) =>
    api.put(`/sites/${id}`, data),
  deleteSite: (id: string) =>
    api.delete(`/sites/${id}`),
}

// 계정 API
export const accountApi = {
  getAccounts: (params?: { userId?: string; siteId?: string; page?: number; limit?: number; search?: string }) =>
    api.get('/accounts', { params }),
  getAccount: (id: string) =>
    api.get(`/accounts/${id}`),
  createAccount: (data: { userId: string; siteId: string; username: string; password: string; isActive?: boolean }) =>
    api.post('/accounts', data),
  updateAccount: (id: string, data: Partial<{ username: string; password: string; isActive: boolean }>) =>
    api.put(`/accounts/${id}`, data),
  deleteAccount: (id: string) =>
    api.delete(`/accounts/${id}`),
}

// 스케줄 API
export const scheduleApi = {
  getSchedules: (params?: { userId?: string; accountId?: string; page?: number; limit?: number }) =>
    api.get('/schedules', { params }),
  getSchedule: (id: string) =>
    api.get(`/schedules/${id}`),
  createSchedule: (data: {
    userId: string;
    accountId: string;
    name: string;
    frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
    times: string[];
    days: number[];
    startDate?: Date;
    endDate?: Date;
    maxRuns?: number;
  }) =>
    api.post('/schedules', data),
  updateSchedule: (id: string, data: Partial<{
    name: string;
    isActive: boolean;
    frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
    times: string[];
    days: number[];
    startDate: Date;
    endDate: Date;
    maxRuns: number;
  }>) =>
    api.put(`/schedules/${id}`, data),
  deleteSchedule: (id: string) =>
    api.delete(`/schedules/${id}`),
}

// 결제 API
export const paymentApi = {
  getPayments: (params?: { userId?: string; status?: 'PENDING' | 'APPROVED' | 'REJECTED'; page?: number; limit?: number }) =>
    api.get('/payments', { params }),
  getPayment: (id: string) =>
    api.get(`/payments/${id}`),
  createPayment: (data: { userId: string; amount: number; plan: 'BASIC' | 'PREMIUM'; metadata?: Record<string, any> }) =>
    api.post('/payments', data),
  updatePayment: (paymentId: string, data: { status: 'PENDING' | 'APPROVED' | 'REJECTED'; approvedBy?: string; rejectReason?: string }) =>
    api.put('/payments', { paymentId, ...data }),
}

// 점프 로그 API
export const jumpLogApi = {
  getJumpLogs: (params?: { userId?: string; siteId?: string; accountId?: string; page?: number; limit?: number }) =>
    api.get('/jump-logs', { params }),
  getJumpLog: (id: string) =>
    api.get(`/jump-logs/${id}`),
  createJumpLog: (data: { userId: string; siteId: string; accountId: string; status?: 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'CANCELLED'; metadata?: Record<string, any> }) =>
    api.post('/jump-logs', data),
}

// 통계 API
export const statsApi = {
  getDashboardStats: () =>
    api.get('/stats/dashboard'),
  getUserStats: (userId: string) =>
    api.get(`/stats/users/${userId}`),
  getSiteStats: (siteId: string) =>
    api.get(`/stats/sites/${siteId}`),
}

export default api
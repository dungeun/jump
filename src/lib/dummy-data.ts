export const dummyUsers = [
  {
    id: '1',
    name: '김철수',
    email: 'kim@example.com',
    phone: '010-1234-5678',
    subscription: {
      plan: 'basic' as const,
      price: 100000,
      active: true,
      expiresAt: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(),
      paymentDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      paymentStatus: 'approved' as const
    },
    joinDate: '2024-01-15',
    totalAccounts: 10,
    activeSites: 5
  },
  {
    id: '2',
    name: '이영희',
    email: 'lee@example.com',
    phone: '010-2345-6789',
    subscription: {
      plan: 'premium' as const,
      price: 200000,
      active: true,
      expiresAt: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      paymentDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      paymentStatus: 'approved' as const
    },
    joinDate: '2024-01-14',
    totalAccounts: 45,
    activeSites: 10
  },
  {
    id: '3',
    name: '박민수',
    email: 'park@example.com',
    phone: '010-3456-7890',
    subscription: {
      plan: 'basic' as const,
      price: 100000,
      active: false,
      expiresAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      paymentDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      paymentStatus: 'pending' as const
    },
    joinDate: '2024-01-13',
    totalAccounts: 8,
    activeSites: 4
  },
  {
    id: '4',
    name: '정대호',
    email: 'jung@example.com',
    phone: '010-4567-8901',
    subscription: {
      plan: 'premium' as const,
      price: 200000,
      active: false,
      expiresAt: '',
      paymentDate: new Date().toISOString(),
      paymentStatus: 'pending' as const
    },
    joinDate: '2024-01-16',
    totalAccounts: 0,
    activeSites: 0
  },
  {
    id: '5',
    name: '최서연',
    email: 'choi@example.com',
    phone: '010-5678-9012',
    subscription: {
      plan: 'basic' as const,
      price: 100000,
      active: false,
      expiresAt: '',
      paymentDate: new Date().toISOString(),
      paymentStatus: 'pending' as const
    },
    joinDate: '2024-01-16',
    totalAccounts: 0,
    activeSites: 0
  },
  {
    id: '6',
    name: '강민준',
    email: 'kang@example.com',
    phone: '010-6789-0123',
    subscription: {
      plan: 'premium' as const,
      price: 200000,
      active: true,
      expiresAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
      paymentDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
      paymentStatus: 'approved' as const
    },
    joinDate: '2024-01-10',
    totalAccounts: 50,
    activeSites: 10
  },
  {
    id: '7',
    name: '윤지민',
    email: 'yoon@example.com',
    phone: '010-7890-1234',
    subscription: {
      plan: 'basic' as const,
      price: 100000,
      active: true,
      expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      paymentDate: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
      paymentStatus: 'approved' as const
    },
    joinDate: '2024-01-05',
    totalAccounts: 10,
    activeSites: 7
  },
  {
    id: '8',
    name: '임수진',
    email: 'lim@example.com',
    phone: '010-8901-2345',
    subscription: {
      plan: 'premium' as const,
      price: 200000,
      active: false,
      expiresAt: '',
      paymentDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      paymentStatus: 'pending' as const
    },
    joinDate: '2024-01-15',
    totalAccounts: 0,
    activeSites: 0
  }
]

export const getPendingPayments = () => {
  return dummyUsers.filter(user => user.subscription.paymentStatus === 'pending')
}

export const getActiveUsers = () => {
  return dummyUsers.filter(user => user.subscription.active)
}

export const getRecentUsers = () => {
  return [...dummyUsers].sort((a, b) => 
    new Date(b.joinDate).getTime() - new Date(a.joinDate).getTime()
  ).slice(0, 5)
}

export const calculateMonthlyRevenue = () => {
  return dummyUsers
    .filter(user => user.subscription.active)
    .reduce((sum, user) => sum + user.subscription.price, 0)
}

export const getSubscriptionStats = () => {
  const basic = dummyUsers.filter(user => user.subscription.plan === 'basic').length
  const premium = dummyUsers.filter(user => user.subscription.plan === 'premium').length
  const basicRevenue = dummyUsers
    .filter(user => user.subscription.plan === 'basic' && user.subscription.active)
    .reduce((sum, user) => sum + user.subscription.price, 0)
  const premiumRevenue = dummyUsers
    .filter(user => user.subscription.plan === 'premium' && user.subscription.active)
    .reduce((sum, user) => sum + user.subscription.price, 0)
    
  return {
    basic,
    premium,
    basicRevenue,
    premiumRevenue,
    totalRevenue: basicRevenue + premiumRevenue
  }
}
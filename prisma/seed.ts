import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 시드 데이터 생성 시작...')

  // 기존 데이터 정리 (개발 환경에서만)
  if (process.env.NODE_ENV === 'development') {
    await prisma.jumpLog.deleteMany()
    await prisma.schedule.deleteMany()
    await prisma.account.deleteMany()
    await prisma.payment.deleteMany()
    await prisma.subscription.deleteMany()
    await prisma.user.deleteMany()
    await prisma.site.deleteMany()
    await prisma.systemConfig.deleteMany()
  }

  // 관리자 사용자 생성
  const adminPassword = await bcrypt.hash('admin123!', 12)
  const admin = await prisma.user.create({
    data: {
      email: 'admin@jump-platform.com',
      name: '관리자',
      password: adminPassword,
      role: 'ADMIN',
    }
  })

  // 테스트 사용자 생성
  const userPassword = await bcrypt.hash('user123!', 12)
  const testUser = await prisma.user.create({
    data: {
      email: 'user@test.com',
      name: '테스트 사용자',
      password: userPassword,
      role: 'USER',
    }
  })

  // 사용자 구독 생성
  await prisma.subscription.create({
    data: {
      userId: testUser.id,
      active: true,
      plan: 'BASIC',
      price: 100000,
      status: 'APPROVED',
      paymentDate: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30일 후
    }
  })

  // 실제 사이트 데이터 생성
  const sites = [
    { name: '오피가이드', url: 'https://opguid3.com', loginUrl: 'https://opguid3.com/login', jumpUrl: 'https://opguid3.com/jump', category: '정보제공', supportsMultiAccount: true, multiAccountUrl: 'https://opguid3.com/member/modify.php' },
    { name: '오피스타', url: 'https://opstar1.com', loginUrl: 'https://opstar1.com/login', jumpUrl: 'https://opstar1.com/jump', category: '정보제공', supportsMultiAccount: true, multiAccountUrl: 'https://opstar1.com/member/manage.php' },
    { name: '밤의제국', url: 'https://bamje.com', loginUrl: 'https://bamje.com/login', jumpUrl: 'https://bamje.com/jump', category: '커뮤니티', supportsMultiAccount: false },
    { name: '인천달리기', url: 'https://incheonrun.com', loginUrl: 'https://incheonrun.com/login', jumpUrl: 'https://incheonrun.com/jump', category: '지역정보', supportsMultiAccount: true, multiAccountUrl: 'https://incheonrun.com/profile/accounts.php' },
    { name: '오피아트', url: 'https://opart.com', loginUrl: 'https://opart.com/login', jumpUrl: 'https://opart.com/jump', category: '정보제공', supportsMultiAccount: false },
    { name: '마사지몬', url: 'https://massagemon.com', loginUrl: 'https://massagemon.com/login', jumpUrl: 'https://massagemon.com/jump', category: '마사지', supportsMultiAccount: true, multiAccountUrl: 'https://massagemon.com/accounts/manager.php' },
    { name: '즐거운마사지', url: 'https://happymsg.com', loginUrl: 'https://happymsg.com/login', jumpUrl: 'https://happymsg.com/jump', category: '마사지', supportsMultiAccount: false },
    { name: '헬로밤', url: 'https://hellobam.com', loginUrl: 'https://hellobam.com/login', jumpUrl: 'https://hellobam.com/jump', category: '커뮤니티', supportsMultiAccount: true, multiAccountUrl: 'https://hellobam.com/user/multi.php' },
    { name: '오피뷰', url: 'https://opview.com', loginUrl: 'https://opview.com/login', jumpUrl: 'https://opview.com/jump', category: '정보제공', supportsMultiAccount: false },
    { name: 'VIP인포', url: 'https://vipinfo.com', loginUrl: 'https://vipinfo.com/login', jumpUrl: 'https://vipinfo.com/jump', category: '정보제공', supportsMultiAccount: true, multiAccountUrl: 'https://vipinfo.com/member/accounts.php' },
    { name: '오피러브', url: 'https://oplove.com', loginUrl: 'https://oplove.com/login', jumpUrl: 'https://oplove.com/jump', category: '정보제공', supportsMultiAccount: false },
    { name: '오피나라', url: 'https://opnara.com', loginUrl: 'https://opnara.com/login', jumpUrl: 'https://opnara.com/jump', category: '정보제공', supportsMultiAccount: true, multiAccountUrl: 'https://opnara.com/user/multi-account.php' },
    { name: '여우알바', url: 'https://foxalba.com', loginUrl: 'https://foxalba.com/login', jumpUrl: 'https://foxalba.com/jump', category: '구인구직', supportsMultiAccount: false },
    { name: '퀸알바', url: 'https://queenalba.com', loginUrl: 'https://queenalba.com/login', jumpUrl: 'https://queenalba.com/jump', category: '구인구직', supportsMultiAccount: true, multiAccountUrl: 'https://queenalba.com/account/manager.php' },
    { name: '대한민국달리기', url: 'https://korearun.com', loginUrl: 'https://korearun.com/login', jumpUrl: 'https://korearun.com/jump', category: '지역정보', supportsMultiAccount: false }
  ]

  // 사이트별 실제 테스트 계정
  const siteAccounts = [
    { siteIndex: 0, username: 'rororo0407', password: 'plm00980098' }, // 오피가이드
    { siteIndex: 1, username: 'leejw070839', password: 'ssuny02856~' }, // 오피스타
    { siteIndex: 2, username: 'brian89ma1', password: 'ggtt0810' }, // 밤의제국
    { siteIndex: 3, username: 'ssqqaa12', password: '225qjswl' }, // 인천달리기
    { siteIndex: 4, username: 'rororo0407', password: 'plm00980098' }, // 오피아트
    { siteIndex: 5, username: 'ssqqaa12', password: '225qjswl' }, // 마사지몬
    { siteIndex: 6, username: 'ssqqaa12', password: '225qjswl' }, // 즐거운마사지
    { siteIndex: 7, username: 'jps0609', password: 'zhffk3727' }, // 헬로밤
    { siteIndex: 8, username: 'Jk3310', password: 'qwer4321' }, // 오피뷰
    { siteIndex: 9, username: 'ssqqaa12', password: '225qjswl' }, // VIP인포
    { siteIndex: 10, username: 'zzuaz', password: 'ez77425!' }, // 오피러브
    { siteIndex: 11, username: 'jps0609', password: 'zhffk3727' }, // 오피나라
    { siteIndex: 12, username: 'ssqqaa12', password: '225qjswl' }, // 여우알바
    { siteIndex: 13, username: 'pushman7', password: 'kmcclue70119' }, // 퀸알바
    { siteIndex: 14, username: 'zlzlaoa1', password: 'dmsal@2373' } // 대한민국달리기
  ]

  const createdSites = []
  for (const siteData of sites) {
    const site = await prisma.site.create({
      data: siteData
    })
    createdSites.push(site)
  }

  // 실제 테스트 계정 생성
  const accounts = []
  for (const accountData of siteAccounts) {
    const site = createdSites[accountData.siteIndex]
    const account = await prisma.account.create({
      data: {
        userId: testUser.id,
        siteId: site.id,
        username: accountData.username,
        password: await bcrypt.hash(accountData.password, 12),
        accountName: `${site.name} 메인 계정`,
        isActive: true,
        isVerified: true,
        accountOrder: 1
      }
    })
    accounts.push(account)
  }

  // 스케줄 생성
  await prisma.schedule.create({
    data: {
      userId: testUser.id,
      accountId: accounts[0].id,
      name: '네이버 일일 점프',
      frequency: 'DAILY',
      times: ['09:00', '12:00', '18:00'],
      days: [1, 2, 3, 4, 5], // 월-금
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30일 후
    }
  })

  // 점프 로그 생성 (최근 활동 기록)
  for (let i = 0; i < 10; i++) {
    await prisma.jumpLog.create({
      data: {
        userId: testUser.id,
        siteId: createdSites[i % 3].id,
        accountId: accounts[i % 3].id,
        status: i % 4 === 0 ? 'FAILED' : 'SUCCESS',
        startTime: new Date(Date.now() - i * 60 * 60 * 1000), // i시간 전
        endTime: new Date(Date.now() - i * 60 * 60 * 1000 + 30000), // 30초 후
        error: i % 4 === 0 ? '로그인 실패' : null,
        ipAddress: '127.0.0.1',
        userAgent: 'Jump Platform Bot 1.0',
      }
    })
  }

  // 결제 기록 생성
  await prisma.payment.create({
    data: {
      userId: testUser.id,
      amount: 100000,
      plan: 'BASIC',
      status: 'APPROVED',
      paymentDate: new Date(),
      approvedBy: admin.id,
      approvedAt: new Date(),
    }
  })

  // 시스템 설정
  const systemConfigs = [
    { key: 'max_concurrent_jumps', value: '10', type: 'number' },
    { key: 'jump_timeout_seconds', value: '30', type: 'number' },
    { key: 'maintenance_mode', value: 'false', type: 'boolean' },
    { key: 'site_check_interval_minutes', value: '60', type: 'number' },
    { key: 'max_daily_jumps_per_user', value: '100', type: 'number' },
  ]

  for (const config of systemConfigs) {
    await prisma.systemConfig.create({
      data: config
    })
  }

  console.log('✅ 시드 데이터 생성 완료!')
  console.log('👤 관리자 계정: admin@jump-platform.com / admin123!')
  console.log('👤 테스트 사용자: user@test.com / user123!')
  console.log(`📊 생성된 데이터:`)
  console.log(`   - 사용자: 2명`)
  console.log(`   - 사이트: ${sites.length}개`)
  console.log(`   - 계정: ${accounts.length}개`)
  console.log(`   - 스케줄: 1개`)
  console.log(`   - 점프 로그: 10개`)
  console.log(`   - 결제 기록: 1개`)
  console.log(`   - 시스템 설정: ${systemConfigs.length}개`)
}

main()
  .catch((e) => {
    console.error('❌ 시드 데이터 생성 중 오류:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
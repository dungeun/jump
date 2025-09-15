import { Site } from './auth-store'
import { siteAccountsData } from './site-accounts-data'

// 실제 사이트 데이터 (로그인 URL과 점프 URL 포함)
export const realSites: Site[] = [
  { 
    id: '1', 
    name: 'OPGA15', 
    url: 'https://opga15.net',
    loginUrl: 'https://opga15.net/bbs/board.php?bo_table=op_partner_posting',
    jumpUrl: 'https://opga15.net/bbs/board.php?bo_table=op_partner_posting',
    isActive: true 
  },
  { 
    id: '2', 
    name: 'OPNOON', 
    url: 'https://opnoon.com',
    loginUrl: 'https://opnoon.com/',
    jumpUrl: 'https://opopgo.com/c_member/jump.php',
    isActive: true 
  },
  { 
    id: '3', 
    name: 'BAMJE47', 
    url: 'https://bamje47.com',
    loginUrl: 'https://bamje47.com/bbs/login.php',
    jumpUrl: 'https://bamje47.com/bbs/userinfo.php',
    isActive: true 
  },
  { 
    id: '4', 
    name: 'INDAL666', 
    url: 'https://indal666.com',
    loginUrl: 'https://indal666.com/',
    jumpUrl: 'https://indal666.com/bbs/mypage.php',
    isActive: true 
  },
  { 
    id: '5', 
    name: 'DKXM7', 
    url: 'https://dkxm7.com',
    loginUrl: 'https://dkxm7.com/',
    jumpUrl: 'https://dkxm7.com/bbs/board.php?bo_table=main',
    isActive: true 
  },
  { 
    id: '6', 
    name: 'MSGMON', 
    url: 'https://msgmon.com',
    loginUrl: 'https://msgmon.com/',
    jumpUrl: 'https://msgmon.com/user/storelist',
    isActive: true 
  },
  { 
    id: '7', 
    name: 'ZULMASSAGE', 
    url: 'https://www.zulmassage.com',
    loginUrl: 'https://www.zulmassage.com/',
    jumpUrl: 'https://www.zulmassage.com/',
    isActive: true 
  },
  { 
    id: '8', 
    name: 'HLBAM26', 
    url: 'https://hlbam26.com',
    loginUrl: 'https://hlbam26.com/',
    jumpUrl: 'https://hlbam26.com/',
    isActive: true 
  },
  { 
    id: '9', 
    name: 'OPVIEW76', 
    url: 'https://opview76.com',
    loginUrl: 'https://opview76.com/',
    jumpUrl: 'https://opview76.com/',
    isActive: true 
  },
  { 
    id: '10', 
    name: 'VIPGUNMA', 
    url: 'https://vipgunma.com',
    loginUrl: 'https://vipgunma.com/',
    jumpUrl: 'https://vipgunma.com/myPage/',
    isActive: true 
  },
  { 
    id: '11', 
    name: 'OPLOVE28', 
    url: 'https://oplove28.com',
    loginUrl: 'https://oplove28.com/',
    jumpUrl: 'https://oplove28.com/',
    isActive: true 
  },
  { 
    id: '12', 
    name: 'OPNARA3', 
    url: 'https://opnara3.com',
    loginUrl: 'https://opnara3.com/',
    jumpUrl: 'https://opnara3.com/',
    isActive: true 
  },
  { 
    id: '13', 
    name: 'FOXALBA', 
    url: 'https://www.foxalba.com',
    loginUrl: 'https://www.foxalba.com/',
    jumpUrl: 'https://www.foxalba.com/',
    isActive: true 
  },
  { 
    id: '14', 
    name: 'QUEENALBA', 
    url: 'https://queenalba.net',
    loginUrl: 'https://queenalba.net/',
    jumpUrl: 'https://queenalba.net/happy_member.php?mode=mypage',
    isActive: true 
  },
  { 
    id: '15', 
    name: 'JDAL33', 
    url: 'https://jdal33.com',
    loginUrl: 'https://jdal33.com/',
    jumpUrl: 'https://jdal33.com/',
    isActive: true 
  },
]

// 예제 계정 데이터 (테스트용)
export const exampleAccounts = siteAccountsData.flatMap(site => 
  site.accounts.map(account => ({
    id: `${site.siteId}-${account.username}`,
    siteId: site.siteId,
    username: account.username,
    password: account.password,
    isActive: true
  }))
)
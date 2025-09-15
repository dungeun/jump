// 실제 사이트별 계정 정보
export const siteAccountsData = [
  {
    siteId: '1',
    siteName: 'OPGA15',
    loginUrl: 'https://opga15.net/bbs/board.php?bo_table=op_partner_posting',
    jumpUrl: 'https://opga15.net/bbs/board.php?bo_table=op_partner_posting',
    accounts: [
      { username: 'rororo0407', password: 'plm00980098' }
    ]
  },
  {
    siteId: '2',
    siteName: 'OPNOON',
    loginUrl: 'https://opnoon.com/',
    jumpUrl: 'https://opopgo.com/c_member/jump.php',
    accounts: [
      { username: 'leejw070839', password: 'ssuny02856~' }
    ]
  },
  {
    siteId: '3',
    siteName: 'BAMJE47',
    loginUrl: 'https://bamje47.com/bbs/login.php',
    jumpUrl: 'https://bamje47.com/bbs/userinfo.php',
    accounts: [
      { username: 'brian89ma1', password: 'ggtt0810' }
    ]
  },
  {
    siteId: '4',
    siteName: 'INDAL666',
    loginUrl: 'https://indal666.com/',
    jumpUrl: 'https://indal666.com/bbs/mypage.php',
    accounts: [
      { username: 'ssqqaa12', password: '225qjswl' }
    ]
  },
  {
    siteId: '5',
    siteName: 'DKXM7',
    loginUrl: 'https://dkxm7.com/',
    jumpUrl: 'https://dkxm7.com/bbs/board.php?bo_table=main',
    accounts: [
      { username: 'rororo0407', password: 'plm00980098' }
    ]
  },
  {
    siteId: '6',
    siteName: 'MSGMON',
    loginUrl: 'https://msgmon.com/',
    jumpUrl: 'https://msgmon.com/user/storelist',
    accounts: [
      { username: 'ssqqaa12', password: '225qjswl' }
    ]
  },
  {
    siteId: '7',
    siteName: 'ZULMASSAGE',
    loginUrl: 'https://www.zulmassage.com/',
    jumpUrl: 'https://www.zulmassage.com/',
    accounts: [
      { username: 'ssqqaa12', password: '225qjswl' }
    ]
  },
  {
    siteId: '8',
    siteName: 'HLBAM26',
    loginUrl: 'https://hlbam26.com/',
    jumpUrl: 'https://hlbam26.com/',
    accounts: [
      { username: 'jps0609', password: 'zhffk3727' }
    ]
  },
  {
    siteId: '9',
    siteName: 'OPVIEW76',
    loginUrl: 'https://opview76.com/',
    jumpUrl: 'https://opview76.com/',
    accounts: [
      { username: 'Jk3310', password: 'qwer4321' }
    ]
  },
  {
    siteId: '10',
    siteName: 'VIPGUNMA',
    loginUrl: 'https://vipgunma.com/',
    jumpUrl: 'https://vipgunma.com/myPage/',
    accounts: [
      { username: 'ssqqaa12', password: '225qjswl' }
    ]
  },
  {
    siteId: '11',
    siteName: 'OPLOVE28',
    loginUrl: 'https://oplove28.com/',
    jumpUrl: 'https://oplove28.com/',
    accounts: [
      { username: 'zzuaz', password: 'ez77425!' }
    ]
  },
  {
    siteId: '12',
    siteName: 'OPNARA3',
    loginUrl: 'https://opnara3.com/',
    jumpUrl: 'https://opnara3.com/',
    accounts: [
      { username: 'jps0609', password: 'zhffk3727' }
    ]
  },
  {
    siteId: '13',
    siteName: 'FOXALBA',
    loginUrl: 'https://www.foxalba.com/',
    jumpUrl: 'https://www.foxalba.com/',
    accounts: [
      { username: 'ssqqaa12', password: '225qjswl' }
    ]
  },
  {
    siteId: '14',
    siteName: 'QUEENALBA',
    loginUrl: 'https://queenalba.net/',
    jumpUrl: 'https://queenalba.net/happy_member.php?mode=mypage',
    accounts: [
      { username: 'pushman7', password: 'kmcclue70119' }
    ]
  },
  {
    siteId: '15',
    siteName: 'JDAL33',
    loginUrl: 'https://jdal33.com/',
    jumpUrl: 'https://jdal33.com/',
    accounts: [
      { username: 'zlzlaoa1', password: 'dmsal@2373' }
    ]
  }
]

// 계정별 사용 사이트 매핑
export const accountSiteMapping = {
  'rororo0407': ['OPGA15', 'DKXM7'],
  'leejw070839': ['OPNOON'],
  'brian89ma1': ['BAMJE47'],
  'ssqqaa12': ['INDAL666', 'MSGMON', 'ZULMASSAGE', 'VIPGUNMA', 'FOXALBA'],
  'jps0609': ['HLBAM26', 'OPNARA3'],
  'Jk3310': ['OPVIEW76'],
  'zzuaz': ['OPLOVE28'],
  'pushman7': ['QUEENALBA'],
  'zlzlaoa1': ['JDAL33']
}
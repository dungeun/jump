import { PrismaClient } from '@prisma/client'

// Prisma Client 인스턴스 생성 (싱글톤 패턴)
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// 데이터베이스 연결 확인 함수
export async function connectToDatabase() {
  try {
    await prisma.$connect()
    console.log('✅ 데이터베이스 연결 성공')
    return true
  } catch (error) {
    console.error('❌ 데이터베이스 연결 실패:', error)
    return false
  }
}

// 데이터베이스 연결 해제
export async function disconnectFromDatabase() {
  try {
    await prisma.$disconnect()
    console.log('✅ 데이터베이스 연결 해제 완료')
  } catch (error) {
    console.error('❌ 데이터베이스 연결 해제 실패:', error)
  }
}

// 헬스체크 함수
export async function checkDatabaseHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`
    return { status: 'healthy', timestamp: new Date().toISOString() }
  } catch (error) {
    return {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export default prisma
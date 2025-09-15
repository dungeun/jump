import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // localStorage 기반이므로 클라이언트 사이드에서 처리
  // 미들웨어는 필요하지 않음
  return NextResponse.next()
}

export const config = {
  matcher: '/dashboard/:path*'
}
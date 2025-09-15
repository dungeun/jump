import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 실험적 기능
  experimental: {
    turbopack: {
      // Turbopack 설정
    },
  },

  // 환경변수 설정
  env: {
    DATABASE_URL: process.env.DATABASE_URL,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
  },

  // 이미지 최적화 설정
  images: {
    domains: ['localhost', 'jump.yourdomain.com'],
    formats: ['image/webp', 'image/avif'],
  },

  // 빌드 출력 설정 (Docker 환경)
  output: 'standalone',

  // 압축 활성화
  compress: true,

  // 보안 헤더
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'X-Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';",
          },
        ],
      },
    ];
  },

  // API 라우트 리다이렉트
  async rewrites() {
    return [
      {
        source: '/health',
        destination: '/api/health',
      },
    ];
  },
};

export default nextConfig;

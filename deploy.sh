#!/bin/bash

# Jump Platform 배포 스크립트
# 141.164.60.51 서버에서 Podman으로 배포

set -e

echo "🚀 Jump Platform 배포 시작..."

# 변수 설정
PROJECT_NAME="jump-platform"
DOMAIN="jump.yourdomain.com"  # 실제 도메인으로 변경 필요
DB_PASSWORD="jump_secure_password_2024"

# 1. 현재 실행 중인 컨테이너 중지 및 제거
echo "📦 기존 컨테이너 정리 중..."
podman-compose down || true
podman system prune -f || true

# 2. 최신 코드 pull (git 사용 시)
# echo "📥 최신 코드 가져오기..."
# git pull origin main

# 3. 환경변수 설정 확인
echo "🔧 환경변수 설정 확인..."
if [ ! -f ".env.production" ]; then
    echo "❌ .env.production 파일이 없습니다!"
    echo "📝 .env.production 파일을 생성하고 다음 변수들을 설정해주세요:"
    echo "   - DATABASE_URL"
    echo "   - NEXTAUTH_SECRET"
    echo "   - NEXTAUTH_URL"
    exit 1
fi

# 4. 도메인 설정 확인
echo "🌐 도메인 설정 확인..."
if grep -q "yourdomain.com" Caddyfile; then
    echo "⚠️  Caddyfile에서 실제 도메인으로 변경해주세요!"
    echo "   현재: jump.yourdomain.com"
    echo "   변경: 실제 도메인명"
fi

# 5. PostgreSQL 데이터 볼륨 생성
echo "💾 PostgreSQL 볼륨 생성..."
podman volume create ${PROJECT_NAME}_postgres_data || true

# 6. 네트워크 생성
echo "🌐 네트워크 생성..."
podman network create ${PROJECT_NAME}-network || true

# 7. 컨테이너 빌드 및 실행
echo "🏗️  컨테이너 빌드 및 실행..."
podman-compose up -d --build

# 8. 헬스체크 대기
echo "⏳ 서비스 시작 대기 중..."
sleep 30

# 9. 데이터베이스 마이그레이션 실행
echo "📊 데이터베이스 마이그레이션 실행..."
podman exec ${PROJECT_NAME}-app npx prisma migrate deploy || true

# 10. 시드 데이터 삽입 (개발 환경에서만)
if [ "${NODE_ENV:-production}" = "development" ]; then
    echo "🌱 시드 데이터 삽입..."
    podman exec ${PROJECT_NAME}-app npm run db:seed || true
fi

# 11. 헬스체크
echo "🏥 서비스 헬스체크..."
sleep 10

if curl -f http://localhost:3000/api/health >/dev/null 2>&1; then
    echo "✅ 애플리케이션이 정상적으로 실행되고 있습니다!"
else
    echo "❌ 애플리케이션 헬스체크 실패"
    echo "📋 로그 확인:"
    podman logs ${PROJECT_NAME}-app --tail 20
    exit 1
fi

# 12. Caddy 설정 적용 (기존 Caddy 서버가 있는 경우)
echo "🔒 Caddy SSL 설정 안내..."
echo "다음 설정을 기존 Caddy 서버에 추가하세요:"
echo ""
echo "# Jump Platform 설정 추가"
cat Caddyfile
echo ""

# 13. 포트 및 방화벽 안내
echo "🔥 방화벽 설정 안내:"
echo "   sudo firewall-cmd --permanent --add-port=3000/tcp"
echo "   sudo firewall-cmd --reload"
echo ""

# 14. 배포 완료 안내
echo "🎉 배포 완료!"
echo ""
echo "📋 접속 정보:"
echo "   - 로컬: http://localhost:3000"
echo "   - 헬스체크: http://localhost:3000/api/health"
echo "   - 도메인: https://${DOMAIN} (Caddy 설정 후)"
echo ""
echo "🔑 기본 계정:"
echo "   - 관리자: admin@jump-platform.com / admin123!"
echo "   - 사용자: user@test.com / user123!"
echo ""
echo "📊 관리 명령어:"
echo "   - 로그 확인: podman logs ${PROJECT_NAME}-app"
echo "   - 컨테이너 상태: podman-compose ps"
echo "   - 중지: podman-compose down"
echo "   - 재시작: podman-compose restart"
echo ""

# 15. 컨테이너 상태 출력
echo "📦 현재 컨테이너 상태:"
podman-compose ps
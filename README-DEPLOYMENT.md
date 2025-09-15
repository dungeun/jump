# Jump Platform 배포 가이드

141.164.60.51 서버에 Podman과 PostgreSQL, Caddy를 사용한 배포 가이드입니다.

## 🚀 배포 준비사항

### 1. 서버 환경 확인
```bash
# Podman 설치 확인
podman --version
podman-compose --version

# Caddy 설치 확인 (이미 설치되어 있음)
caddy version
```

### 2. 프로젝트 파일 서버 업로드
```bash
# 프로젝트 파일을 서버로 복사
scp -r jump-platform/ user@141.164.60.51:/home/user/
```

### 3. 환경변수 설정
```bash
# .env.production 파일 수정
cp .env.production .env.production.backup
nano .env.production
```

**필수 변경사항:**
- `NEXTAUTH_SECRET`: 강력한 랜덤 키로 변경
- `NEXTAUTH_URL`: 실제 도메인으로 변경 (https://yourdomain.com)
- `DATABASE_URL`: 필요시 비밀번호 변경

### 4. 도메인 설정
```bash
# Caddyfile에서 도메인 변경
nano Caddyfile
# jump.yourdomain.com → 실제 도메인으로 변경
```

## 🏗️ 배포 실행

### 1. 자동 배포 스크립트 실행
```bash
cd jump-platform
chmod +x deploy.sh
./deploy.sh
```

### 2. 수동 배포 (단계별)
```bash
# 1. 컨테이너 빌드 및 실행
podman-compose up -d --build

# 2. 데이터베이스 마이그레이션
podman exec jump-platform-app npx prisma migrate deploy

# 3. 시드 데이터 삽입 (선택사항)
podman exec jump-platform-app npm run db:seed

# 4. 헬스체크
curl http://localhost:3000/api/health
```

## 🔒 Caddy SSL 설정

### 1. 기존 Caddy 설정에 추가
```bash
# Caddy 설정 파일 편집
sudo nano /etc/caddy/Caddyfile

# 다음 내용 추가:
jump.yourdomain.com {
    reverse_proxy localhost:3000
    tls {
        # Let's Encrypt 자동 SSL
    }
}
```

### 2. Caddy 재시작
```bash
sudo systemctl reload caddy
sudo systemctl status caddy
```

## 🔥 방화벽 설정

```bash
# 포트 3000 열기 (Caddy가 프록시하므로 선택사항)
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --reload

# HTTPS 포트는 이미 열려있어야 함
sudo firewall-cmd --list-ports
```

## 📊 운영 명령어

### 컨테이너 관리
```bash
# 상태 확인
podman-compose ps

# 로그 확인
podman logs jump-platform-app
podman logs jump-platform-db

# 재시작
podman-compose restart

# 중지
podman-compose down

# 완전 삭제 (데이터 포함)
podman-compose down -v
```

### 데이터베이스 관리
```bash
# Prisma Studio 실행 (개발용)
podman exec -it jump-platform-app npx prisma studio

# 데이터베이스 백업
podman exec jump-platform-db pg_dump -U jump_user jump_platform > backup.sql

# 데이터베이스 복원
podman exec -i jump-platform-db psql -U jump_user jump_platform < backup.sql
```

### 모니터링
```bash
# 리소스 사용량 확인
podman stats

# 헬스체크
curl https://yourdomain.com/health

# 애플리케이션 로그 실시간 보기
podman logs -f jump-platform-app
```

## 🚨 트러블슈팅

### 일반적인 문제들

1. **컨테이너 시작 실패**
   ```bash
   podman logs jump-platform-app
   # 환경변수, 데이터베이스 연결 확인
   ```

2. **데이터베이스 연결 실패**
   ```bash
   podman logs jump-platform-db
   # PostgreSQL 컨테이너 상태 확인
   ```

3. **SSL 인증서 문제**
   ```bash
   sudo caddy validate /etc/caddy/Caddyfile
   sudo journalctl -u caddy -f
   ```

4. **포트 충돌**
   ```bash
   sudo netstat -tlnp | grep :3000
   # 기존 프로세스 확인 및 종료
   ```

### 로그 위치
- Caddy: `/var/log/caddy/`
- 애플리케이션: `podman logs jump-platform-app`
- PostgreSQL: `podman logs jump-platform-db`

## 🔄 업데이트 프로세스

### 1. 코드 업데이트
```bash
# 새 코드 배포
git pull origin main  # 또는 새 파일 업로드

# 컨테이너 재빌드
podman-compose up -d --build

# 데이터베이스 마이그레이션 (필요시)
podman exec jump-platform-app npx prisma migrate deploy
```

### 2. 무중단 배포 (Blue-Green)
```bash
# 새 컨테이너 빌드
podman build -t jump-platform:new .

# 새 컨테이너 실행 (다른 포트)
podman run -d --name jump-platform-new -p 3001:3000 jump-platform:new

# 헬스체크 후 Caddy 설정 변경
# 기존 컨테이너 정리
```

## 📈 성능 최적화

### 1. 리소스 제한
```yaml
# docker-compose.yml에 추가
services:
  jump-app:
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
```

### 2. 캐싱 설정
```bash
# Redis 추가 (선택사항)
podman run -d --name redis -p 6379:6379 redis:alpine
```

## 🔐 보안 체크리스트

- [ ] 강력한 데이터베이스 비밀번호 설정
- [ ] NEXTAUTH_SECRET 변경
- [ ] 방화벽 포트 최소화
- [ ] SSL 인증서 정상 동작 확인
- [ ] 정기적인 백업 설정
- [ ] 시스템 업데이트 적용

## 📞 지원 및 문의

배포 중 문제가 발생하면 다음을 확인해주세요:
1. 로그 파일 검토
2. 환경변수 설정 확인
3. 네트워크 연결 상태 확인
4. 디스크 공간 확인

---

**배포 완료 후 접속 정보:**
- 메인 사이트: https://yourdomain.com
- 헬스체크: https://yourdomain.com/health
- 관리자: admin@jump-platform.com / admin123!
- 테스트 사용자: user@test.com / user123!
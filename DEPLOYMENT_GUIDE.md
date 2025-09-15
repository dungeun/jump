# Jump Platform 배포 가이드

## 깃허브 저장소 설정 및 배포

### 1. 깃허브 저장소 생성

1. 깃허브에 로그인하여 새 저장소를 만드세요
2. 저장소 이름: `jump-platform`
3. Private 또는 Public 선택
4. README.md 추가하지 마세요 (이미 존재)

### 2. 로컬 저장소와 깃허브 연결

```bash
# 현재 디렉토리에서 실행
git remote add origin https://github.com/YOUR_USERNAME/jump-platform.git
git branch -M main
git push -u origin main
```

### 3. 서버 환경 설정

#### 필수 소프트웨어 설치
```bash
# Node.js 18+ 설치
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Git 설치
sudo apt-get install git

# PM2 설치 (프로세스 관리)
sudo npm install -g pm2
```

#### PostgreSQL 설정
```bash
# 이미 PostgreSQL이 설정되어 있다면 스킵
# 데이터베이스 연결 정보 확인:
# Host: 141.164.60.51
# Port: 5432
# Database: jump_platform
# User: jump_user
# Password: jump_secure_password_2024
```

### 4. 서버에 애플리케이션 배포

```bash
# 프로젝트 클론
git clone https://github.com/YOUR_USERNAME/jump-platform.git
cd jump-platform

# 의존성 설치
npm install

# 환경변수 설정
cp .env.example .env
nano .env
```

#### 환경변수 설정 (.env)
```env
# 서버용 환경변수
NODE_ENV=production
PORT=3008

# 데이터베이스 연결 (로컬 PostgreSQL 또는 터널링)
DATABASE_URL="postgresql://jump_user:jump_secure_password_2024@localhost:5432/jump_platform"

# 또는 원격 데이터베이스 직접 연결
# DATABASE_URL="postgresql://jump_user:jump_secure_password_2024@141.164.60.51:5432/jump_platform"

# Next.js 설정
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://your-server-ip:3008"
```

### 5. 데이터베이스 마이그레이션

```bash
# Prisma 생성 및 마이그레이션
npx prisma generate
npx prisma db push

# 시드 데이터 입력 (선택사항)
npm run db:seed
```

### 6. 애플리케이션 빌드 및 실행

```bash
# 프로덕션 빌드
npm run build

# PM2로 실행
pm2 start npm --name "jump-platform" -- start

# 또는 직접 실행
npm start

# PM2 상태 확인
pm2 status
pm2 logs jump-platform
```

### 7. 포트 및 방화벽 설정

```bash
# 포트 3008 열기
sudo ufw allow 3008

# 또는 nginx 리버스 프록시 설정
sudo apt-get install nginx
```

#### Nginx 설정 (선택사항)
```nginx
# /etc/nginx/sites-available/jump-platform
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3008;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 8. 자동 시작 설정

```bash
# PM2 저장 및 자동 시작 설정
pm2 save
pm2 startup

# 시스템 재부팅 후에도 자동 실행됩니다
```

### 9. 업데이트 방법

```bash
# 서버에서 최신 코드 가져오기
git pull origin main

# 의존성 업데이트
npm install

# 데이터베이스 마이그레이션 (필요시)
npx prisma db push

# 애플리케이션 재빌드
npm run build

# 서비스 재시작
pm2 restart jump-platform
```

### 10. 접속 확인

웹 브라우저에서 `http://your-server-ip:3008` 접속하여 정상 작동 확인

## 트러블슈팅

### 일반적인 문제들

1. **포트 이미 사용 중**
   ```bash
   sudo lsof -i :3008
   sudo kill -9 <PID>
   ```

2. **데이터베이스 연결 실패**
   - .env 파일의 DATABASE_URL 확인
   - PostgreSQL 서비스 상태 확인
   - 방화벽 설정 확인

3. **빌드 실패**
   ```bash
   # 캐시 정리
   rm -rf .next
   rm -rf node_modules
   npm install
   npm run build
   ```

4. **권한 문제**
   ```bash
   # 프로젝트 디렉토리 권한 설정
   sudo chown -R $USER:$USER /path/to/jump-platform
   ```

## 보안 고려사항

1. **환경변수 보안**
   - .env 파일을 절대 깃에 커밋하지 마세요
   - 강력한 비밀키 사용

2. **방화벽 설정**
   - 필요한 포트만 열기
   - SSH 포트 변경 권장

3. **SSL/TLS 설정**
   - Let's Encrypt로 무료 SSL 인증서 설치 권장
   - nginx와 함께 사용 시 HTTPS 설정

## 모니터링

```bash
# PM2 모니터링
pm2 monit

# 로그 확인
pm2 logs jump-platform --lines 100

# 시스템 리소스 확인
htop
df -h
```
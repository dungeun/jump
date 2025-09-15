-- PostgreSQL 초기화 SQL 스크립트
-- 데이터베이스 생성 및 기본 설정

-- 확장 기능 활성화
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 기본 인덱스 및 제약조건은 Prisma에서 자동 생성됨

-- 성능 최적화를 위한 인덱스 추가
-- 이 인덱스들은 Prisma 마이그레이션 후에 추가로 생성됩니다.

-- 점프 로그 검색 최적화
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_jump_logs_user_created
-- ON jump_logs(user_id, created_at DESC);

-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_jump_logs_site_status
-- ON jump_logs(site_id, status, created_at DESC);

-- 스케줄 검색 최적화
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_schedules_user_active
-- ON schedules(user_id, is_active, next_run);

-- 계정 검색 최적화
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_accounts_user_site
-- ON accounts(user_id, site_id, is_active);

-- 로그 출력
SELECT 'PostgreSQL 데이터베이스 초기화 완료' as status;
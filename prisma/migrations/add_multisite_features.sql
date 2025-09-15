-- 멀티사이트 지원을 위한 DB 스키마 확장

-- 1. Account 테이블 수정: 멀티 계정 지원
-- 기존 userId + siteId 유니크 제약 제거하고 새로운 제약 추가
DROP INDEX IF EXISTS accounts_userId_siteId_key;

-- 계정 식별을 위한 새로운 필드 추가
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS account_name VARCHAR(100); -- 계정 별칭 (사용자 구분용)
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS login_status VARCHAR(20) DEFAULT 'UNKNOWN'; -- 로그인 상태
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS last_test_at TIMESTAMP; -- 마지막 테스트 시간
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS test_result JSONB; -- 테스트 결과 상세
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE; -- 검증 완료 여부

-- 사용자별 사이트별 계정 순서 관리 (동일 사이트에 여러 계정 가능)
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS account_order INTEGER DEFAULT 1;

-- 새로운 유니크 제약: userId + siteId + account_name
CREATE UNIQUE INDEX IF NOT EXISTS accounts_userId_siteId_accountName_key
ON accounts(user_id, site_id, account_name)
WHERE account_name IS NOT NULL;

-- 2. 로그인 테스트 결과 테이블 생성
CREATE TABLE IF NOT EXISTS login_tests (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    agent_id TEXT, -- 테스트를 수행한 에이전트 ID
    test_type VARCHAR(20) DEFAULT 'MANUAL', -- MANUAL, AUTO, SCHEDULED
    status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, RUNNING, SUCCESS, FAILED, ERROR
    start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP,
    response_time INTEGER, -- 응답 시간 (ms)
    error_message TEXT,
    error_code VARCHAR(50),
    bot_detected BOOLEAN DEFAULT FALSE, -- 봇 감지 여부
    captcha_detected BOOLEAN DEFAULT FALSE, -- 캡챠 감지 여부
    ip_address INET,
    user_agent TEXT,
    metadata JSONB, -- 추가 테스트 정보
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS login_tests_account_id_idx ON login_tests(account_id);
CREATE INDEX IF NOT EXISTS login_tests_status_idx ON login_tests(status);
CREATE INDEX IF NOT EXISTS login_tests_created_at_idx ON login_tests(created_at);

-- 3. 사이트별 로그인 설정 테이블 생성
CREATE TABLE IF NOT EXISTS site_configs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    config_type VARCHAR(50) NOT NULL, -- LOGIN_SELECTORS, BOT_DETECTION, CAPTCHA_HANDLING
    config_data JSONB NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS site_configs_site_type_key ON site_configs(site_id, config_type);

-- 4. Bot 감지 및 우회 패턴 테이블
CREATE TABLE IF NOT EXISTS bot_patterns (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    site_id TEXT REFERENCES sites(id) ON DELETE CASCADE,
    pattern_type VARCHAR(50) NOT NULL, -- CAPTCHA, HUMAN_CHECK, RATE_LIMIT, IP_BLOCK
    detection_selector TEXT, -- CSS 셀렉터 또는 패턴
    bypass_method JSONB, -- 우회 방법 설정
    success_rate DECIMAL(5,2) DEFAULT 0.00, -- 성공률 (%)
    last_used TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS bot_patterns_site_id_idx ON bot_patterns(site_id);
CREATE INDEX IF NOT EXISTS bot_patterns_type_idx ON bot_patterns(pattern_type);

-- 5. IP 분산 관리 테이블
CREATE TABLE IF NOT EXISTS ip_pools (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    agent_id TEXT NOT NULL, -- 에이전트 ID
    ip_address INET NOT NULL,
    ip_type VARCHAR(20) DEFAULT 'DYNAMIC', -- STATIC, DYNAMIC, MOBILE
    carrier VARCHAR(50), -- SKT, KT, LG 등
    location VARCHAR(100), -- 지역 정보
    last_used TIMESTAMP,
    usage_count INTEGER DEFAULT 0,
    is_blocked BOOLEAN DEFAULT FALSE, -- IP 차단 여부
    blocked_sites TEXT[], -- 차단된 사이트 목록
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS ip_pools_agent_ip_key ON ip_pools(agent_id, ip_address);
CREATE INDEX IF NOT EXISTS ip_pools_agent_id_idx ON ip_pools(agent_id);
CREATE INDEX IF NOT EXISTS ip_pools_ip_address_idx ON ip_pools(ip_address);

-- 6. 사이트별 접속 제한 테이블
CREATE TABLE IF NOT EXISTS site_limits (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    limit_type VARCHAR(50) NOT NULL, -- DAILY_VISITS, HOURLY_VISITS, IP_COOLDOWN
    limit_value INTEGER NOT NULL,
    current_value INTEGER DEFAULT 0,
    reset_time TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS site_limits_site_type_key ON site_limits(site_id, limit_type);

-- 7. 기존 테이블 확장

-- sites 테이블에 추가 설정 컬럼
ALTER TABLE sites ADD COLUMN IF NOT EXISTS requires_login BOOLEAN DEFAULT TRUE;
ALTER TABLE sites ADD COLUMN IF NOT EXISTS bot_protection BOOLEAN DEFAULT FALSE;
ALTER TABLE sites ADD COLUMN IF NOT EXISTS max_daily_visits INTEGER DEFAULT 100;
ALTER TABLE sites ADD COLUMN IF NOT EXISTS cooldown_minutes INTEGER DEFAULT 10;
ALTER TABLE sites ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 1; -- 사이트 우선순위

-- jump_logs 테이블에 추가 정보
ALTER TABLE jump_logs ADD COLUMN IF NOT EXISTS agent_id TEXT; -- 실행한 에이전트
ALTER TABLE jump_logs ADD COLUMN IF NOT EXISTS execution_time INTEGER; -- 실행 시간 (ms)
ALTER TABLE jump_logs ADD COLUMN IF NOT EXISTS success BOOLEAN; -- 성공 여부 (기존 status와 별도)
ALTER TABLE jump_logs ADD COLUMN IF NOT EXISTS message TEXT; -- 성공/실패 메시지

-- 8. 기본 데이터 삽입

-- 기본 사이트 설정 (네이버, 다음 등)
INSERT INTO sites (id, name, url, login_url, jump_url, category, requires_login, bot_protection, max_daily_visits, cooldown_minutes, priority)
VALUES
    ('site_naver', '네이버', 'https://www.naver.com', 'https://nid.naver.com/nidlogin.login', 'https://blog.naver.com', '포털', TRUE, TRUE, 50, 10, 1),
    ('site_daum', '다음', 'https://www.daum.net', 'https://logins.daum.net/accounts/login.do', 'https://blog.daum.net', '포털', TRUE, TRUE, 50, 10, 2),
    ('site_google', '구글', 'https://www.google.com', 'https://accounts.google.com/signin', 'https://sites.google.com', '포털', TRUE, TRUE, 30, 15, 3)
ON CONFLICT (id) DO NOTHING;

-- 기본 Bot 패턴 등록
INSERT INTO bot_patterns (site_id, pattern_type, detection_selector, bypass_method)
VALUES
    ('site_naver', 'CAPTCHA', '.captcha_box', '{"type": "wait_and_retry", "delay": 3000}'),
    ('site_naver', 'HUMAN_CHECK', '.human_check', '{"type": "mouse_movement", "pattern": "natural"}'),
    ('site_daum', 'CAPTCHA', '#captcha-container', '{"type": "wait_and_retry", "delay": 2000}'),
    ('site_google', 'HUMAN_CHECK', '[data-identifier="BotDetection"]', '{"type": "stealth_mode", "user_agent": "natural"}')
ON CONFLICT DO NOTHING;

-- 기본 사이트 제한 설정
INSERT INTO site_limits (site_id, limit_type, limit_value)
VALUES
    ('site_naver', 'DAILY_VISITS', 50),
    ('site_naver', 'HOURLY_VISITS', 10),
    ('site_naver', 'IP_COOLDOWN', 600), -- 10분
    ('site_daum', 'DAILY_VISITS', 50),
    ('site_daum', 'HOURLY_VISITS', 10),
    ('site_daum', 'IP_COOLDOWN', 600),
    ('site_google', 'DAILY_VISITS', 30),
    ('site_google', 'HOURLY_VISITS', 5),
    ('site_google', 'IP_COOLDOWN', 900) -- 15분
ON CONFLICT DO NOTHING;

-- 9. 뷰 생성 (복잡한 쿼리 단순화)

-- 계정별 최신 테스트 결과 뷰
CREATE OR REPLACE VIEW account_test_status AS
SELECT
    a.id as account_id,
    a.user_id,
    a.site_id,
    a.username,
    a.account_name,
    a.is_active,
    a.login_status,
    a.last_test_at,
    a.is_verified,
    lt.status as last_test_status,
    lt.response_time as last_response_time,
    lt.bot_detected,
    lt.captcha_detected,
    s.name as site_name,
    u.name as user_name
FROM accounts a
LEFT JOIN sites s ON a.site_id = s.id
LEFT JOIN users u ON a.user_id = u.id
LEFT JOIN LATERAL (
    SELECT * FROM login_tests
    WHERE account_id = a.id
    ORDER BY created_at DESC
    LIMIT 1
) lt ON true;

-- 사이트별 통계 뷰
CREATE OR REPLACE VIEW site_statistics AS
SELECT
    s.id as site_id,
    s.name,
    s.url,
    COUNT(DISTINCT a.id) as total_accounts,
    COUNT(DISTINCT a.user_id) as unique_users,
    COUNT(DISTINCT CASE WHEN a.is_verified THEN a.id END) as verified_accounts,
    COUNT(DISTINCT jl.id) as total_jumps,
    COUNT(DISTINCT CASE WHEN jl.success THEN jl.id END) as successful_jumps,
    ROUND(
        COUNT(DISTINCT CASE WHEN jl.success THEN jl.id END)::DECIMAL /
        NULLIF(COUNT(DISTINCT jl.id), 0) * 100, 2
    ) as success_rate
FROM sites s
LEFT JOIN accounts a ON s.id = a.site_id
LEFT JOIN jump_logs jl ON a.id = jl.account_id
GROUP BY s.id, s.name, s.url;

-- 인덱스 최적화
CREATE INDEX IF NOT EXISTS accounts_user_site_order_idx ON accounts(user_id, site_id, account_order);
CREATE INDEX IF NOT EXISTS jump_logs_account_created_idx ON jump_logs(account_id, created_at);
CREATE INDEX IF NOT EXISTS jump_logs_success_idx ON jump_logs(success);

-- 트리거 생성: 업데이트 시간 자동 갱신
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 각 테이블에 업데이트 트리거 적용
DROP TRIGGER IF EXISTS update_accounts_updated_at ON accounts;
CREATE TRIGGER update_accounts_updated_at
    BEFORE UPDATE ON accounts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_login_tests_updated_at ON login_tests;
CREATE TRIGGER update_login_tests_updated_at
    BEFORE UPDATE ON login_tests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_site_configs_updated_at ON site_configs;
CREATE TRIGGER update_site_configs_updated_at
    BEFORE UPDATE ON site_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_bot_patterns_updated_at ON bot_patterns;
CREATE TRIGGER update_bot_patterns_updated_at
    BEFORE UPDATE ON bot_patterns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ip_pools_updated_at ON ip_pools;
CREATE TRIGGER update_ip_pools_updated_at
    BEFORE UPDATE ON ip_pools
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 완료 메시지
SELECT 'Multi-site features migration completed successfully!' as result;
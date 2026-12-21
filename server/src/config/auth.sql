CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    phone VARCHAR(30) UNIQUE NOT NULL,
    pin_hash VARCHAR(255) NOT NULL,
    telegram_chat_id VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_phone
ON users(phone);

CREATE TABLE IF NOT EXISTS auth_otps (
    id BIGSERIAL PRIMARY KEY,
    phone VARCHAR(30) NOT NULL,
    purpose VARCHAR(30) NOT NULL,
    otp_hash VARCHAR(64) NOT NULL,
    registration_data JSONB,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT auth_otps_purpose_check
    CHECK (purpose IN ('registration'))
);

CREATE INDEX IF NOT EXISTS idx_auth_otps_phone
ON auth_otps(phone);

CREATE INDEX IF NOT EXISTS idx_auth_otps_expiry
ON auth_otps(expires_at);

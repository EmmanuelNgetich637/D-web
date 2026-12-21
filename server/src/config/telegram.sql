CREATE TABLE IF NOT EXISTS telegram_link_tokens (
    id BIGSERIAL PRIMARY KEY,
    phone VARCHAR(30) NOT NULL,
    token_hash VARCHAR(64) UNIQUE NOT NULL,
    chat_id VARCHAR(50),
    expires_at TIMESTAMPTZ NOT NULL,
    linked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telegram_link_phone
ON telegram_link_tokens(phone);

CREATE INDEX IF NOT EXISTS idx_telegram_link_expiry
ON telegram_link_tokens(expires_at);

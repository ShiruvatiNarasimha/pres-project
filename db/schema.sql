-- Saathi - Mental Health Support Chatbot
-- PostgreSQL schema (Neon). The app also creates these tables automatically
-- on first run, so running this file by hand is optional.

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,              -- Clerk user id
  email         TEXT,
  name          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL DEFAULT 'New conversation',
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  satisfied   BOOLEAN,
  rating      INTEGER CHECK (rating BETWEEN 1 AND 5),
  feedback    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at    TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user', 'bot')),
  content     TEXT NOT NULL,
  intent      TEXT,
  sentiment   REAL,
  is_crisis   BOOLEAN NOT NULL DEFAULT false,
  resources   JSONB,
  source      TEXT,                            -- 'gemini' | 'offline' | 'safety'
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user    ON chat_sessions (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_session ON messages (session_id, created_at);

/**
 * Database layer.
 *
 * - If DATABASE_URL is set  -> Neon PostgreSQL (serverless driver).
 * - If it is not set        -> a local JSON file (.data/local-db.json),
 *                              so the project runs with zero setup.
 *
 * Both back-ends implement the same `Store` interface, so the rest of the
 * app never needs to know which one is in use.
 */
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import type { Resource } from "./resources";

export type Role = "user" | "bot";
export type Source = "gemini" | "offline" | "safety" | null;

export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  status: "active" | "ended";
  satisfied: boolean | null;
  rating: number | null;
  feedback: string | null;
  created_at: string;
  updated_at: string;
  ended_at: string | null;
}

export interface Message {
  id: string;
  session_id: string;
  role: Role;
  content: string;
  intent: string | null;
  sentiment: number | null;
  is_crisis: boolean;
  resources: Resource[] | null;
  source: Source;
  created_at: string;
}

export interface NewMessage {
  sessionId: string;
  role: Role;
  content: string;
  intent?: string | null;
  sentiment?: number | null;
  isCrisis?: boolean;
  resources?: Resource[] | null;
  source?: Source;
}

export interface Store {
  kind: "neon" | "local";
  upsertUser(id: string, email: string | null, name: string | null): Promise<void>;
  createSession(userId: string, title: string): Promise<ChatSession>;
  listSessions(userId: string): Promise<ChatSession[]>;
  getSession(userId: string, sessionId: string): Promise<ChatSession | null>;
  deleteSession(userId: string, sessionId: string): Promise<void>;
  endSession(
    userId: string,
    sessionId: string,
    satisfied: boolean,
    rating: number | null,
    feedback: string | null
  ): Promise<ChatSession | null>;
  reopenSession(userId: string, sessionId: string): Promise<void>;
  addMessage(m: NewMessage): Promise<Message>;
  getMessages(sessionId: string, limit?: number): Promise<Message[]>;
}

const now = () => new Date().toISOString();

/* ------------------------------------------------------------------ */
/*  Neon PostgreSQL store                                              */
/* ------------------------------------------------------------------ */

function createNeonStore(url: string): Store {
  const sql = neon(url);
  let ready: Promise<void> | null = null;

  const init = () => {
    if (!ready) {
      ready = (async () => {
        await sql`CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY, email TEXT, name TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
        await sql`CREATE TABLE IF NOT EXISTS chat_sessions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL DEFAULT 'New conversation',
          status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','ended')),
          satisfied BOOLEAN, rating INTEGER CHECK (rating BETWEEN 1 AND 5), feedback TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          ended_at TIMESTAMPTZ)`;
        await sql`CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
          role TEXT NOT NULL CHECK (role IN ('user','bot')),
          content TEXT NOT NULL, intent TEXT, sentiment REAL,
          is_crisis BOOLEAN NOT NULL DEFAULT false, resources JSONB, source TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
        await sql`CREATE INDEX IF NOT EXISTS idx_sessions_user ON chat_sessions (user_id, updated_at DESC)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_messages_session ON messages (session_id, created_at)`;
      })().catch((e) => {
        ready = null;
        throw e;
      });
    }
    return ready;
  };

  const toSession = (r: Record<string, unknown>): ChatSession => ({
    id: String(r.id),
    user_id: String(r.user_id),
    title: String(r.title),
    status: r.status as ChatSession["status"],
    satisfied: (r.satisfied as boolean | null) ?? null,
    rating: (r.rating as number | null) ?? null,
    feedback: (r.feedback as string | null) ?? null,
    created_at: new Date(r.created_at as string).toISOString(),
    updated_at: new Date(r.updated_at as string).toISOString(),
    ended_at: r.ended_at ? new Date(r.ended_at as string).toISOString() : null,
  });

  const toMessage = (r: Record<string, unknown>): Message => ({
    id: String(r.id),
    session_id: String(r.session_id),
    role: r.role as Role,
    content: String(r.content),
    intent: (r.intent as string | null) ?? null,
    sentiment: r.sentiment === null || r.sentiment === undefined ? null : Number(r.sentiment),
    is_crisis: Boolean(r.is_crisis),
    resources: (r.resources as Resource[] | null) ?? null,
    source: (r.source as Source) ?? null,
    created_at: new Date(r.created_at as string).toISOString(),
  });

  return {
    kind: "neon",
    async upsertUser(id, email, name) {
      await init();
      await sql`INSERT INTO users (id, email, name) VALUES (${id}, ${email}, ${name})
        ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name, last_seen_at = now()`;
    },
    async createSession(userId, title) {
      await init();
      const rows = await sql`INSERT INTO chat_sessions (id, user_id, title)
        VALUES (${randomUUID()}, ${userId}, ${title}) RETURNING *`;
      return toSession(rows[0]);
    },
    async listSessions(userId) {
      await init();
      const rows = await sql`SELECT * FROM chat_sessions WHERE user_id = ${userId}
        ORDER BY updated_at DESC LIMIT 100`;
      return rows.map(toSession);
    },
    async getSession(userId, sessionId) {
      await init();
      const rows = await sql`SELECT * FROM chat_sessions WHERE id = ${sessionId} AND user_id = ${userId}`;
      return rows[0] ? toSession(rows[0]) : null;
    },
    async deleteSession(userId, sessionId) {
      await init();
      await sql`DELETE FROM chat_sessions WHERE id = ${sessionId} AND user_id = ${userId}`;
    },
    async endSession(userId, sessionId, satisfied, rating, feedback) {
      await init();
      const rows = await sql`UPDATE chat_sessions SET status = 'ended', satisfied = ${satisfied},
        rating = ${rating}, feedback = ${feedback}, ended_at = now(), updated_at = now()
        WHERE id = ${sessionId} AND user_id = ${userId} RETURNING *`;
      return rows[0] ? toSession(rows[0]) : null;
    },
    async reopenSession(userId, sessionId) {
      await init();
      await sql`UPDATE chat_sessions SET status = 'active', ended_at = NULL, updated_at = now()
        WHERE id = ${sessionId} AND user_id = ${userId}`;
    },
    async addMessage(m) {
      await init();
      const rows = await sql`INSERT INTO messages
        (id, session_id, role, content, intent, sentiment, is_crisis, resources, source)
        VALUES (${randomUUID()}, ${m.sessionId}, ${m.role}, ${m.content}, ${m.intent ?? null},
          ${m.sentiment ?? null}, ${m.isCrisis ?? false},
          ${m.resources ? JSON.stringify(m.resources) : null}, ${m.source ?? null})
        RETURNING *`;
      await sql`UPDATE chat_sessions SET updated_at = now() WHERE id = ${m.sessionId}`;
      return toMessage(rows[0]);
    },
    async getMessages(sessionId, limit = 500) {
      await init();
      const rows = await sql`SELECT * FROM (
          SELECT * FROM messages WHERE session_id = ${sessionId}
          ORDER BY created_at DESC LIMIT ${limit}) t
        ORDER BY created_at ASC`;
      return rows.map(toMessage);
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Local JSON-file store (zero-setup fallback)                        */
/* ------------------------------------------------------------------ */

interface LocalData {
  users: { id: string; email: string | null; name: string | null; created_at: string; last_seen_at: string }[];
  sessions: ChatSession[];
  messages: Message[];
}

function createLocalStore(): Store {
  const dir = path.join(process.cwd(), ".data");
  const file = path.join(dir, "local-db.json");

  const load = (): LocalData => {
    try {
      return JSON.parse(fs.readFileSync(file, "utf8")) as LocalData;
    } catch {
      return { users: [], sessions: [], messages: [] };
    }
  };
  const save = (d: LocalData) => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(d, null, 2));
  };

  return {
    kind: "local",
    async upsertUser(id, email, name) {
      const d = load();
      const u = d.users.find((x) => x.id === id);
      if (u) Object.assign(u, { email, name, last_seen_at: now() });
      else d.users.push({ id, email, name, created_at: now(), last_seen_at: now() });
      save(d);
    },
    async createSession(userId, title) {
      const d = load();
      const s: ChatSession = {
        id: randomUUID(), user_id: userId, title, status: "active",
        satisfied: null, rating: null, feedback: null,
        created_at: now(), updated_at: now(), ended_at: null,
      };
      d.sessions.push(s);
      save(d);
      return s;
    },
    async listSessions(userId) {
      return load()
        .sessions.filter((s) => s.user_id === userId)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, 100);
    },
    async getSession(userId, sessionId) {
      return load().sessions.find((s) => s.id === sessionId && s.user_id === userId) ?? null;
    },
    async deleteSession(userId, sessionId) {
      const d = load();
      const owned = d.sessions.some((s) => s.id === sessionId && s.user_id === userId);
      if (!owned) return;
      d.sessions = d.sessions.filter((s) => s.id !== sessionId);
      d.messages = d.messages.filter((m) => m.session_id !== sessionId);
      save(d);
    },
    async endSession(userId, sessionId, satisfied, rating, feedback) {
      const d = load();
      const s = d.sessions.find((x) => x.id === sessionId && x.user_id === userId);
      if (!s) return null;
      Object.assign(s, { status: "ended", satisfied, rating, feedback, ended_at: now(), updated_at: now() });
      save(d);
      return s;
    },
    async reopenSession(userId, sessionId) {
      const d = load();
      const s = d.sessions.find((x) => x.id === sessionId && x.user_id === userId);
      if (!s) return;
      Object.assign(s, { status: "active", ended_at: null, updated_at: now() });
      save(d);
    },
    async addMessage(m) {
      const d = load();
      const msg: Message = {
        id: randomUUID(), session_id: m.sessionId, role: m.role, content: m.content,
        intent: m.intent ?? null, sentiment: m.sentiment ?? null, is_crisis: m.isCrisis ?? false,
        resources: m.resources ?? null, source: m.source ?? null, created_at: now(),
      };
      d.messages.push(msg);
      const s = d.sessions.find((x) => x.id === m.sessionId);
      if (s) s.updated_at = msg.created_at;
      save(d);
      return msg;
    },
    async getMessages(sessionId, limit = 500) {
      return load()
        .messages.filter((m) => m.session_id === sessionId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .slice(-limit);
    },
  };
}

/* ------------------------------------------------------------------ */

const globalForDb = globalThis as unknown as { __saathiStore?: Store };

export function getStore(): Store {
  if (!globalForDb.__saathiStore) {
    const url = process.env.DATABASE_URL?.trim();
    globalForDb.__saathiStore = url ? createNeonStore(url) : createLocalStore();
  }
  return globalForDb.__saathiStore;
}

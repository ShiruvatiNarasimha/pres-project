"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import Logo from "./Logo";
import ResourceCard from "./ResourceCard";
import type { ChatSession, Message } from "@/lib/db";
import { INTENT_LABELS, type Intent } from "@/lib/nlp";
import { HELPLINES } from "@/lib/resources";

type Status = { database: "neon" | "local"; ai: "gemini" | "offline" };

const SUGGESTIONS = [
  "I'm really stressed about my exams",
  "I can't sleep at night",
  "I feel lonely in my hostel",
  "Teach me a breathing exercise",
];

/* ----------------------------- helpers ----------------------------- */

function sentimentWord(s: number | null): string | null {
  if (s === null || s === undefined) return null;
  if (s <= -0.15) return "Low mood";
  if (s >= 0.15) return "Positive mood";
  return "Neutral mood";
}

const SOURCE_LABEL: Record<string, string> = {
  gemini: "Gemini AI",
  offline: "Offline NLP",
  safety: "Safety filter",
};

function formatDay(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString())
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === yest.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { day: "numeric", month: "short" });
}

/** Renders plain text with paragraphs and "- " bullet lists. */
function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter((l) => l.trim() !== "");
        const isList = lines.length > 0 && lines.every((l) => /^\s*([-•]|\d+[.)])\s+/.test(l));
        if (isList) {
          return (
            <ul key={i}>
              {lines.map((l, j) => <li key={j}>{l.replace(/^\s*([-•]|\d+[.)])\s+/, "")}</li>)}
            </ul>
          );
        }
        // A paragraph followed by a list in the same block
        const firstList = lines.findIndex((l) => /^\s*[-•]\s+/.test(l));
        if (firstList > 0) {
          return (
            <div key={i}>
              <p>{lines.slice(0, firstList).join(" ")}</p>
              <ul>
                {lines.slice(firstList).map((l, j) => <li key={j}>{l.replace(/^\s*[-•]\s+/, "")}</li>)}
              </ul>
            </div>
          );
        }
        return <p key={i}>{lines.join(" ")}</p>;
      })}
    </>
  );
}

/* --------------------------- speech input --------------------------- */

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

function getSpeechRecognition(): (new () => SpeechRec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/* ============================== component ============================== */

export default function ChatApp({ demo }: { demo: boolean }) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<Status | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [endStep, setEndStep] = useState<null | "ask" | "rate">(null);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recRef = useRef<SpeechRec | null>(null);

  const activeSession = sessions.find((s) => s.id === activeId) ?? null;
  const crisis = messages.some((m) => m.is_crisis);

  /* ------------------------------ data ------------------------------ */

  const loadSessions = useCallback(async () => {
    const res = await fetch("/api/sessions", { cache: "no-store" });
    if (!res.ok) {
      setError(res.status === 401 ? "Your sign-in has expired. Refresh the page to sign in again." : "Couldn't load your conversations.");
      return;
    }
    const data = await res.json();
    setSessions(data.sessions);
    setStatus(data.status);
  }, []);

  useEffect(() => {
    loadSessions();
    setVoiceSupported(Boolean(getSpeechRecognition()));
  }, [loadSessions]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const openSession = async (id: string) => {
    setSidebarOpen(false);
    setError(null);
    setNotice(null);
    setEndStep(null);
    if (id === activeId) return;
    setActiveId(id);
    setLoadingSession(true);
    setMessages([]);
    const res = await fetch(`/api/sessions/${id}`, { cache: "no-store" });
    setLoadingSession(false);
    if (!res.ok) {
      setError("Couldn't open that conversation.");
      return;
    }
    const data = await res.json();
    setMessages(data.messages);
  };

  const newChat = () => {
    setActiveId(null);
    setMessages([]);
    setError(null);
    setNotice(null);
    setEndStep(null);
    setSidebarOpen(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const deleteSession = async (id: string) => {
    await fetch(`/api/sessions/${id}`, { method: "DELETE" });
    setConfirmDelete(null);
    if (id === activeId) newChat();
    setSessions((s) => s.filter((x) => x.id !== id));
  };

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    setError(null);
    setNotice(null);
    setInput("");

    const temp: Message = {
      id: `temp-${Date.now()}`,
      session_id: activeId ?? "",
      role: "user",
      content,
      intent: null,
      sentiment: null,
      is_crisis: false,
      resources: null,
      source: null,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, temp]);
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: activeId, message: content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Saathi couldn't reply.");

      setMessages((m) => [
        ...m.map((x) =>
          x.id === temp.id
            ? { ...x, session_id: data.sessionId, intent: data.analysis.intent, sentiment: data.analysis.sentiment, is_crisis: data.analysis.safety === "crisis" }
            : x
        ),
        data.message,
      ]);
      if (data.notice) setNotice(data.notice);
      if (!activeId) setActiveId(data.sessionId);
      loadSessions();
    } catch (e) {
      setMessages((m) => m.filter((x) => x.id !== temp.id));
      setInput(content);
      setError(`${(e as Error).message} Your message is back in the box, so you can send it again.`);
    } finally {
      setSending(false);
    }
  };

  const endConversation = async () => {
    if (!activeId) return;
    const res = await fetch(`/api/sessions/${activeId}/end`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ satisfied: true, rating: rating || null, feedback: feedback.trim() || null }),
    });
    if (res.ok) {
      const { session } = await res.json();
      setSessions((list) => list.map((s) => (s.id === session.id ? session : s)));
    }
    setEndStep(null);
    setRating(0);
    setFeedback("");
  };

  /* ------------------------------ voice ------------------------------ */

  const toggleVoice = () => {
    const SR = getSpeechRecognition();
    if (!SR) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new SR();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const said = Array.from(e.results).map((r) => r[0].transcript).join(" ");
      setInput((cur) => (cur ? cur + " " : "") + said);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  /* ------------------------------ render ------------------------------ */

  return (
    <div className={`chat-shell${sidebarOpen ? " sidebar-open" : ""}`}>
      {/* ------------------------- sidebar ------------------------- */}
      <aside className="chat-sidebar" aria-label="Your conversations">
        <div className="sidebar-top">
          <Link href="/" className="brand">
            <Logo />
            <span>Saathi</span>
          </Link>
          {!demo && <UserButton />}
        </div>

        <button type="button" className="btn btn-primary btn-block" onClick={newChat}>
          New conversation
        </button>

        <nav className="session-list">
          {sessions.length === 0 && <p className="muted small">Your conversations will be saved here.</p>}
          {sessions.map((s) => (
            <div key={s.id} className={`session-item${s.id === activeId ? " active" : ""}`}>
              {confirmDelete === s.id ? (
                <div className="session-confirm">
                  <span>Delete this conversation?</span>
                  <button type="button" className="link-btn danger" onClick={() => deleteSession(s.id)}>Delete</button>
                  <button type="button" className="link-btn" onClick={() => setConfirmDelete(null)}>Cancel</button>
                </div>
              ) : (
                <>
                  <button type="button" className="session-open" onClick={() => openSession(s.id)}>
                    <span className="session-title">{s.title}</span>
                    <span className="session-meta">
                      {formatDay(s.updated_at)}
                      {s.status === "ended" && <span className="tag">Ended{s.rating ? `, ${s.rating}/5` : ""}</span>}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn session-delete"
                    aria-label={`Delete conversation: ${s.title}`}
                    onClick={() => setConfirmDelete(s.id)}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
                  </button>
                </>
              )}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <Link href="/resources" className="sidebar-link">Self-care resources</Link>
          {status && (
            <p className="system-status">
              <span className={`dot ${status.ai === "gemini" ? "dot-on" : "dot-off"}`} />
              {status.ai === "gemini" ? "AI: Google Gemini" : "AI: offline NLP mode"}
              <br />
              <span className="dot dot-on" />
              {status.database === "neon" ? "Database: Neon PostgreSQL" : "Database: local file"}
              {demo && (
                <>
                  <br />
                  <span className="dot dot-off" />
                  Demo mode (login off)
                </>
              )}
            </p>
          )}
        </div>
      </aside>
      <div className="sidebar-scrim" onClick={() => setSidebarOpen(false)} aria-hidden="true" />

      {/* -------------------------- main -------------------------- */}
      <main className="chat-main">
        <header className="chat-header">
          <button type="button" className="icon-btn menu-btn" aria-label="Show conversations" onClick={() => setSidebarOpen(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <h1 className="chat-title">{activeSession?.title ?? "New conversation"}</h1>
          {activeSession && activeSession.status === "active" && messages.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEndStep("ask")}>
              End conversation
            </button>
          )}
        </header>

        {crisis && (
          <div className="crisis-banner" role="alert">
            <strong>You don&apos;t have to go through this alone.</strong>
            <span>
              Call Tele-MANAS on <a href="tel:14416">14416</a> (free, 24x7) or emergency services on <a href="tel:112">112</a>.
            </span>
          </div>
        )}

        <div className="chat-scroll" ref={scrollRef}>
          <div className="chat-column">
            {!activeId && messages.length === 0 && (
              <div className="empty-state">
                <div className="empty-logo"><Logo size={56} /></div>
                <h2>Hi, I&apos;m Saathi.</h2>
                <p>
                  What&apos;s on your mind today? You can tell me about stress, studies, sleep, friendships or anything else.
                  I&apos;m an AI, so I can&apos;t replace a counsellor, but I can listen and help you find a next step.
                </p>
                <div className="suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}

            {loadingSession && <p className="muted center">Opening conversation...</p>}

            {messages.map((m) => (
              <div key={m.id} className={`msg msg-${m.role}${m.is_crisis && m.role === "bot" ? " msg-crisis" : ""}`}>
                {m.role === "bot" && <div className="msg-avatar"><Logo size={22} /></div>}
                <div className="msg-body">
                  <div className="bubble"><RichText text={m.content} /></div>

                  {m.role === "bot" && (
                    <div className="msg-meta" aria-label="How Saathi understood your message">
                      {m.intent && <span className="meta-chip">Topic: {INTENT_LABELS[m.intent as Intent] ?? m.intent}</span>}
                      {sentimentWord(m.sentiment) && <span className="meta-chip">{sentimentWord(m.sentiment)}</span>}
                      {m.source && <span className={`meta-chip src-${m.source}`}>{SOURCE_LABEL[m.source] ?? m.source}</span>}
                    </div>
                  )}

                  {m.role === "bot" && m.resources && m.resources.length > 0 && (
                    <div className="msg-resources">
                      {m.resources.map((r) => <ResourceCard key={r.id} resource={r} compact />)}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="msg msg-bot">
                <div className="msg-avatar"><Logo size={22} /></div>
                <div className="msg-body">
                  <div className="bubble typing" aria-label="Saathi is typing"><span /><span /><span /></div>
                </div>
              </div>
            )}

            {activeSession?.status === "ended" && (
              <div className="ended-note">
                <p>
                  You ended this conversation{activeSession.rating ? ` and rated it ${activeSession.rating}/5` : ""}. Send a
                  message to pick it up again, or start a new one.
                </p>
                <button type="button" className="btn btn-ghost btn-sm" onClick={newChat}>New conversation</button>
              </div>
            )}
          </div>
        </div>

        <div className="composer-wrap">
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-notice">{notice}</p>}
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <label htmlFor="msg" className="sr-only">Message Saathi</label>
            <textarea
              id="msg"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={listening ? "Listening..." : "Type how you're feeling..."}
              rows={1}
              maxLength={2000}
            />
            {voiceSupported && (
              <button
                type="button"
                className={`icon-btn mic-btn${listening ? " live" : ""}`}
                onClick={toggleVoice}
                aria-label={listening ? "Stop voice input" : "Speak your message"}
                aria-pressed={listening}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              </button>
            )}
            <button type="submit" className="btn btn-primary send-btn" disabled={!input.trim() || sending}>
              Send
            </button>
          </form>
          <p className="composer-hint">
            Saathi is an AI and can make mistakes. In an emergency call <a href="tel:112">112</a>.
          </p>
        </div>
      </main>

      {/* --------------------- end-conversation dialog --------------------- */}
      {endStep && (
        <div className="modal-scrim" role="presentation" onClick={() => setEndStep(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="end-title" onClick={(e) => e.stopPropagation()}>
            {endStep === "ask" ? (
              <>
                <h2 id="end-title">Did this conversation help?</h2>
                <p>If you&apos;d like to keep talking, that&apos;s completely fine.</p>
                <div className="modal-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => { setEndStep(null); inputRef.current?.focus(); }}>
                    Not yet, keep talking
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => setEndStep("rate")}>
                    Yes, I&apos;m done for now
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 id="end-title">How was talking to Saathi?</h2>
                <div className="stars" role="radiogroup" aria-label="Rating out of 5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} out of 5`}
                      className={`star${n <= rating ? " on" : ""}`}
                      onClick={() => setRating(n)}
                    >
                      <svg width="28" height="28" viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
                    </button>
                  ))}
                </div>
                <label className="field">
                  <span>Anything we could do better? (optional)</span>
                  <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} maxLength={1000} />
                </label>
                <div className="modal-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setEndStep(null)}>Cancel</button>
                  <button type="button" className="btn btn-primary" onClick={endConversation}>End conversation</button>
                </div>
                <p className="muted small">
                  Take care. If you need someone to talk to later, {HELPLINES[0].title} is free on {HELPLINES[0].phone}.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

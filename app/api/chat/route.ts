/**
 * POST /api/chat
 *
 * The main chatbot pipeline, step by step as in the architecture diagram:
 *   1. Authenticate the user (Clerk) and save them to the database
 *   2. Pre-process the message (intent, sentiment) + safety & content filtering
 *   3. Store the user's message (chat history management)
 *   4. Generate a supportive response (Gemini, with offline fallback)
 *   5. Fetch relevant resources (articles, tips, exercises, helplines)
 *   6. Save the bot reply to the database and return the final response
 */
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { analyse } from "@/lib/nlp";
import { checkSafety, sanitiseInput, CRISIS_RESPONSE, MEDICAL_NOTE } from "@/lib/safety";
import { generateWithGemini, geminiConfigured } from "@/lib/gemini";
import { offlineReply } from "@/lib/fallback";
import { getResourcesFor } from "@/lib/resources";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  // 1. Authentication
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ error: "Please sign in to chat." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const message = sanitiseInput(String(body?.message ?? ""));
  if (!message) return NextResponse.json({ error: "Message is empty." }, { status: 400 });

  const store = getStore();

  // 2. Pre-processing + safety filter
  const analysis = analyse(message);
  const safety = checkSafety(message);
  const isCrisis = safety.level === "crisis";

  // 3. Session + chat history
  let sessionId: string | undefined = body?.sessionId || undefined;
  if (sessionId) {
    const s = await store.getSession(userId, sessionId);
    if (!s) sessionId = undefined;
    else if (s.status === "ended") await store.reopenSession(userId, sessionId);
  }
  if (!sessionId) {
    const title = message.length > 48 ? message.slice(0, 45).trimEnd() + "..." : message;
    sessionId = (await store.createSession(userId, title)).id;
  }

  const history = (await store.getMessages(sessionId, 12)).map((m) => ({ role: m.role, content: m.content }));

  await store.addMessage({
    sessionId,
    role: "user",
    content: message,
    intent: analysis.intent,
    sentiment: analysis.sentiment,
    isCrisis,
  });

  // 4. Generate response
  let reply: string;
  let source: "gemini" | "offline" | "safety";
  let model: string | null = null;
  let notice: string | null = null;

  if (isCrisis) {
    reply = CRISIS_RESPONSE;
    source = "safety";
  } else {
    try {
      const out = await generateWithGemini(
        history,
        message,
        analysis,
        safety.level === "medical" ? MEDICAL_NOTE : undefined
      );
      reply = out.text;
      model = out.model;
      source = "gemini";
    } catch (e) {
      reply = offlineReply(analysis, { medical: safety.level === "medical", turn: history.length });
      source = "offline";
      notice = geminiConfigured()
        ? "Gemini could not be reached, so Saathi replied in offline mode."
        : null;
      if (geminiConfigured()) console.warn("[saathi] Gemini failed:", (e as Error).message);
    }
  }

  // 5. Resources
  const resources = getResourcesFor(analysis.intent, { crisis: isCrisis });

  // 6. Save + respond
  const saved = await store.addMessage({
    sessionId,
    role: "bot",
    content: reply,
    intent: analysis.intent,
    sentiment: analysis.sentiment,
    isCrisis,
    resources,
    source,
  });

  return NextResponse.json({
    sessionId,
    message: saved,
    analysis: {
      intent: analysis.intent,
      confidence: analysis.confidence,
      sentiment: analysis.sentiment,
      sentimentLabel: analysis.sentimentLabel,
      keywords: analysis.keywords,
      safety: safety.level,
    },
    model,
    notice,
  });
}

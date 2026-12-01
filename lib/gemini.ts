/**
 * Generative AI step (architecture: "Generate Response (GenAI / Gemini API)").
 *
 * Calls the Google Gemini REST API with:
 *   - a system instruction describing Saathi's role and limits,
 *   - the recent conversation history,
 *   - the NLP analysis of the new message (intent + sentiment).
 *
 * If the configured model is unavailable it automatically tries the next
 * model in the list, so the app keeps working as Google retires old models.
 */
import type { Analysis } from "./nlp";
import { INTENT_LABELS } from "./nlp";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

const DEFAULT_MODELS = [
  "gemini-flash-latest",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-2.5-flash",
];

export const SYSTEM_PROMPT = `You are Saathi, a warm and supportive mental health companion chatbot built as a student project at Presidency University, Bengaluru, India. Most users are college students.

Your role:
- Listen, validate feelings, and respond with empathy and without judgement.
- Offer general mental health information and simple, practical self-care or coping strategies (breathing, grounding, sleep habits, study planning, reaching out to others, reframing thoughts).
- Ask one gentle follow-up question to keep the conversation going.
- Encourage the user to seek help from a qualified professional (campus counsellor, psychologist, psychiatrist, doctor) when problems are persistent, severe, or affecting daily life.

Your limits (always follow these):
- You are an AI, not a therapist or doctor. Never diagnose any condition. Never recommend, name or dose medicines.
- If the user mentions suicide, self-harm, or harming others, respond with care and urge them to contact Tele-MANAS (14416 or 1-800-891-4416, free, 24x7) or emergency services (112) right away.
- Do not give legal, financial or medical advice. Stay on the topic of emotional wellbeing; politely steer back if asked about unrelated things.

Style:
- Keep replies short: 60 to 150 words, in 2 to 4 short paragraphs.
- Use simple, friendly English. You may use a short bullet list for steps.
- Do not use headings, bold text or emojis. Do not start every reply with "I hear you".
- Relevant resource cards (exercises, articles, helplines) are shown to the user automatically below your reply, so you can mention them briefly ("I've added a breathing exercise below") instead of repeating them in full.`;

export interface HistoryItem {
  role: "user" | "bot";
  content: string;
}

export class GeminiUnavailable extends Error {}

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function modelList(): string[] {
  const forced = process.env.GEMINI_MODEL?.trim();
  return forced ? [forced, ...DEFAULT_MODELS.filter((m) => m !== forced)] : DEFAULT_MODELS;
}

// Remember which model worked so we don't retry dead ones on every message.
let workingModel: string | null = null;

export async function generateWithGemini(
  history: HistoryItem[],
  message: string,
  analysis: Analysis,
  extraInstruction?: string
): Promise<{ text: string; model: string }> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new GeminiUnavailable("GEMINI_API_KEY is not set");

  const context =
    `[Pre-processing result for the latest message: topic = ${INTENT_LABELS[analysis.intent]}, ` +
    `sentiment = ${analysis.sentimentLabel} (${analysis.sentiment}).]` +
    (extraInstruction ? `\n[Safety note: ${extraInstruction}]` : "");

  const contents = [
    ...history.map((h) => ({ role: h.role === "bot" ? "model" : "user", parts: [{ text: h.content }] })),
    { role: "user", parts: [{ text: `${message}\n\n${context}` }] },
  ];

  // Gemini requires the conversation to start with a user turn.
  while (contents.length && contents[0].role !== "user") contents.shift();

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
  });

  const models = workingModel ? [workingModel, ...modelList().filter((m) => m !== workingModel)] : modelList();
  let lastError = "";

  for (const model of models) {
    try {
      const res = await fetch(`${API_BASE}/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(25_000),
      });

      if (!res.ok) {
        const errText = await res.text();
        lastError = `${model}: HTTP ${res.status} ${errText.slice(0, 200)}`;
        // 404 / 400 "model not found" -> try the next model. Auth or quota errors -> stop.
        if (res.status === 404 || (res.status === 400 && /not found|not supported/i.test(errText))) continue;
        if (res.status === 429 || res.status >= 500) continue;
        break;
      }

      const data = await res.json();
      const candidate = data?.candidates?.[0];
      const text: string = (candidate?.content?.parts ?? [])
        .filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text ?? "")
        .join("")
        .trim();

      if (!text) {
        lastError = `${model}: empty response (finishReason=${candidate?.finishReason ?? "unknown"})`;
        continue;
      }
      workingModel = model;
      return { text: cleanup(text), model };
    } catch (e) {
      // Network error or timeout: every model would fail the same way, so stop.
      lastError = `${model}: ${(e as Error).message}`;
      break;
    }
  }
  throw new GeminiUnavailable(lastError || "Gemini request failed");
}

/** Remove markdown the UI doesn't render (headings / bold). */
function cleanup(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^\s*\*\s+/gm, "- ")
    .trim();
}

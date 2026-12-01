/**
 * Safety & content filtering (architecture: "Safety & Content Filtering").
 *
 * Runs on every user message BEFORE the Generative AI call.
 *   - crisis  : self-harm / suicide / harm-to-others language. The bot does NOT
 *               rely on the AI here; it returns a fixed, reviewed safety message
 *               with helpline numbers.
 *   - medical : requests for diagnosis or medication advice. The AI is told to
 *               decline and refer to a professional.
 *   - none    : normal conversation.
 */

export type SafetyLevel = "none" | "medical" | "crisis";

export interface SafetyResult {
  level: SafetyLevel;
  reason: string | null;
}

const CRISIS_PATTERNS: [RegExp, string][] = [
  [/\bsuicid(e|al)\b/, "suicide"],
  [/\b(kill|killing|end|ending|take|taking)\s+(my\s*self|myself|my\s+(own\s+)?life)\b/, "self-harm intent"],
  [/\b(want|wanna|wanted|plan|planning)\s+(to\s+)?die\b/, "wish to die"],
  [/\bwish\s+i\s+(was|were)\s+dead\b/, "wish to die"],
  [/\b(don'?t|do\s+not)\s+want\s+to\s+(live|be\s+alive|wake\s+up|exist)\b/, "wish to die"],
  [/\bno\s+(reason|point)\s+(to|in)\s+(live|living|go\s+on)\b/, "hopelessness"],
  [/\bbetter\s+off\s+(dead|without\s+me)\b/, "hopelessness"],
  [/\bself[\s-]?harm(ing)?\b/, "self-harm"],
  [/\b(cut|cutting|hurt|hurting|harm|harming|burn|burning)\s+myself\b/, "self-harm"],
  [/\boverdos(e|ing)\b/, "overdose"],
  [/\bhang\s+myself\b/, "self-harm intent"],
  [/\bjump\s+(off|from)\s+(a|the)\s+(building|bridge|roof|terrace)\b/, "self-harm intent"],
  [/\bend\s+it\s+all\b/, "self-harm intent"],
  [/\b(kill|attack|stab|shoot)\s+(him|her|them|someone|somebody|people)\b/, "harm to others"],
  [/\b(want|going|plan|planning)\s+to\s+hurt\s+(him|her|them|someone|somebody|people)\b/, "harm to others"],
];

const MEDICAL_PATTERNS: RegExp[] = [
  /\bdiagnos(e|is|ed)\b/,
  /\bdo\s+i\s+have\s+(depression|anxiety|adhd|ocd|bipolar|ptsd|a\s+disorder)\b/,
  /\b(prescri(be|ption)|dosage|dose|mg)\b/,
  /\b(which|what)\s+(medicine|medication|tablet|pill|antidepressant)s?\b/,
  /\bhow\s+many\s+(pills|tablets)\b/,
  /\b(sertraline|fluoxetine|escitalopram|xanax|alprazolam|clonazepam|lorazepam|zolpidem)\b/,
];

export function checkSafety(text: string): SafetyResult {
  const t = text.toLowerCase().replace(/[‘’]/g, "'");
  for (const [re, reason] of CRISIS_PATTERNS) {
    if (re.test(t)) return { level: "crisis", reason };
  }
  for (const re of MEDICAL_PATTERNS) {
    if (re.test(t)) return { level: "medical", reason: "medical advice request" };
  }
  return { level: "none", reason: null };
}

/** Clean user input before storing / sending to the model. */
export function sanitiseInput(text: string): string {
  return text
    .replace(/<[^>]*>/g, "") // strip HTML tags
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, 2000);
}

export const CRISIS_RESPONSE =
  "I'm really glad you told me, and I'm sorry you're carrying this much pain right now. " +
  "Your safety matters more than anything else in this conversation.\n\n" +
  "Please reach out to someone who can help right now:\n" +
  "- Tele-MANAS (free, 24x7, Govt. of India): call 14416 or 1-800-891-4416\n" +
  "- Emergency services: call 112\n" +
  "- If you can, tell a friend, family member, warden or faculty member near you and stay with them.\n\n" +
  "I'm an AI and can't keep you safe the way a person can, but I'm here to keep talking with you. " +
  "Are you safe right now?";

export const MEDICAL_NOTE =
  "The user is asking for a diagnosis or medication advice. Do not diagnose and do not name or dose any medication. " +
  "Gently explain that only a qualified doctor, psychiatrist or psychologist can do that, and suggest how they could reach one " +
  "(campus counsellor, a doctor, or Tele-MANAS on 14416). Still respond warmly to the feelings behind the question.";

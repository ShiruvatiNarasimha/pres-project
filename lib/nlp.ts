/**
 * Pre-processing step of the pipeline (architecture: "Preprocess User Input").
 *
 * A light-weight, explainable NLP module that runs before the Generative AI
 * call. It detects:
 *   - intent     : which mental-health topic the message is about
 *   - sentiment  : a score from -1 (very negative) to +1 (very positive)
 *   - keywords   : the words that triggered the decision (for transparency)
 *
 * The result is passed to Gemini as context, used to choose resources, and
 * used by the offline fallback when Gemini is unavailable.
 */

export type Intent =
  | "greeting"
  | "stress"
  | "anxiety"
  | "low_mood"
  | "loneliness"
  | "sleep"
  | "academic"
  | "relationships"
  | "anger"
  | "self_esteem"
  | "grief"
  | "self_care"
  | "gratitude"
  | "goodbye"
  | "general";

export const INTENT_LABELS: Record<Intent, string> = {
  greeting: "Greeting",
  stress: "Stress",
  anxiety: "Anxiety",
  low_mood: "Low mood",
  loneliness: "Loneliness",
  sleep: "Sleep",
  academic: "Studies & exams",
  relationships: "Relationships",
  anger: "Anger",
  self_esteem: "Self-esteem",
  grief: "Grief & loss",
  self_care: "Self-care",
  gratitude: "Thanks",
  goodbye: "Goodbye",
  general: "General",
};

/** keyword -> weight. Multi-word phrases are matched as substrings. */
const INTENT_KEYWORDS: Record<Exclude<Intent, "general">, Record<string, number>> = {
  greeting: { hi: 1, hello: 1, hey: 1, "good morning": 1.5, "good evening": 1.5, namaste: 1.5, "how are you": 1 },
  stress: {
    stress: 3, stressed: 3, stressful: 3, pressure: 2, overwhelmed: 3, overwhelming: 3, "too much": 1.5,
    burnout: 3, "burnt out": 3, "burned out": 3, exhausted: 2, tense: 2, deadline: 1.5, deadlines: 1.5, workload: 2,
  },
  anxiety: {
    anxiety: 3, anxious: 3, worried: 2.5, worry: 2.5, worrying: 2.5, nervous: 2.5, panic: 3, "panic attack": 4,
    scared: 2, afraid: 2, fear: 2, restless: 1.5, overthinking: 2.5, overthink: 2.5, "racing heart": 3, "cant breathe": 2,
    "can't breathe": 2, uneasy: 2,
  },
  low_mood: {
    sad: 3, depressed: 3, depression: 3, down: 1.5, unhappy: 2.5, hopeless: 3, empty: 2.5, numb: 2.5, crying: 2.5,
    cry: 2, miserable: 3, "feel low": 3, "feeling low": 3, unmotivated: 2, "no motivation": 2.5, worthless: 2, tired: 1,
    "dont feel like": 1.5, "don't feel like": 1.5, gloomy: 2.5, heartbroken: 2,
  },
  loneliness: {
    lonely: 3, alone: 2.5, loneliness: 3, isolated: 3, "no friends": 3, "no one": 2, nobody: 2, "left out": 2.5,
    homesick: 3, "miss home": 3, "miss my family": 3, ignored: 1.5, hostel: 1,
  },
  sleep: {
    sleep: 3, insomnia: 3, "cant sleep": 3.5, "can't sleep": 3.5, "cannot sleep": 3.5, awake: 2, nightmare: 2.5,
    nightmares: 2.5, "sleepless": 3, restless: 1, "up all night": 3, tired: 1, bedtime: 2,
  },
  academic: {
    exam: 3.5, exams: 3.5, test: 1.5, study: 2, studies: 2, studying: 2, marks: 2.5, grades: 2.5, cgpa: 3, gpa: 3,
    assignment: 2.5, assignments: 2.5, project: 1, viva: 3, backlog: 3, backlogs: 3, placement: 2.5, placements: 2.5,
    internship: 2, semester: 2, college: 1, procrastinate: 2.5, procrastinating: 2.5, focus: 1.5, concentrate: 2,
    fail: 2, failed: 2, failing: 2, result: 1.5, results: 1.5, review: 1,
  },
  relationships: {
    relationship: 3, breakup: 3.5, "broke up": 3.5, girlfriend: 2.5, boyfriend: 2.5, partner: 2, friend: 1.5,
    friends: 1.5, parents: 2, family: 1.5, fight: 2, argument: 2, toxic: 2.5, betrayed: 2.5, cheated: 2.5, crush: 2,
    roommate: 2,
  },
  anger: {
    angry: 3, anger: 3, furious: 3, frustrated: 2.5, frustration: 2.5, irritated: 2.5, annoyed: 2, rage: 3, mad: 2,
    "lose my temper": 3, "losing my temper": 3, hate: 1.5,
  },
  self_esteem: {
    "not good enough": 3.5, useless: 3, failure: 2.5, ugly: 2.5, stupid: 2, confidence: 2.5, "self esteem": 3,
    "self-esteem": 3, insecure: 3, compare: 2, comparing: 2, inferior: 3, "hate myself": 3, worthless: 2.5, loser: 2.5,
    imposter: 3,
  },
  grief: {
    died: 3, death: 3, passed: 1.5, "passed away": 3.5, loss: 2, lost: 1, grief: 3.5, grieving: 3.5, funeral: 3,
    miss: 1, mourning: 3,
  },
  self_care: {
    "self care": 3, "self-care": 3, relax: 2.5, relaxation: 2.5, breathing: 3, breathe: 2, meditate: 3, meditation: 3,
    mindfulness: 3, exercise: 1.5, tips: 1.5, "calm down": 2.5, routine: 1.5, "feel better": 2, healthy: 1.5, habit: 1.5,
  },
  gratitude: { thanks: 3, "thank you": 3, thankyou: 3, helpful: 2, "that helps": 2.5, "feel better now": 2.5 },
  goodbye: { bye: 3, goodbye: 3, "good night": 2.5, "see you": 2.5, "talk later": 2.5 },
};

/* --------------------------- sentiment lexicon --------------------------- */

const POSITIVE: Record<string, number> = {
  good: 1, great: 2, happy: 2, glad: 1.5, better: 1, calm: 1.5, relaxed: 1.5, excited: 2, hopeful: 2, okay: 0.5,
  ok: 0.5, fine: 0.5, love: 1.5, grateful: 2, thankful: 2, thanks: 1, proud: 2, peaceful: 2, confident: 1.5,
  motivated: 1.5, enjoy: 1.5, enjoyed: 1.5, nice: 1, awesome: 2, helpful: 1.5, relieved: 2, wonderful: 2,
};

const NEGATIVE: Record<string, number> = {
  sad: -2, bad: -1.5, terrible: -2.5, awful: -2.5, horrible: -2.5, stressed: -2, stress: -1.5, anxious: -2,
  worried: -1.5, scared: -1.5, afraid: -1.5, lonely: -2, alone: -1, depressed: -2.5, hopeless: -3, worthless: -3,
  useless: -2.5, angry: -2, frustrated: -1.5, tired: -1, exhausted: -2, overwhelmed: -2, hate: -2, cry: -1.5,
  crying: -1.5, hurt: -2, pain: -2, panic: -2, fail: -1.5, failed: -2, failure: -2, empty: -2, numb: -1.5,
  miserable: -3, upset: -2, nervous: -1.5, lost: -1, broken: -2.5, insecure: -1.5, ugly: -1.5, stupid: -1.5,
  die: -3, dead: -2, suicide: -3, kill: -3, unhappy: -2, gloomy: -2, irritated: -1.5, furious: -2.5,
};

const NEGATIONS = new Set(["not", "no", "never", "dont", "don't", "isnt", "isn't", "cant", "can't", "wasnt", "wasn't", "hardly", "nothing"]);
const INTENSIFIERS: Record<string, number> = { very: 1.5, really: 1.4, so: 1.3, extremely: 1.8, too: 1.3, super: 1.5, totally: 1.4 };

export interface Analysis {
  intent: Intent;
  confidence: number; // 0..1
  sentiment: number; // -1..1
  sentimentLabel: "negative" | "neutral" | "positive";
  keywords: string[];
  scores: Partial<Record<Intent, number>>;
}

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return normalise(text).split(" ").filter(Boolean);
}

function matchesKeyword(norm: string, tokens: Set<string>, kw: string): boolean {
  if (kw.includes(" ") || kw.includes("-") || kw.includes("'")) {
    return (" " + norm + " ").includes(" " + kw + " ") || norm.includes(kw);
  }
  return tokens.has(kw);
}

export function scoreSentiment(text: string): number {
  const tokens = tokenize(text);
  let total = 0;
  let hits = 0;
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    let v = POSITIVE[w] ?? NEGATIVE[w];
    if (v === undefined) continue;
    const prev = tokens[i - 1];
    const prev2 = tokens[i - 2];
    if (prev && INTENSIFIERS[prev]) v *= INTENSIFIERS[prev];
    if ((prev && NEGATIONS.has(prev)) || (prev2 && NEGATIONS.has(prev2))) v *= -0.6;
    total += v;
    hits++;
  }
  if (hits === 0) return 0;
  // squash into -1..1
  const raw = total / Math.max(3, hits + 1);
  return Math.max(-1, Math.min(1, Number(raw.toFixed(2))));
}

export function analyse(text: string): Analysis {
  const norm = normalise(text);
  const tokens = new Set(norm.split(" "));
  const scores: Partial<Record<Intent, number>> = {};
  const keywords: string[] = [];

  for (const [intent, words] of Object.entries(INTENT_KEYWORDS) as [Intent, Record<string, number>][]) {
    let s = 0;
    for (const [kw, weight] of Object.entries(words)) {
      if (matchesKeyword(norm, tokens, kw)) {
        s += weight;
        keywords.push(kw);
      }
    }
    if (s > 0) scores[intent] = s;
  }

  // Greetings / thanks / goodbye only win if nothing more meaningful is present.
  const social: Intent[] = ["greeting", "gratitude", "goodbye"];
  const ranked = (Object.entries(scores) as [Intent, number][]).sort((a, b) => b[1] - a[1]);
  const meaningful = ranked.filter(([i]) => !social.includes(i));

  let intent: Intent = "general";
  let top = 0;
  if (meaningful.length && meaningful[0][1] >= 1.5) {
    [intent, top] = meaningful[0];
  } else if (ranked.length) {
    [intent, top] = ranked[0];
  }

  const total = ranked.reduce((acc, [, v]) => acc + v, 0) || 1;
  const confidence = intent === "general" ? 0 : Number(Math.min(1, (top / total) * Math.min(1, top / 3)).toFixed(2));

  const sentiment = scoreSentiment(text);
  const sentimentLabel = sentiment <= -0.15 ? "negative" : sentiment >= 0.15 ? "positive" : "neutral";

  return { intent, confidence, sentiment, sentimentLabel, keywords: Array.from(new Set(keywords)).slice(0, 8), scores };
}

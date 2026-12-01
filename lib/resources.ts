/**
 * Mental-health resource library (architecture: "Fetch Relevant Resources").
 * Articles, tips, guided exercises and helplines, tagged by intent so the
 * chatbot can attach the most relevant ones to each reply.
 */
import type { Intent } from "./nlp";

export type ResourceType = "exercise" | "tip" | "article" | "helpline";

export interface Resource {
  id: string;
  type: ResourceType;
  title: string;
  description: string;
  url?: string;
  phone?: string;
  hours?: string;
  steps?: string[];
  tags: Intent[];
}

export const RESOURCES: Resource[] = [
  /* ---------------------------- exercises ---------------------------- */
  {
    id: "box-breathing",
    type: "exercise",
    title: "Box breathing",
    description: "A 2-minute breathing pattern that slows your heart rate and calms the body.",
    steps: [
      "Breathe in through your nose for 4 seconds.",
      "Hold your breath for 4 seconds.",
      "Breathe out slowly through your mouth for 4 seconds.",
      "Hold again for 4 seconds.",
      "Repeat 4 to 6 times.",
    ],
    tags: ["stress", "anxiety", "anger", "self_care", "sleep", "academic"],
  },
  {
    id: "grounding-54321",
    type: "exercise",
    title: "5-4-3-2-1 grounding",
    description: "Brings your attention back to the present when thoughts are racing or panic rises.",
    steps: [
      "Name 5 things you can see.",
      "Name 4 things you can touch.",
      "Name 3 things you can hear.",
      "Name 2 things you can smell.",
      "Name 1 thing you can taste.",
    ],
    tags: ["anxiety", "stress", "anger"],
  },
  {
    id: "muscle-relaxation",
    type: "exercise",
    title: "Progressive muscle relaxation",
    description: "Tense and release each muscle group to let go of physical tension.",
    steps: [
      "Sit or lie down comfortably and close your eyes.",
      "Starting with your feet, tense the muscles for 5 seconds.",
      "Release and notice the difference for 10 seconds.",
      "Move up: legs, stomach, hands, arms, shoulders, face.",
      "Finish with three slow breaths.",
    ],
    tags: ["stress", "sleep", "anxiety", "self_care"],
  },
  {
    id: "thought-reframe",
    type: "exercise",
    title: "Reframe a harsh thought",
    description: "A simple CBT technique for questioning thoughts like \"I'm not good enough\".",
    steps: [
      "Write down the thought exactly as it appears.",
      "Ask: what is the evidence for it, and against it?",
      "Ask: what would I say to a friend who thought this?",
      "Write a kinder, more balanced version of the thought.",
    ],
    tags: ["self_esteem", "low_mood", "anxiety", "academic"],
  },
  {
    id: "self-compassion",
    type: "exercise",
    title: "Self-compassion pause",
    description: "Three sentences to say to yourself when you are being self-critical.",
    steps: [
      "\"This is a hard moment.\"",
      "\"Struggling is part of being human; others feel this too.\"",
      "\"May I be kind to myself right now.\"",
      "Place a hand on your chest and take two slow breaths.",
    ],
    tags: ["self_esteem", "low_mood", "grief", "loneliness"],
  },
  {
    id: "anger-cooldown",
    type: "exercise",
    title: "The 90-second cool-down",
    description: "Let the first wave of anger pass before you respond.",
    steps: [
      "Notice the anger and name it: \"I'm feeling angry.\"",
      "Step away from the situation if you can.",
      "Breathe out longer than you breathe in for 90 seconds.",
      "Then decide what you actually want to say or do.",
    ],
    tags: ["anger", "relationships"],
  },

  /* ------------------------------- tips ------------------------------ */
  {
    id: "study-plan",
    type: "tip",
    title: "Make exam prep feel smaller",
    description: "Break the syllabus into 25-minute focus blocks with 5-minute breaks (Pomodoro), and plan just today, not the whole week.",
    tags: ["academic", "stress"],
  },
  {
    id: "sleep-routine",
    type: "tip",
    title: "Wind-down routine",
    description: "Same sleep and wake time daily, screens away 30 minutes before bed, and get up if you can't sleep after 20 minutes.",
    tags: ["sleep"],
  },
  {
    id: "behavioural-activation",
    type: "tip",
    title: "One small, doable thing",
    description: "When mood is low, motivation often follows action. Pick one 10-minute activity: a short walk, a shower, or texting a friend.",
    tags: ["low_mood", "self_care"],
  },
  {
    id: "reach-out",
    type: "tip",
    title: "Reach out to one person",
    description: "Send a short message to someone you trust: \"Hey, been a rough week. Free to talk for a bit?\" Clubs and study groups also help.",
    tags: ["loneliness", "relationships", "grief", "low_mood"],
  },
  {
    id: "worry-time",
    type: "tip",
    title: "Schedule worry time",
    description: "Set 15 minutes a day to write down worries. When they pop up at other times, note them and save them for later.",
    tags: ["anxiety", "sleep", "stress"],
  },
  {
    id: "healthy-boundaries",
    type: "tip",
    title: "Use \"I\" statements",
    description: "In difficult conversations, say \"I feel ___ when ___, and I need ___\" instead of blaming. It keeps the talk calmer.",
    tags: ["relationships", "anger"],
  },

  /* ----------------------------- articles ---------------------------- */
  {
    id: "nhs-stress",
    type: "article",
    title: "Dealing with stress (NHS)",
    description: "Signs of stress and practical ways to manage it.",
    url: "https://www.nhs.uk/every-mind-matters/mental-health-issues/stress/",
    tags: ["stress", "academic"],
  },
  {
    id: "nhs-sleep",
    type: "article",
    title: "How to fall asleep faster and sleep better (NHS)",
    description: "Evidence-based habits for better sleep.",
    url: "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/",
    tags: ["sleep"],
  },
  {
    id: "nhs-cbt",
    type: "article",
    title: "Self-help CBT techniques (NHS)",
    description: "Simple CBT tools for managing unhelpful thoughts.",
    url: "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/",
    tags: ["anxiety", "self_esteem", "low_mood"],
  },
  {
    id: "nhs-loneliness",
    type: "article",
    title: "Coping with loneliness (NHS)",
    description: "Ways to feel more connected.",
    url: "https://www.nhs.uk/every-mind-matters/lifes-challenges/loneliness/",
    tags: ["loneliness"],
  },
  {
    id: "nhs-wellbeing",
    type: "article",
    title: "Mental wellbeing tips (NHS)",
    description: "Everyday habits that support good mental health.",
    url: "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/",
    tags: ["self_care", "general"],
  },
  {
    id: "nhs-active",
    type: "article",
    title: "Be active for your mental health (NHS)",
    description: "How movement lifts mood and reduces stress.",
    url: "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/be-active-for-your-mental-health/",
    tags: ["low_mood", "stress", "self_care"],
  },
  {
    id: "who-depression",
    type: "article",
    title: "Depression fact sheet (WHO)",
    description: "What depression is, its symptoms and treatment options.",
    url: "https://www.who.int/news-room/fact-sheets/detail/depression",
    tags: ["low_mood", "grief"],
  },
  {
    id: "who-anxiety",
    type: "article",
    title: "Anxiety disorders fact sheet (WHO)",
    description: "Understanding anxiety and when to seek help.",
    url: "https://www.who.int/news-room/fact-sheets/detail/anxiety-disorders",
    tags: ["anxiety"],
  },

  /* ----------------------------- helplines --------------------------- */
  {
    id: "tele-manas",
    type: "helpline",
    title: "Tele-MANAS",
    description: "Free mental health support from the Government of India, in many Indian languages.",
    phone: "14416",
    hours: "24x7, or 1-800-891-4416",
    url: "https://telemanas.mohfw.gov.in/",
    tags: [],
  },
  {
    id: "vandrevala",
    type: "helpline",
    title: "Vandrevala Foundation",
    description: "Free counselling by phone and WhatsApp.",
    phone: "+91 9999 666 555",
    hours: "24x7",
    tags: [],
  },
  {
    id: "emergency-112",
    type: "helpline",
    title: "Emergency services",
    description: "If you or someone else is in immediate danger.",
    phone: "112",
    hours: "24x7",
    tags: [],
  },
];

export const HELPLINES = RESOURCES.filter((r) => r.type === "helpline");

/** Pick up to `max` resources for an intent: one exercise/tip + one article where possible. */
export function getResourcesFor(intent: Intent, opts: { crisis?: boolean; max?: number } = {}): Resource[] {
  const max = opts.max ?? 3;
  if (opts.crisis) return HELPLINES;

  if (["greeting", "gratitude", "goodbye"].includes(intent)) return [];

  const tagged = RESOURCES.filter((r) => r.tags.includes(intent));
  // Resources whose primary tag is this intent come first (most specific).
  const practical = tagged
    .filter((r) => r.type === "exercise" || r.type === "tip")
    .sort((a, b) => Number(b.tags[0] === intent) - Number(a.tags[0] === intent));
  const reading = tagged.filter((r) => r.type === "article");

  const pick: Resource[] = [];
  if (practical[0]) pick.push(practical[0]);
  if (practical[1]) pick.push(practical[1]);
  if (reading[0]) pick.push(reading[0]);

  if (pick.length === 0) {
    pick.push(RESOURCES.find((r) => r.id === "box-breathing")!, RESOURCES.find((r) => r.id === "nhs-wellbeing")!);
  }

  // Low mood and grief: always surface a helpline as a gentle option.
  if (intent === "low_mood" || intent === "grief") {
    return [...pick.slice(0, max - 1), HELPLINES[0]];
  }
  return pick.slice(0, max);
}

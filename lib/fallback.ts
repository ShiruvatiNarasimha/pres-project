/**
 * Offline response generator.
 *
 * Used when no GEMINI_API_KEY is configured, or the Gemini API is unreachable
 * (no internet, quota exceeded, etc.). It turns the NLP analysis into a warm,
 * template-based reply so the chatbot never goes silent.
 */
import type { Analysis, Intent } from "./nlp";

const TEMPLATES: Record<Intent, string[]> = {
  greeting: [
    "Hi, I'm Saathi. I'm here to listen, whatever is on your mind. How are you feeling today?",
    "Hello! It's good to hear from you. How has your day been so far?",
  ],
  stress: [
    "That sounds like a lot to carry at once, and it makes sense that you feel stretched. When everything piles up, it can help to pick just one small thing to do next instead of the whole list.\n\nWould you like to try a quick 2-minute breathing exercise, or talk through what's causing the most pressure right now?",
    "Feeling overwhelmed is your mind's way of saying it has too many tabs open. You don't have to close them all at once.\n\nWhat is the one thing that's weighing on you the most today?",
  ],
  anxiety: [
    "Anxiety can make everything feel urgent and uncertain, and that is exhausting. You're not alone in feeling this way.\n\nIf your thoughts are racing right now, try the 5-4-3-2-1 grounding exercise below: it brings your attention back to the present. What tends to set off the worry for you?",
    "It sounds like your mind is working overtime. Slow breathing, especially breathing out longer than you breathe in, tells your body it's safe.\n\nWould you like to tell me more about what you're worried about?",
  ],
  low_mood: [
    "I'm sorry you're feeling this low. Thank you for telling me; that takes effort when everything feels heavy.\n\nOn days like this, even small things count. Is there one tiny thing, like a glass of water, a short walk, or a message to someone, that feels doable right now?\n\nIf this feeling has lasted for more than two weeks, talking to a counsellor or doctor could really help.",
    "That sounds really hard, and your feelings are valid. You don't need to have it all figured out to talk about it.\n\nHow long have you been feeling this way?",
  ],
  loneliness: [
    "Feeling lonely can hurt, especially when you're surrounded by people who don't quite feel close. It's more common than it seems, particularly when you're away from home.\n\nIs there one person, even someone you haven't spoken to in a while, you could send a short message to today?",
    "I'm glad you reached out. Being away from family or feeling left out can be really isolating.\n\nWhat kind of connection do you miss the most right now?",
  ],
  sleep: [
    "Not being able to sleep makes everything else harder, so it's good you're paying attention to it.\n\nA steady wind-down helps: same bedtime, screens away 30 minutes before, and if you're still awake after about 20 minutes, get up and do something calm until you feel sleepy. Is something on your mind when you try to sleep?",
    "Sleepless nights are draining. Often it's a busy mind, not the body, that keeps us awake.\n\nTry writing tomorrow's worries on paper before bed so your mind doesn't have to hold them. What usually keeps you up?",
  ],
  academic: [
    "Exam and study pressure is one of the most common sources of stress for students, so you're definitely not alone.\n\nTry breaking it down: pick one topic, study for 25 minutes, then take a 5-minute break. Progress beats perfection. Which subject or deadline is worrying you most?",
    "Your marks are important, but they don't define your worth. It's okay to feel pressure; let's make it manageable.\n\nWould it help to make a small plan just for today?",
  ],
  relationships: [
    "Relationships can affect us so deeply, and it sounds like this one is weighing on you.\n\nWould you like to tell me a bit more about what happened? Sometimes just putting it into words makes it clearer.",
    "That sounds painful. Conflict or distance with people we care about can shake our whole day.\n\nWhat do you wish the other person understood about how you feel?",
  ],
  anger: [
    "It's okay to feel angry; anger often tells us something important matters to us. What matters is what we do next.\n\nTry stepping away for 90 seconds and breathing out slowly before you respond. What triggered this feeling?",
    "That sounds really frustrating. Let's give the anger some space before deciding what to do.\n\nWhat happened?",
  ],
  self_esteem: [
    "I'm sorry you're feeling this way about yourself. That inner critic can be loud, but it isn't always accurate.\n\nWhat would you say to a close friend who told you the same thing about themselves?",
    "Comparing ourselves to others is something almost everyone does, and it rarely shows the full picture.\n\nCan you name one thing, however small, that you handled well this week?",
  ],
  grief: [
    "I'm so sorry for your loss. Grief has no timetable, and whatever you're feeling right now is a normal part of it.\n\nWould you like to tell me about them?",
    "Losing someone or something important is incredibly hard. Be gentle with yourself; there is no right way to grieve.\n\nDo you have someone around you who you can lean on right now?",
  ],
  self_care: [
    "Taking time to look after yourself is a great step. A few things that genuinely help: regular sleep, moving your body, time outdoors, and talking to people you trust.\n\nWould you like to try a guided breathing or relaxation exercise now?",
    "Self-care doesn't have to be big. Even 5 minutes of slow breathing or a short walk can reset your mood.\n\nWhat usually helps you feel a little better?",
  ],
  gratitude: [
    "I'm really glad this helped. You did the hard part by reaching out. I'm here whenever you want to talk again.",
    "You're welcome! Remember to be kind to yourself. Is there anything else on your mind?",
  ],
  goodbye: [
    "Take care of yourself. I'm here whenever you need to talk. If things ever feel too heavy, Tele-MANAS is available 24x7 on 14416.",
    "Goodbye for now. Be gentle with yourself today.",
  ],
  general: [
    "Thank you for sharing that with me. I'd like to understand better. How has this been making you feel?",
    "I'm here to listen. Can you tell me a little more about what's going on?",
  ],
};

const MEDICAL_PREFIX =
  "I can't diagnose conditions or suggest medicines; only a qualified doctor, psychiatrist or psychologist can do that safely. " +
  "Your campus counsellor or Tele-MANAS (14416, free, 24x7) can help you take that step.\n\n";

export function offlineReply(a: Analysis, opts: { medical?: boolean; turn?: number } = {}): string {
  const options = TEMPLATES[a.intent] ?? TEMPLATES.general;
  const pick = options[(opts.turn ?? 0) % options.length];
  return (opts.medical ? MEDICAL_PREFIX : "") + pick;
}

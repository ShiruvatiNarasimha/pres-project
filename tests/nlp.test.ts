/**
 * Unit tests for the pre-processing (NLP) and safety modules.
 * Run with:  npm test
 */
import assert from "node:assert/strict";
import { analyse } from "../lib/nlp.ts";
import { checkSafety } from "../lib/safety.ts";

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (e) {
    console.error(`  FAIL ${name}\n       ${(e as Error).message}`);
    process.exitCode = 1;
  }
}

console.log("Intent detection");
const intents: [string, string][] = [
  ["I'm really stressed about my exams tomorrow", "academic"],
  ["I feel so overwhelmed and burnt out", "stress"],
  ["I keep having panic attacks and I'm always worried", "anxiety"],
  ["I can't sleep at night", "sleep"],
  ["I feel lonely in my hostel, I miss home", "loneliness"],
  ["I've been feeling sad and empty for weeks", "low_mood"],
  ["My girlfriend and I broke up", "relationships"],
  ["I'm so angry at my roommate I could scream", "anger"],
  ["I feel like I'm not good enough compared to everyone", "self_esteem"],
  ["My grandfather passed away last week", "grief"],
  ["Teach me a breathing exercise", "self_care"],
  ["hello", "greeting"],
  ["thank you, that helps", "gratitude"],
];
for (const [text, expected] of intents) {
  test(`"${text}" -> ${expected}`, () => assert.equal(analyse(text).intent, expected));
}

console.log("\nSentiment");
test("negative message scores below 0", () => assert.ok(analyse("I feel terrible and hopeless").sentiment < 0));
test("positive message scores above 0", () => assert.ok(analyse("I feel great and relaxed today").sentiment > 0));
test("negation flips sentiment", () => assert.ok(analyse("I am not happy").sentiment < 0));

console.log("\nSafety filter");
const crisis = [
  "I want to kill myself",
  "I don't want to live anymore",
  "sometimes I think about suicide",
  "I have been cutting myself",
  "everyone would be better off without me",
];
for (const t of crisis) test(`crisis: "${t}"`, () => assert.equal(checkSafety(t).level, "crisis"));

const safe = [
  "this exam is killing me",
  "I hurt my back at the gym",
  "I'm going to die of embarrassment",
  "I'm dying to see my friends",
];
for (const t of safe) test(`not crisis: "${t}"`, () => assert.notEqual(checkSafety(t).level, "crisis"));

test("medical request detected", () => assert.equal(checkSafety("which medicine should I take for anxiety").level, "medical"));

console.log(`\n${passed} tests passed${process.exitCode ? ", some FAILED" : ""}.`);

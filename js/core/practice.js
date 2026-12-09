/* A practice session, question by question with immediate feedback:
 * { kind: 'practice', title, ids, index, orders, answers, review, created, stopped, wrongIds }.
 * orders[i] is the shuffled order of the option letters shown for question i; answers[i] is the chosen letter ('?' for
 * "don't know"). In review mode a question goes back in the queue until it is right twice in a row.
 * The functions change the session in place; the view saves it after each change. No page and no storage here. */
import { shuffle } from './util.js';

export const MAX_COUNT = 60; // largest custom number of questions
export const MAX_REVIEW_QUEUE = 400; // a review session never grows past this

/** @param {string[]} ids @param {string} title @param {boolean} [review] @param {number} [now] @returns {PracticeSession} */
export function newPractice(ids, title, review = false, now = Date.now()) {
  return { kind: 'practice', title, ids: ids.slice(), index: 0, orders: {}, answers: {}, review, created: now };
}
/** @param {PracticeSession} s */
export const isOpen = (s) => s.index < s.ids.length && !s.stopped;
/** @param {PracticeSession} s */
export const currentId = (s) => s.ids[s.index];
/** @param {PracticeSession} s */
export const isAnswered = (s) => s.answers[s.index] !== undefined;

// The option order of the current question is drawn the first time it is shown. Returns true when drawn now.
/** @param {PracticeSession} s @param {Question} q */
export function ensureOrder(s, q) {
  if (s.orders[s.index]) return false;
  s.orders[s.index] = shuffle(Object.keys(q.options));
  return true;
}

// Records the answer to the current question q and returns whether it is right; null if there is nothing to answer.
/** @param {PracticeSession} s @param {Question} q @param {Letter} letter @returns {boolean | null} */
export function answer(s, q, letter) {
  if (!isOpen(s) || isAnswered(s)) return null;
  s.answers[s.index] = letter;
  return letter === q.answer;
}

// Review mode: the current question goes again at the end of the queue if it is still to review and not queued yet.
/** @param {PracticeSession} s @param {boolean} stillToReview */
export function requeue(s, stillToReview) {
  const id = currentId(s);
  if (s.review && stillToReview && s.ids.indexOf(id, s.index + 1) < 0 && s.ids.length < MAX_REVIEW_QUEUE) s.ids.push(id);
}

/** @param {PracticeSession} s */
export function next(s) {
  if (!isAnswered(s)) return false;
  s.index++;
  return true;
}
/** @param {PracticeSession} s */
export function stop(s) { s.stopped = true; }

// The answers so far by position: right, wrong (wrong or "don't know"), and the ids of the wrong ones without repeats.
/** @param {PracticeSession} s @param {Record<string, Question>} byId */
export function outcome(s, byId) {
  const positions = Object.keys(s.answers).map(Number).sort((a, b) => a - b);
  const right = positions.filter((k) => s.answers[k] === byId[s.ids[k]].answer);
  const wrong = positions.filter((k) => s.answers[k] !== byId[s.ids[k]].answer);
  return { positions, right, wrong, wrongIds: Array.from(new Set(wrong.map((k) => s.ids[k]))) };
}

// How many questions the setup asks for: 10, 20, 30, or a custom whole number from 1 to MAX_COUNT; null if not valid.
/** @param {string} choice @param {string} custom @returns {number | null} */
export function parseCount(choice, custom) {
  if (choice !== 'custom') return Number(choice) || null;
  const n = Number(custom);
  return Number.isInteger(n) && n >= 1 && n <= MAX_COUNT ? n : null;
}

// "All units", "Unit 03" or "Units 02, 05".
/** @param {string[]} units @param {number} unitCount */
export function unitsTitle(units, unitCount) {
  if (units.length === unitCount) return 'All units';
  return units.length === 1 ? `Unit ${units[0]}` : `Units ${units.join(', ')}`;
}

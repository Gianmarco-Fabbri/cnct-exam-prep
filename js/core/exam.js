/* An exam simulation: { kind: 'exam', title, ids, index, orders, answers, doubts, start, duration, submitted, result }.
 * As in the real exam, answers can be changed or cleared until submission and the solutions appear only at the end.
 * The functions change the session in place; the view saves it after each change. No page and no storage here. */
import { shuffle } from './util.js';
import { score } from './rules.js';

export function newExam(questions, title, durationMin, now = Date.now()) {
  const orders = {};
  questions.forEach((q, k) => { orders[k] = shuffle(Object.keys(q.options)); });
  return { kind: 'exam', title, ids: questions.map((q) => q.id), index: 0, orders, answers: {}, doubts: {}, start: now,
    duration: durationMin, submitted: false };
}
export const isRunning = (s) => !s.submitted;
export const remainingMs = (s, now = Date.now()) => s.start + s.duration * 60000 - now;
export const answeredCount = (s) => Object.keys(s.answers).length;

// Choosing the option already chosen clears the answer.
export function choose(s, letter) {
  if (s.answers[s.index] === letter) delete s.answers[s.index];
  else s.answers[s.index] = letter;
}
export function clearAnswer(s) { delete s.answers[s.index]; }
export function toggleDoubt(s) { s.doubts[s.index] = !s.doubts[s.index]; }
export function move(s, k) {
  if (k < 0 || k >= s.ids.length) return false;
  s.index = k;
  return true;
}

// Ends the exam (auto: the time ran out): scores it and returns the record kept in the history.
export function finish(s, byId, format, auto, now = Date.now()) {
  const r = score(s.ids.map((id) => byId[id]), s.answers, format);
  const result = Object.assign(r, { durationSec: Math.min(s.duration * 60, Math.round((now - s.start) / 1000)), auto: !!auto });
  s.submitted = true;
  s.result = result;
  return { t: now, title: s.title, score: r.score, correct: r.correct, wrong: r.wrong, blank: r.blank,
    durationSec: result.durationSec, ids: s.ids.slice(), answers: s.ids.map((_, k) => s.answers[k] || null) };
}

// Per unit: questions, correct, wrong and blank answers.
export function byUnit(s, byId) {
  const out = {};
  s.ids.forEach((id, k) => {
    const q = byId[id], a = s.answers[k];
    const u = out[q.unit] || (out[q.unit] = { total: 0, correct: 0, wrong: 0, blank: 0 });
    u.total++;
    if (!a) u.blank++; else if (a === q.answer) u.correct++; else u.wrong++;
  });
  return out;
}

// The questions answered wrongly or left blank.
export const mistakes = (s, byId) => s.ids.filter((id, k) => s.answers[k] !== byId[id].answer);

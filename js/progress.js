/* Per-question progress: attempts, flags, the review rule and the statistics shown on the home page.
 * An attempt is [timestamp, 1 if correct else 0, mode], with mode 'practice', 'review' or 'exam'. */
import { store } from './store.js';
import { data } from './data.js';
import { needsReview as reviewRule } from './core/rules.js';

/** @param {string} id @returns {QuestionProgress} */
const record = (id) => store.state.questions[id] || (store.state.questions[id] = { attempts: [], flagged: false });
/** @param {string} id @returns {Attempt[]} */
const attempts = (id) => (store.state.questions[id] && store.state.questions[id].attempts) || [];
/** @param {string} id */
const isFlagged = (id) => !!(store.state.questions[id] && store.state.questions[id].flagged);

/** @param {string} id @param {boolean} correct @param {Attempt[2]} mode @param {boolean} [save] */
function addAttempt(id, correct, mode, save = true) {
  record(id).attempts.push([Date.now(), correct ? 1 : 0, mode]);
  if (save) store.save();
}
// A question answered wrongly stays in review until it has been answered correctly twice in a row.
/** @param {string} id */
const needsReview = (id) => reviewRule(attempts(id));
/** @param {string} id */
const lastCorrect = (id) => { const a = attempts(id); return a.length ? !!a[a.length - 1][1] : null; };
/** @param {string} id */
function toggleFlag(id) { const r = record(id); r.flagged = !r.flagged; store.save(); return r.flagged; }

// Per unit: questions, questions tried, questions right at the last attempt.
/** @returns {Record<string, { total: number, tried: number, correct: number }>} */
function unitStats() {
  /** @type {Record<string, { total: number, tried: number, correct: number }>} */
  const out = {};
  data.unitIds().forEach((u) => { out[u] = { total: 0, tried: 0, correct: 0 }; });
  data.active().forEach((q) => {
    const s = out[q.unit];
    s.total++;
    const last = lastCorrect(q.id);
    if (last !== null) { s.tried++; if (last) s.correct++; }
  });
  return out;
}
// Topics with at least 3 answers, weakest first.
/** @typedef {{ topic: string, unit: string, answers: number, correct: number }} TopicStats */
/** @param {number} n @returns {TopicStats[]} */
function weakestTopics(n) {
  /** @type {Record<string, TopicStats>} */
  const byTopic = {};
  data.active().forEach((q) => {
    const a = attempts(q.id);
    if (!a.length) return;
    const t = byTopic[q.topic] || (byTopic[q.topic] = { topic: q.topic, unit: q.unit, answers: 0, correct: 0 });
    a.forEach((x) => { t.answers++; t.correct += x[1]; });
  });
  return Object.values(byTopic).filter((t) => t.answers >= 3)
    .sort((a, b) => a.correct / a.answers - b.correct / b.answers || b.answers - a.answers).slice(0, n);
}

export { record, attempts, isFlagged, addAttempt, needsReview, lastCorrect, toggleFlag, unitStats, weakestTopics };

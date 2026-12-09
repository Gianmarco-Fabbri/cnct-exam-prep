/* The exam rules: topic weights of the random exam simulations, scoring, lab bonus and the review rule.
 * Plain functions over plain data, with no page and no storage: the unit tests run them in Node. */
import { shuffle } from './util.js';

// Lab questions (unit 10) count towards the unit the lab belongs to.
/** @type {Record<string, string>} */
export const LAB_UNIT = { 'Lab 1': '03', 'Lab 2': '04', 'Lab 3': '08', 'Lab 4': '08' };
/** @param {Question} q @returns {string} */
export const examUnit = (q) => (q.unit === '10' ? LAB_UNIT[q.topic.slice(0, 5)] || '10' : q.unit);

// 30 questions, 5 per CFU of the course guide. Whole quotas add up to 28; the 2 remaining slots go to two of the
// units whose quota ends in .5.
/** @type {Record<string, number>} */
export const BASE_QUOTAS = { '01': 6, '02': 3, '03': 6, '04': 3, '05': 2, cloud: 6, '07': 1, '09': 1 };
export const HALF_SLOT_UNITS = ['04', 'cloud', '07', '09'];
export const MAX_WEAK = 2;

// Quotas per unit for one exam; "cloud" (06 + 08) is split in half, with the odd slot drawn at random.
/** @returns {Record<string, number>} */
export function drawQuotas() {
  const quotas = Object.assign({}, BASE_QUOTAS);
  shuffle(HALF_SLOT_UNITS).slice(0, 2).forEach((u) => { quotas[u]++; });
  const cloud = quotas.cloud;
  delete quotas.cloud;
  quotas['06'] = Math.floor(cloud / 2) + (cloud % 2 && Math.random() < 0.5 ? 1 : 0);
  quotas['08'] = cloud - quotas['06'];
  return quotas;
}

// Interleaves the topics so that one exam does not pick three questions on the same topic.
/** @param {Question[]} pool @returns {Question[]} */
function roundRobin(pool) {
  /** @type {Map<string, Question[]>} */
  const groups = new Map();
  pool.forEach((q) => { const list = groups.get(q.topic); if (list) list.push(q); else groups.set(q.topic, [q]); });
  const lists = Array.from(groups.values());
  /** @type {Question[]} */
  const out = [];
  while (lists.some((l) => l.length)) lists.forEach((l) => { const q = l.shift(); if (q) out.push(q); });
  return out;
}

// The ids of one random exam simulation, in random order: the quotas above, no question without a correct option,
// at most MAX_WEAK weak questions, never both questions of a duplicate pair. isNew(q), if given, takes all the
// questions never tried before any other (topics interleaved within each group).
/** @param {Question[]} questions @param {((q: Question) => boolean) | null} [isNew] @returns {string[]} */
export function pickExam(questions, isNew = null) {
  const quotas = drawQuotas();
  const usable = questions.filter((q) => !q.no_correct_option);
  /** @type {Question[]} */
  const chosen = [];
  let weak = 0;
  Object.keys(quotas).forEach((unit) => {
    const pool = shuffle(usable.filter((q) => examUnit(q) === unit));
    const ordered = isNew ? roundRobin(pool.filter(isNew)).concat(roundRobin(pool.filter((q) => !isNew(q)))) : roundRobin(pool);
    let taken = 0;
    for (const q of ordered) {
      if (taken >= quotas[unit]) break;
      if (q.status === 'weak' && weak >= MAX_WEAK) continue;
      if (q.duplicate_of && chosen.some((c) => c.id === q.duplicate_of)) continue;
      chosen.push(q);
      taken++;
      if (q.status === 'weak') weak++;
    }
  });
  return shuffle(chosen).map((q) => q.id);
}

// Score with the exam rules (+1 correct, -0.33 wrong, 0 blank). answers[k] is the letter chosen for questions[k].
/** @param {Question[]} questions @param {ByPosition<Letter>} answers @param {ExamFormat} format @returns {Score} */
export function score(questions, answers, format) {
  const r = { correct: 0, wrong: 0, blank: 0, score: 0 };
  questions.forEach((q, k) => {
    const a = answers[k];
    if (!a) r.blank++;
    else if (a === q.answer) r.correct++;
    else r.wrong++;
  });
  r.score = Math.round((r.correct * format.correct + r.wrong * format.wrong) * 100) / 100;
  return r;
}

// Lab bonus: 0.5 per lab attended (max 2), only if the written score reaches the threshold.
/** @param {number} writtenScore @param {number} labs @param {LabBonus} bonus */
export function labBonus(writtenScore, labs, bonus) {
  return writtenScore >= bonus.written_threshold ? Math.min(bonus.max, labs * bonus.per_lab) : 0;
}

// An attempt is [timestamp, 1 if correct else 0, mode]. A question answered wrongly stays in review until it has been
// answered correctly twice in a row.
/** @param {Attempt[]} attempts */
export function needsReview(attempts) {
  let lastWrong = -1;
  attempts.forEach((x, i) => { if (!x[1]) lastWrong = i; });
  return lastWrong >= 0 && attempts.length - 1 - lastWrong < 2;
}

/* Exam simulation: the setup page with the history, the timed exam (its rules are in core/exam.js) and the result
 * with the correction. */
import { formatNumber, formatDate, formatClock } from '../core/util.js';
import * as simulation from '../core/exam.js';
import { pickExam, labBonus } from '../core/rules.js';
import { $, input, select, mount } from '../dom.js';
import { html } from '../core/html.js';
import { store } from '../store.js';
import { data } from '../data.js';
import * as progress from '../progress.js';
import * as ui from '../ui.js';
import { actions } from '../actions.js';
import { go, current } from '../router.js';
import { feedback, start as startPractice } from './practice.js';

const LOW_TIME_MS = 5 * 60000;

// Full table header on wide screens, abbreviation on phones.
/** @param {string} long @param {string} short */
const shortOnMobile = (long, short) => html`<span class="long">${long}</span><abbr class="short" title="${long}">${short}</abbr>`;

/** @type {number | undefined} */
let timer;
const stopTimer = () => { clearInterval(timer); timer = undefined; };

const session = () => (store.session && store.session.kind === 'exam' ? store.session : null);
const isRunning = () => { const s = session(); return !!s && simulation.isRunning(s); };
const { remainingMs } = simulation;

// ---------------------------------------------------------------- setup
function history() {
  const done = store.state.mockExams.slice().reverse().slice(0, 20);
  if (!done.length) return null;
  const rows = done.map((x) => html`<tr><td>${formatDate(x.t)}</td><td>${data.sessionTitle(x.title)}</td><td class="num"><b>${formatNumber(x.score)}</b></td>
    <td class="num">${x.correct} / ${x.wrong} / ${x.blank}</td><td class="num hide-mobile">${formatClock(x.durationSec)}</td></tr>`);
  return html`<section class="card"><h2>Exam simulations taken</h2><div class="scroll"><table class="table"><thead><tr><th>Date</th><th>Exam</th>
    <th class="num">Score</th><th class="num">C / W / B</th><th class="num hide-mobile">Time</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="muted" style="font-size:.85rem">C correct, W wrong, B blank.</p></section>`;
}

// One choice only: a new random exam simulation, always with the time of the exam (70 minutes).
function setup() {
  const f = data.doc.exam_format;
  mount($('#app'), html`<h1>Exam simulation</h1><section class="card">
    <p>${f.questions} new random questions at every attempt, with the topic weights of the real exam. Time: ${f.duration_min} minutes.</p>
    <label class="choice" style="margin-top:8px"><input type="checkbox" id="prefer-unseen" checked>
      <span>Pick first the questions you have never tried</span></label>
    <div class="actions"><button class="btn primary" data-action="start-exam" id="start-exam">Start the exam simulation</button></div></section>${history()}`);
}

/** @param {string[]} ids @param {string} title @param {number} duration minutes */
function start(ids, title, duration) {
  store.session = simulation.newExam(ids.map((id) => data.byId[id]), title, duration);
  store.saveSession();
  go('#/mock');
}

// ---------------------------------------------------------------- running exam
function render() {
  const s = session();
  if (!s) { go('#/', true); return; }
  if (s.submitted) { go('#/result', true); return; }
  if (remainingMs(s) <= 0) { submit(true); return; }
  const i = s.index, id = s.ids[i], q = data.byId[id], order = s.orders[i], chosen = s.answers[i];
  const answered = simulation.answeredCount(s);
  // Side column on computers (timer, count, Submit, navigator); on phones the bar sticks at the top and the
  // navigator follows the question (.exam-side is display: contents there).
  const nav = s.ids.map((_, k) => {
    const cls = [s.answers[k] ? 'answered' : '', k === i ? 'current' : '', s.doubts[k] ? 'doubt' : ''].join(' ').trim();
    return html`<button class="${cls}" data-action="move" data-to="${k}" aria-label="Question ${k + 1}">${k + 1}</button>`;
  });
  const options = order.map((letter, k) => html`<button class="option ${chosen === letter ? 'chosen' : ''}" data-action="choose" data-letter="${letter}" aria-pressed="${String(chosen === letter)}">
    <span class="key">${k + 1}</span><span class="label">${q.options[letter]}</span></button>`);
  mount($('#app'), html`<div class="exam-layout"><aside class="exam-side" aria-label="Exam simulation">
    <div class="exam-bar"><span class="timer" id="timer" aria-label="Time left">${formatClock(remainingMs(s) / 1000)}</span>
    <span class="muted">${answered}/${s.ids.length} answered</span>
    <div class="progress"><div style="width:${(100 * answered) / s.ids.length}%"></div></div>
    <button class="btn primary small" data-action="submit-exam">Submit</button></div>
    <section class="card exam-nav"><div class="navigator" aria-label="Go to question">${nav}</div>
    <div class="legend"><span><i class="answered"></i>answered</span><span><i class="current"></i>current</span><span><i class="doubt"></i>unsure</span></div></section>
    </aside>
    <section class="card" id="question" data-id="${id}"><div class="question-head"><span>Question ${i + 1} of ${s.ids.length}</span>
    <button class="flag ${s.doubts[i] ? 'on' : ''}" data-action="doubt" aria-pressed="${String(!!s.doubts[i])}">${s.doubts[i] ? '● Unsure' : '○ Unsure'}</button></div>
    <div class="stem">${q.text}</div><div class="options">${options}</div>
    <div class="actions"><button class="btn" data-action="move" data-to="${i - 1}" ${i === 0 && 'disabled'}>← Previous</button>
    <button class="btn" data-action="clear-answer" ${!chosen && 'disabled'}>Clear answer</button>
    <button class="btn primary" data-action="move" data-to="${i + 1}" ${i + 1 >= s.ids.length && 'disabled'}>Next →</button></div>
    <p class="shortcuts"><kbd>1</kbd>–<kbd>${order.length}</kbd> choose (again to clear) · <kbd>0</kbd> clear · <kbd>Enter</kbd>/<kbd>→</kbd> next ·
    <kbd>←</kbd> previous · <kbd>D</kbd> unsure</p></section></div>`);
  stopTimer();
  timer = setInterval(tick, 500);
}
function tick() {
  const s = session();
  if (!s || s.submitted) { stopTimer(); return; }
  const ms = remainingMs(s);
  if (ms <= 0) { stopTimer(); submit(true); return; }
  const el = $('#timer');
  if (el) { el.textContent = formatClock(ms / 1000); el.classList.toggle('low', ms < LOW_TIME_MS); }
}

// Applies a change to the running exam, then saves and redraws it (not when the change returns false).
/** @param {(s: ExamSession) => boolean | void} change */
function update(change) {
  const s = session();
  if (!s || !simulation.isRunning(s) || change(s) === false) return;
  store.saveSession();
  render();
}
/** @param {Letter} letter */
const choose = (letter) => update((s) => simulation.choose(s, letter));
const clearAnswer = () => update(simulation.clearAnswer);
/** @param {number} k */
const move = (k) => update((s) => simulation.move(s, k));
const toggleDoubt = () => update(simulation.toggleDoubt);

function askSubmit() {
  const s = session();
  if (!s) return;
  const missing = s.ids.length - simulation.answeredCount(s);
  ui.confirm(missing ? `${missing} answers missing: they count 0. Submit anyway?` : 'Submit the exam simulation?', 'Submit', () => submit(false));
}
/** @param {boolean} auto true when the time ran out */
function submit(auto) {
  stopTimer();
  const s = session();
  if (!s || s.submitted) return;
  ui.closeModal(); // e.g. the time ran out while the confirmation was open
  store.state.mockExams.push(simulation.finish(s, data.byId, data.doc.exam_format, auto));
  s.ids.forEach((id, k) => { if (s.answers[k]) progress.addAttempt(id, s.answers[k] === data.byId[id].answer, 'exam', false); });
  store.save();
  store.saveSession();
  go('#/result', true);
  if (auto) ui.toast('Time is up: exam simulation submitted.');
}

// ---------------------------------------------------------------- result
/** @param {URLSearchParams} params */
function result(params) {
  const s = session();
  if (!s || !s.submitted || !s.result) { go('#/', true); return; }
  const r = s.result, f = data.doc.exam_format, threshold = f.lab_bonus.written_threshold;
  const labs = Number(store.state.settings.labs || 0);
  const bonus = labBonus(r.score, labs, f.lab_bonus);
  const showAll = params.get('all') === '1';
  const perUnit = simulation.byUnit(s, data.byId);
  const unitRows = Object.keys(perUnit).sort().map((u) => {
    const x = perUnit[u];
    return html`<tr><td>${u} ${data.unitName(u)}</td><td class="num">${x.total}</td><td class="num">${x.correct}</td><td class="num">${x.wrong}</td><td class="num">${x.blank}</td></tr>`;
  });
  const mistakes = r.wrong + r.blank;
  const items = s.ids.map((id, k) => {
    const q = data.byId[id], a = s.answers[k];
    const st = !a ? 'blank' : a === q.answer ? 'correct' : 'wrong';
    if (!showAll && st === 'correct') return null;
    const label = { correct: '✓ correct', wrong: '✗ wrong', blank: '– blank' }[st];
    return html`<div class="review-item"><div><span class="status ${st}">${k + 1}. ${label}</span> <span class="muted">· ${q.unit} ${q.topic}</span></div>
      <p>${q.text}</p>${st === 'wrong' && html`<p><b>Your answer: ${a})</b> ${q.options[a]}</p>`}
      ${feedback(q, a || '?', false)}</div>`;
  });
  mount($('#app'), html`<h1>${data.sessionTitle(s.title)}: result</h1><section class="card">
    <div class="score ${r.score >= threshold ? 'pass' : 'fail'}" id="score">${formatNumber(r.score)} <span class="out-of">/ ${f.questions}</span></div>
    <p>${r.score >= threshold ? `Pass (at least ${threshold}).` : `Below ${threshold}: fail.`} ${r.auto ? 'Submitted when the time ran out.' : ''}</p>
    <div class="stats"><div class="stat"><b>${r.correct}</b><span>correct (+${formatNumber(r.correct * f.correct)})</span></div>
      <div class="stat"><b>${r.wrong}</b><span>wrong (${formatNumber(r.wrong * f.wrong)})</span></div>
      <div class="stat"><b>${r.blank}</b><span>blank (0)</span></div>
      <div class="stat"><b>${formatClock(r.durationSec)}</b><span>time used of ${s.duration}:00</span></div></div>
    <p style="margin-top:12px"><label>Labs attended: <select id="labs" class="inline">${[0, 1, 2, 3, 4].map((n) => html`<option ${n === labs && 'selected'}>${n}</option>`)}</select></label>
      → bonus ${formatNumber(bonus, 1)} (only with a written score of at least ${threshold}). <b>Total: ${formatNumber(r.score + bonus)} / ${f.max_written_score}.</b>
      <span class="muted">With 27 or more you can ask for the oral exam; 32 = 30 cum laude.</span></p>
    <div class="scroll"><table class="table" style="margin-top:8px"><thead><tr><th>Unit</th><th class="num">${shortOnMobile('Questions', 'Q')}</th>
      <th class="num">${shortOnMobile('Correct', 'C')}</th><th class="num">${shortOnMobile('Wrong', 'W')}</th><th class="num">${shortOnMobile('Blank', 'B')}</th></tr></thead>
      <tbody>${unitRows}</tbody></table></div>
    <div class="actions">${mistakes > 0 && html`<button class="btn primary" data-action="practise-exam-mistakes">Practise the mistakes (${mistakes})</button>`}
    <button class="btn" data-action="go" data-href="#/exam">New exam simulation</button><button class="btn" data-action="go" data-href="#/">Home</button></div></section>
    <section class="card"><div class="question-head"><h2 style="margin:0">Correction</h2>
      <a href="#/result${showAll ? '' : '?all=1'}">${showAll ? 'Mistakes and blanks only' : 'Show all'}</a></div>
    ${items}${!showAll && !mistakes && html`<p>All correct.</p>`}</section>`);
  const labsSelect = select('#labs');
  labsSelect.onchange = () => { store.state.settings.labs = Number(labsSelect.value); store.save(); result(current().params); };
}

// ---------------------------------------------------------------- actions
Object.assign(actions, /** @type {Record<string, Action>} */ ({
  'start-exam': () => {
    /** @type {((q: Question) => boolean) | null} */
    const isNew = input('#prefer-unseen').checked ? (q) => !progress.attempts(q.id).length : null;
    start(pickExam(data.active(), isNew), 'Exam simulation', data.doc.exam_format.duration_min);
  },
  choose: (el) => choose(el.dataset.letter || ''),
  move: (el) => move(Number(el.dataset.to)),
  'clear-answer': clearAnswer,
  doubt: toggleDoubt,
  'submit-exam': askSubmit,
  'practise-exam-mistakes': () => {
    const s = session();
    if (s) startPractice(simulation.mistakes(s, data.byId), 'Exam simulation mistakes');
  },
}));

export { setup, render, result, start, submit, choose, clearAnswer, move, toggleDoubt, stopTimer, isRunning, session };

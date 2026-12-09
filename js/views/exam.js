/* Exam simulation: the setup page with the history, the timed exam and the result with the correction.
 * Session: { kind: 'exam', title, ids, index, orders, answers, doubts, start, duration, submitted, result }.
 * As in the real exam, answers can be changed or cleared until submission and solutions appear only at the end. */
import { shuffle, formatNumber, formatDate, formatClock } from '../util.js';
import { $, mount } from '../dom.js';
import { html } from '../core/html.js';
import { store } from '../store.js';
import { data } from '../data.js';
import * as progress from '../progress.js';
import * as ui from '../ui.js';
import * as mockExam from '../mock-exam.js';
import { actions } from '../actions.js';
import { go, current } from '../router.js';
import { feedback, start as startPractice } from './practice.js';

const LOW_TIME_MS = 5 * 60000;

// Full table header on wide screens, abbreviation on phones.
const shortOnMobile = (long, short) => html`<span class="long">${long}</span><abbr class="short" title="${long}">${short}</abbr>`;

let timer = null;
const stopTimer = () => { clearInterval(timer); timer = null; };

const session = () => (store.session && store.session.kind === 'exam' ? store.session : null);
const isRunning = () => { const s = session(); return !!(s && !s.submitted); };
const remainingMs = (s) => s.start + s.duration * 60000 - Date.now();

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

function start(ids, title, duration) {
  const orders = {};
  ids.forEach((id, k) => { orders[k] = shuffle(Object.keys(data.byId[id].options)); });
  store.session = { kind: 'exam', title, ids: ids.slice(), index: 0, orders, answers: {}, doubts: {}, start: Date.now(), duration, submitted: false };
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
  const answered = Object.keys(s.answers).length;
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

function choose(letter) {
  const s = session();
  if (!isRunning()) return;
  if (s.answers[s.index] === letter) delete s.answers[s.index]; else s.answers[s.index] = letter;
  store.saveSession();
  render();
}
function clearAnswer() { const s = session(); if (!isRunning()) return; delete s.answers[s.index]; store.saveSession(); render(); }
function move(k) {
  const s = session();
  if (!isRunning() || k < 0 || k >= s.ids.length) return;
  s.index = k;
  store.saveSession();
  render();
}
function toggleDoubt() { const s = session(); if (!isRunning()) return; s.doubts[s.index] = !s.doubts[s.index]; store.saveSession(); render(); }

function askSubmit() {
  const s = session();
  const missing = s.ids.length - Object.keys(s.answers).length;
  ui.confirm(missing ? `${missing} answers missing: they count 0. Submit anyway?` : 'Submit the exam simulation?', 'Submit', () => submit(false));
}
function submit(auto) {
  stopTimer();
  const s = session();
  if (!s || s.submitted) return;
  ui.closeModal(); // e.g. the time ran out while the confirmation was open
  const r = mockExam.score(s.ids, s.answers);
  s.ids.forEach((id, k) => { if (s.answers[k]) progress.addAttempt(id, s.answers[k] === data.byId[id].answer, 'exam', false); });
  r.durationSec = Math.min(s.duration * 60, Math.round((Date.now() - s.start) / 1000));
  r.auto = !!auto;
  s.submitted = true;
  s.result = r;
  store.state.mockExams.push({ t: Date.now(), title: s.title, score: r.score, correct: r.correct, wrong: r.wrong, blank: r.blank,
    durationSec: r.durationSec, ids: s.ids, answers: s.ids.map((_, k) => s.answers[k] || null) });
  store.save();
  store.saveSession();
  go('#/result', true);
  if (auto) ui.toast('Time is up: exam simulation submitted.');
}

// ---------------------------------------------------------------- result
function result(params) {
  const s = session();
  if (!s || !s.submitted) { go('#/', true); return; }
  const r = s.result, f = data.doc.exam_format, threshold = f.lab_bonus.written_threshold;
  const labs = Number(store.state.settings.labs || 0);
  const bonus = mockExam.labBonus(r.score, labs);
  const showAll = params.get('all') === '1';
  const perUnit = {};
  s.ids.forEach((id, k) => {
    const q = data.byId[id], a = s.answers[k];
    const u = perUnit[q.unit] || (perUnit[q.unit] = { total: 0, correct: 0, wrong: 0, blank: 0 });
    u.total++;
    if (!a) u.blank++; else if (a === q.answer) u.correct++; else u.wrong++;
  });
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
  $('#labs').onchange = (e) => { store.state.settings.labs = Number(e.target.value); store.save(); result(current().params); };
}

// ---------------------------------------------------------------- actions
Object.assign(actions, {
  'start-exam': () => start(mockExam.generate($('#prefer-unseen').checked), 'Exam simulation', data.doc.exam_format.duration_min),
  choose: (el) => choose(el.dataset.letter),
  move: (el) => move(Number(el.dataset.to)),
  'clear-answer': clearAnswer,
  doubt: toggleDoubt,
  'submit-exam': askSubmit,
  'practise-exam-mistakes': () => {
    const s = session();
    startPractice(s.ids.filter((id, k) => s.answers[k] !== data.byId[id].answer), 'Exam simulation mistakes');
  },
});

export { setup, render, result, start, submit, choose, clearAnswer, move, toggleDoubt, stopTimer, isRunning, session };

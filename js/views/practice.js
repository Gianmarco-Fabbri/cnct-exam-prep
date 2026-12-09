/* Practice: the setup page (any set of units, how many questions), the question-by-question session with immediate
 * feedback (its rules are in core/practice.js), and the summary. */
import { shuffle, percent } from '../core/util.js';
import * as practice from '../core/practice.js';
import { $, $$, input, inputs, button, mount } from '../dom.js';
import { html } from '../core/html.js';
import { store } from '../store.js';
import { data } from '../data.js';
import * as progress from '../progress.js';
import * as ui from '../ui.js';
import { actions } from '../actions.js';
import { go } from '../router.js';

const { MAX_COUNT } = practice;

// ---------------------------------------------------------------- setup
// Any set of units; 10, 20 or 30 questions or a custom number up to MAX_COUNT; always in random order.
function readSetup() {
  const units = inputs('input[name="f-units"]:checked').map((el) => el.value);
  const [checked] = inputs('input[name="f-count"]:checked');
  const count = practice.parseCount(checked ? checked.value : '', input('#f-custom').value);
  return { units, count, pool: data.active().filter((q) => units.includes(q.unit)) };
}
function updateCount() {
  const { units, count, pool } = readSetup();
  let message;
  if (!units.length) message = 'Choose at least one unit.';
  else if (!count) message = `Enter a number from 1 to ${MAX_COUNT}.`;
  else message = `${pool.length} questions in the chosen units; you will get ${Math.min(count, pool.length)}, in random order.`;
  $('#f-matches').textContent = message;
  button('#f-start').disabled = !units.length || !count || !pool.length;
}
// #/practice?unit=03 (from the unit table of the home page) starts with that unit only; otherwise all are checked.
/** @param {URLSearchParams} params */
function setup(params) {
  const chosen = (params.get('unit') || '').split(',').filter((u) => data.doc.units[u]);
  const units = data.unitIds().map((u) => {
    const n = data.active().filter((q) => q.unit === u).length;
    return html`<label class="choice"><input type="checkbox" name="f-units" value="${u}" ${(!chosen.length || chosen.includes(u)) && 'checked'}>
      <span>${u} ${data.unitName(u)} <span class="muted">(${n})</span></span></label>`;
  });
  const counts = [10, 20, 30].map((n) => html`<label class="choice"><input type="radio" name="f-count" value="${n}" ${n === 20 && 'checked'}><span>${n}</span></label>`);
  mount($('#app'), html`<h1>Practice by unit</h1><section class="card">
    <div class="question-head"><h2 style="margin:0">Units</h2><span class="actions" style="margin:0">
      <button class="btn small" data-action="units-all">All</button><button class="btn small" data-action="units-none">None</button></span></div>
    <div class="unit-choices">${units}</div>
    <h2 style="margin-top:16px">Questions</h2><div class="count-choices">${counts}
      <label class="choice"><input type="radio" name="f-count" value="custom"><span>Custom</span>
      <input type="number" id="f-custom" min="1" max="${MAX_COUNT}" step="1" inputmode="numeric" placeholder="1–${MAX_COUNT}" aria-label="Number of questions, from 1 to ${MAX_COUNT}"></label></div>
    <p id="f-matches" class="muted" style="margin-top:12px"></p>
    <div class="actions"><button class="btn primary" data-action="start-practice" id="f-start">Start</button></div></section>`);
  $$('input[name="f-units"], input[name="f-count"]').forEach((el) => { el.onchange = updateCount; });
  const custom = $('#f-custom');
  custom.onfocus = () => { input('input[name="f-count"][value="custom"]').checked = true; updateCount(); };
  custom.oninput = updateCount;
  updateCount();
}
function startFromSetup() {
  const { units, count, pool } = readSetup();
  if (!units.length || !count) return;
  start(shuffle(pool.map((q) => q.id)).slice(0, count), practice.unitsTitle(units, data.unitIds().length));
}
/** @param {boolean} on */
const setUnits = (on) => { inputs('input[name="f-units"]').forEach((el) => { el.checked = on; }); updateCount(); };

// ---------------------------------------------------------------- session
/** @param {string[]} ids @param {string} title @param {{ review?: boolean }} [options] @param {boolean} [replace] */
function start(ids, title, options, replace) {
  if (!ids.length) { ui.toast('No question matches.'); return; }
  store.session = practice.newPractice(ids, title, !!(options && options.review));
  store.saveSession();
  go('#/quiz', replace);
}
const session = () => (store.session && store.session.kind === 'practice' ? store.session : null);

// After an answer: outcome, correct answer, explanation and the question number, nothing else.
/** @param {Question} q @param {Letter} answer @param {boolean} [showOutcome] */
function feedback(q, answer, showOutcome = true) {
  const correct = answer === q.answer;
  const tone = !showOutcome || answer === '?' ? '' : correct ? ' correct' : ' wrong';
  const label = answer === '?' ? 'No answer' : correct ? '✓ Correct' : '✗ Wrong';
  return html`<div class="feedback${tone}" role="status">${showOutcome && html`<div class="outcome ${correct ? 'correct' : 'wrong'}">${label}</div>`}
    <p><b>Correct answer: ${q.answer})</b> ${q.options[q.answer]}${q.no_correct_option && html` <span class="muted">(the least wrong)</span>`}</p>
    <p>${q.explanation}</p><p class="muted" style="font-size:.85rem">Question ${q.id}</p></div>`;
}

function quiz() {
  const s = session();
  if (!s) { go('#/', true); return; }
  if (!practice.isOpen(s)) { go('#/summary', true); return; }
  const i = s.index, id = s.ids[i], q = data.byId[id];
  if (practice.ensureOrder(s, q)) store.saveSession();
  const order = s.orders[i];
  const answer = s.answers[i];
  const done = answer !== undefined;
  const tally = practice.outcome(s, data.byId);
  const answeredCount = tally.positions.length, right = tally.right.length;
  const flagged = progress.isFlagged(id);
  // Session panel: one line and a bar above the question on phones, a column on the right on computers
  // (there also a dot per question: green right, red wrong, yellow "don't know").
  const track = s.ids.map((qid, k) => {
    const a = s.answers[k];
    const cls = [a === undefined ? '' : a === '?' ? 'dk' : a === data.byId[qid].answer ? 'ok' : 'ko', k === i ? 'cur' : ''].join(' ').trim();
    return cls ? html`<span class="${cls}"></span>` : html`<span></span>`;
  });
  const options = order.map((letter, k) => {
    const cls = !done ? '' : letter === q.answer ? 'correct' : letter === answer ? 'wrong' : '';
    return html`<button class="option ${cls}" data-action="answer" data-letter="${letter}" ${done && 'disabled'}><span class="key">${k + 1}</span>
      <span class="label">${q.options[letter]}</span>${done && html`<span class="letter" title="Letter of this option">${letter})</span>`}</button>`;
  });
  const controls = done
    ? html`${feedback(q, answer)}<div class="actions"><button class="btn primary" data-action="next" id="next">${i + 1 < s.ids.length ? 'Next' : 'Finish'} ⏎</button>
      <button class="btn" data-action="stop">Stop</button></div>`
    : html`<div class="actions"><button class="btn" data-action="answer" data-letter="?">Don't know</button><button class="btn" data-action="stop">Stop</button></div>
      <p class="shortcuts"><kbd>1</kbd>–<kbd>${order.length}</kbd> answer · <kbd>0</kbd> don't know (goes to review) · <kbd>S</kbd> flag</p>`;
  mount($('#app'), html`<div class="quiz-layout"><aside class="quiz-side" aria-label="Session">
    <div class="question-head"><span><span class="side-title">${s.title}</span><span class="sep"> · </span>question ${i + 1} of ${s.ids.length}</span>
      <span>correct ${right}/${answeredCount}${answeredCount > 0 && ` (${percent(right, answeredCount)}%)`}</span></div>
    <div class="progress"><div style="width:${(100 * i) / s.ids.length}%"></div></div>
    <div class="desk-only"><div class="track" aria-hidden="true">${track}</div></div></aside>
    <section class="card" id="question" data-id="${id}">
    <div class="question-head"><span>${q.unit} ${data.unitName(q.unit)} · ${q.topic}</span>
      <button class="flag ${flagged ? 'on' : ''}" data-action="flag" data-id="${id}" aria-pressed="${String(flagged)}">${flagged ? '★ Flagged' : '☆ Flag'}</button></div>
    <div class="stem">${q.text}</div><div class="options">${options}</div>${controls}</section></div>`);
  if (done) { const fb = $('.feedback'); if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest' }); }
}

/** @param {Letter} letter */
function answer(letter) {
  const s = session();
  if (!s) return;
  const id = practice.currentId(s);
  const correct = practice.answer(s, data.byId[id], letter);
  if (correct === null) return;
  progress.addAttempt(id, correct, s.review ? 'review' : 'practice');
  practice.requeue(s, progress.needsReview(id));
  store.saveSession();
  quiz();
}
function next() {
  const s = session();
  if (!s || !practice.next(s)) return;
  store.saveSession();
  window.scrollTo(0, 0);
  quiz();
}
const isAnswered = () => { const s = session(); return !!s && practice.isAnswered(s); };
const currentOrder = () => { const s = session(); return (s && s.orders[s.index]) || []; };

// ---------------------------------------------------------------- summary
function summary() {
  const s = session();
  if (!s) { go('#/', true); return; }
  const { positions, right, wrong, wrongIds } = practice.outcome(s, data.byId);
  s.wrongIds = wrongIds;
  store.saveSession();
  const items = wrongIds.map((id) => {
    const q = data.byId[id];
    return html`<div class="review-item"><a href="#/question/${id}">Question ${id}</a> · <span class="muted">${q.topic}</span>
      <p>${q.text}</p><p><b>${q.answer})</b> ${q.options[q.answer]}</p></div>`;
  });
  mount($('#app'), html`<h1>${s.title}: done</h1><section class="card"><div class="stats">
    <div class="stat"><b>${positions.length}</b><span>answers</span></div>
    <div class="stat"><b>${right.length}</b><span>correct</span></div>
    <div class="stat"><b>${wrong.length}</b><span>wrong or "don't know"</span></div>
    <div class="stat"><b>${positions.length ? percent(right.length, positions.length) + '%' : '—'}</b><span>score</span></div></div>
    <div class="actions">${wrongIds.length > 0 && html`<button class="btn primary" data-action="redo-wrong">Redo the wrong ones (${wrongIds.length})</button>`}
    <button class="btn" data-action="go" data-href="#/">Back to home</button></div></section>
    ${wrongIds.length > 0 && html`<section class="card"><h2>To review</h2>${items}</section>`}`);
}

// ---------------------------------------------------------------- actions
/** @param {(q: Question) => boolean} pred */
const idsWhere = (pred) => shuffle(data.active().filter(pred).map((q) => q.id));
Object.assign(actions, /** @type {Record<string, Action>} */ ({
  'start-practice': startFromSetup,
  'units-all': () => setUnits(true),
  'units-none': () => setUnits(false),
  'start-review': () => start(idsWhere((q) => progress.needsReview(q.id)), 'Review mistakes', { review: true }),
  'start-flagged': () => start(idsWhere((q) => progress.isFlagged(q.id)), 'Flagged questions'),
  'redo-wrong': () => { const s = session(); start(shuffle((s && s.wrongIds) || []), 'Redo the wrong ones'); },
  answer: (el) => answer(el.dataset.letter || ''),
  next,
  stop: () => { const s = session(); if (s) { practice.stop(s); store.saveSession(); } go('#/summary'); },
  flag: (el) => {
    const on = progress.toggleFlag(el.dataset.id || '');
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', String(on));
    el.textContent = on ? '★ Flagged' : '☆ Flag';
  },
}));

const isActive = () => { const s = session(); return !!s && practice.isOpen(s); };

export { setup, quiz, summary, start, answer, next, feedback, isActive, isAnswered, currentOrder };

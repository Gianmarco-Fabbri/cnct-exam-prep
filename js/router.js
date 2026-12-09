/* Hash routing: #/path?query picks a view. Every render stops the exam simulation timer; the exam view restarts it. */
import { $, $$ } from './dom.js';
import { store } from './store.js';
import { data } from './data.js';
import { actions } from './actions.js';
import { isOpen as practiceIsOpen } from './core/practice.js';
import { isRunning as examIsRunning, answeredCount } from './core/exam.js';
import { home } from './views/home.js';
import * as practice from './views/practice.js';
import * as exam from './views/exam.js';
import * as settings from './views/settings.js';

function current() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, query] = h.split('?');
  return { path, params: new URLSearchParams(query || '') };
}

/** @type {Record<string, (params: URLSearchParams) => void>} */
const ROUTES = {
  '/': home, '/practice': practice.setup, '/quiz': practice.quiz, '/summary': practice.summary,
  '/exam': exam.setup, '/mock': exam.render, '/result': exam.result, '/data': settings.render,
};

// Menu section of each page, and the pages that use the full width (two columns on computers).
/** @type {Record<string, string>} */
const SECTION = { '/quiz': '/practice', '/summary': '/practice', '/mock': '/exam', '/result': '/exam' };
const WIDE = ['/', '/quiz', '/mock'];

// The open practice session or exam simulation, if any: its page, its title and how far it got.
function openSession() {
  const s = store.session;
  if (!s) return null;
  if (!(s.kind === 'exam' ? examIsRunning(s) : practiceIsOpen(s))) return null;
  return {
    href: s.kind === 'exam' ? '#/mock' : '#/quiz',
    title: data.sessionTitle(s.title),
    where: s.kind === 'exam'
      ? `exam simulation in progress, ${answeredCount(s)}/${s.ids.length} answered`
      : `question ${s.index + 1} of ${s.ids.length}`,
  };
}

// Top bar and page width: active section, Resume link (hidden on the session's own page), narrow pages.
/** @param {string} path */
function updateChrome(path) {
  const section = SECTION[path] || path;
  $$('.menu a[data-section]').forEach((a) => a.classList.toggle('active', a.dataset.section === section));
  $('#app').classList.toggle('narrow', !WIDE.includes(path));
  const link = /** @type {HTMLAnchorElement} */ ($('#resume')), open = openSession();
  const show = !!open && open.href !== '#' + path;
  link.hidden = !show;
  if (open && show) { link.href = open.href; link.title = `Resume: ${open.title}, ${open.where}`; }
}

function render() {
  exam.stopTimer();
  const { path, params } = current();
  updateChrome(path);
  // #/question/ID opens a single question as a one-question practice (to look a question up by its number).
  if (path.indexOf('/question/') === 0) {
    const id = decodeURIComponent(path.split('/')[2] || '');
    if (data.byId[id]) { practice.start([id], 'Question ' + id, {}, true); return; }
  }
  (ROUTES[path] || home)(params);
}

// replace: change the address without adding a history entry (used for redirects).
/** @param {string} hash @param {boolean} [replace] */
function go(hash, replace) {
  if (location.hash === hash) { render(); return; }
  if (replace) { history.replaceState(null, '', hash); render(); } else location.hash = hash;
}

actions.go = (el) => go(el.dataset.href || '#/');

export { current, render, go, openSession };

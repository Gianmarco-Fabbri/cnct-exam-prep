/* Hash routing: #/path?query picks a view. Every render stops the exam simulation timer; the exam view restarts it. */
(function (CNCT) {
  'use strict';
  const { $, $$ } = CNCT.util;

  function current() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, query] = h.split('?');
    return { path, params: new URLSearchParams(query || '') };
  }

  function routes() {
    const v = CNCT.views;
    return {
      '/': v.home, '/practice': v.practiceSetup, '/quiz': v.quiz, '/summary': v.summary,
      '/exam': v.examSetup, '/mock': v.mock, '/result': v.result, '/data': v.data,
    };
  }

  // Menu section of each page, and the pages that use the full width (two columns on computers).
  const SECTION = { '/quiz': '/practice', '/summary': '/practice', '/mock': '/exam', '/result': '/exam' };
  const WIDE = ['/', '/quiz', '/mock'];

  // The open practice session or exam simulation, if any: its page, its title and how far it got.
  function openSession() {
    const s = CNCT.store.session;
    if (!s) return null;
    const open = s.kind === 'exam' ? !s.submitted : s.index < s.ids.length && !s.stopped;
    if (!open) return null;
    return {
      href: s.kind === 'exam' ? '#/mock' : '#/quiz',
      title: CNCT.data.sessionTitle(s.title),
      where: s.kind === 'exam'
        ? `exam simulation in progress, ${Object.keys(s.answers).length}/${s.ids.length} answered`
        : `question ${s.index + 1} of ${s.ids.length}`,
    };
  }

  // Top bar and page width: active section, Resume link (hidden on the session's own page), narrow pages.
  function updateChrome(path) {
    const section = SECTION[path] || path;
    $$('.menu a[data-section]').forEach((a) => a.classList.toggle('active', a.dataset.section === section));
    $('#app').classList.toggle('narrow', !WIDE.includes(path));
    const link = $('#resume'), open = openSession();
    const show = !!open && open.href !== '#' + path;
    link.hidden = !show;
    if (show) { link.href = open.href; link.title = `Resume: ${open.title}, ${open.where}`; }
  }

  function render() {
    CNCT.exam.stopTimer();
    const { path, params } = current();
    updateChrome(path);
    // #/question/ID opens a single question as a one-question practice (to look a question up by its number).
    if (path.indexOf('/question/') === 0) {
      const id = decodeURIComponent(path.split('/')[2] || '');
      if (CNCT.data.byId[id]) { CNCT.practice.start([id], 'Question ' + id, {}, true); return; }
    }
    (routes()[path] || CNCT.views.home)(params);
  }

  // replace: change the address without adding a history entry (used for redirects).
  function go(hash, replace) {
    if (location.hash === hash) { render(); return; }
    if (replace) { history.replaceState(null, '', hash); render(); } else location.hash = hash;
  }

  CNCT.actions.go = (el) => go(el.dataset.href);
  CNCT.router = { current, render, go, openSession };
})(window.CNCT = window.CNCT || {});

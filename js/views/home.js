/* Home page: practice modes, overall progress, progress per unit and the weakest topics. */
(function (CNCT) {
  'use strict';
  const { $, escapeHtml, formatNumber, percent } = CNCT.util;
  const { store, data, progress } = CNCT;
  const { icon } = CNCT.icons;

  const barClass = (p) => (p >= 70 ? 'bar-good' : p >= 50 ? 'bar-mid' : 'bar-bad');

  // A practice mode: a button with a tinted icon, a title and one line of description.
  const modeHtml = (attrs, iconName, tint, title, desc) => `<button class="mode" ${attrs}>
    <span class="mode-icon ${tint}">${icon(iconName)}</span><span><strong>${title}</strong><span class="mode-desc">${desc}</span></span></button>`;

  function resumeHtml() {
    const open = CNCT.router.openSession();
    if (!open) return '';
    return `<button class="mode resume" data-action="go" data-href="${open.href}"><span class="mode-icon">${icon('play')}</span>
      <span><strong>Resume: ${escapeHtml(open.title)}</strong><span class="mode-desc">${escapeHtml(open.where)}</span></span></button>`;
  }

  function unitTableHtml() {
    const stats = progress.unitStats();
    let h = `<div class="scroll" style="margin-top:14px"><table class="table" id="unit-table"><thead><tr><th>Unit</th>
      <th class="num">Questions</th><th class="num">Tried</th><th class="num">Correct</th><th style="width:20%">&nbsp;</th></tr></thead><tbody>`;
    data.unitIds().forEach((u) => {
      const s = stats[u];
      const p = percent(s.correct, s.tried);
      h += `<tr class="clickable" data-action="go" data-href="#/practice?unit=${u}" title="Practise on this unit">
        <td>${u} ${escapeHtml(data.unitName(u))}</td><td class="num">${s.total}</td><td class="num">${s.tried}</td>
        <td class="num">${p === null ? '—' : p + '%'}</td>
        <td>${p === null ? '' : `<div class="bar"><div class="${barClass(p)}" style="width:${p}%"></div></div>`}</td></tr>`;
    });
    return h + `</tbody></table></div><p class="muted" style="font-size:.85rem">"Correct" counts the last attempt of each question
      tried. Tap a unit to practise on it.</p>`;
  }

  function weakestTopicsHtml() {
    const topics = progress.weakestTopics(6);
    if (!topics.length) return '<p class="muted">Topics with at least 3 answers appear here, weakest first.</p>';
    let h = `<div class="scroll"><table class="table"><thead><tr><th>Topic</th><th>Unit</th><th class="num">Answers</th>
      <th class="num">Correct</th></tr></thead><tbody>`;
    topics.forEach((t) => {
      h += `<tr class="clickable" data-action="go" data-href="#/practice?unit=${t.unit}" title="Practise on this unit">
        <td>${escapeHtml(t.topic)}</td><td>${t.unit}</td><td class="num">${t.answers}</td><td class="num">${percent(t.correct, t.answers)}%</td></tr>`;
    });
    return h + '</tbody></table></div>';
  }

  function home() {
    const qs = data.active();
    const toReview = qs.filter((q) => progress.needsReview(q.id)).length;
    const flagged = qs.filter((q) => progress.isFlagged(q.id)).length;
    const tried = qs.filter((q) => progress.attempts(q.id).length).length;
    const rightAtLast = qs.filter((q) => progress.lastCorrect(q.id) === true).length;
    const exams = store.state.mockExams;
    const best = exams.length ? Math.max(...exams.map((e) => e.score)) : null;
    const f = data.doc.exam_format;

    // Two columns on computers: modes, weakest topics and data on the left; progress on the right.
    $('#app').innerHTML = `<div class="split"><div class="split-main">
      <h1>Practise for the CNCT written exam</h1>
      <p class="intro">${f.questions} questions, +${formatNumber(f.correct, 0)} correct, ${formatNumber(f.wrong)} wrong, 0 blank.
        1 h 10 min time.</p>
      ${resumeHtml()}
      <div class="mode-grid">
        ${modeHtml('data-action="go" data-href="#/practice"', 'units', 'teal', 'By unit', 'Choose the units and how many questions')}
        ${modeHtml('data-action="go" data-href="#/exam"', 'clock', '', 'Exam simulation', '30 questions weighted by CFU, timer and real scoring')}
        ${modeHtml(`data-action="start-review" ${toReview ? '' : 'disabled'}`, 'review', 'coral', `Review mistakes (${toReview})`, 'A question leaves the review once you get it right twice in a row')}
        ${modeHtml(`data-action="start-flagged" ${flagged ? '' : 'disabled'}`, 'star', 'amber', `Flagged questions (${flagged})`, 'The ones you flagged with ☆')}
      </div>
      <section class="card after-progress"><h2>Weakest topics</h2>${weakestTopicsHtml()}</section>
      <section class="card after-progress"><h2>Data</h2><p class="muted">Your progress stays in this browser. Export it to move it to another device or to keep a copy.</p>
        <div class="actions"><button class="btn" data-action="export">Export progress</button><button class="btn" data-action="import">Import progress</button>
        <button class="btn" data-action="go" data-href="#/data">Settings</button></div></section>
      <footer class="page-footer after-progress">Keys: <kbd>1</kbd>–<kbd>4</kbd> answer ·
        <kbd>0</kbd> don't know · <kbd>Enter</kbd> next · <kbd>S</kbd> flag</footer>
      </div><div class="split-side">
      <section class="card" id="progress-card"><h2>Your progress</h2><div class="stats">
        <div class="stat"><b>${tried}/${qs.length}</b><span>questions tried</span></div>
        <div class="stat"><b>${tried ? percent(rightAtLast, tried) + '%' : '—'}</b><span>correct at the last attempt</span></div>
        <div class="stat"><b>${toReview}</b><span>to review</span></div>
        <div class="stat"><b>${exams.length ? formatNumber(exams[exams.length - 1].score) : '—'}</b><span>last exam simulation${best !== null ? ' (best ' + formatNumber(best) + ')' : ''}</span></div>
      </div>${unitTableHtml()}</section></div></div>`;
  }

  CNCT.views = CNCT.views || {};
  CNCT.views.home = home;
})(window.CNCT = window.CNCT || {});

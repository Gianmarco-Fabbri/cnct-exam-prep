/* The saved progress: { version, questions: { id: { attempts, flagged } }, reports, mockExams, settings }.
 * An attempt is [timestamp, 1 if correct else 0, mode]. Checking a stored or imported copy, and merging an export
 * into the current progress. Plain data, no storage: store.js keeps it in localStorage. */
// Marks an exported progress file. It keeps the site's first name: a new value would refuse the files exported before.
export const EXPORT_APP = 'cnct-quiz';

// reports: notes on questions saved by an earlier version of the site. Not shown, but kept so that they are not lost.
/** @returns {State} */
export function emptyState() {
  return { version: 1, questions: {}, reports: [], mockExams: [], settings: { theme: 'auto', labs: 0 } };
}

// A valid state from whatever was stored: missing or broken parts become empty.
/** @param {any} s @returns {State} */
export function normalize(s) {
  const v = emptyState();
  if (!s || typeof s !== 'object') return v;
  v.questions = s.questions && typeof s.questions === 'object' ? s.questions : {};
  v.reports = Array.isArray(s.reports) ? s.reports : [];
  v.mockExams = Array.isArray(s.mockExams) ? s.mockExams : [];
  v.settings = Object.assign(v.settings, s.settings || {});
  return v;
}

/** @param {State} state @param {string} dataVersion @param {Date} [now] @returns {ExportFile} */
export const exportPayload = (state, dataVersion, now = new Date()) =>
  ({ app: EXPORT_APP, exported: now.toISOString(), dataVersion, state });

// The state inside an exported file, or null if the file is not an export of this site.
/** @param {any} json @returns {State | null} */
export function parseExport(json) {
  if (json && json.app === EXPORT_APP && json.state && typeof json.state.questions === 'object') return normalize(json.state);
  return null;
}

// Adds an imported state to the current one without duplicating attempts or exam simulations; returns the number of
// attempts added. Flags are kept if set on either side.
/** @param {State} state @param {State} incoming */
export function merge(state, incoming) {
  let added = 0;
  const questions = state.questions;
  Object.keys(incoming.questions).forEach((id) => {
    const x = incoming.questions[id];
    if (!x || !Array.isArray(x.attempts)) return;
    const r = questions[id] || (questions[id] = { attempts: [], flagged: false });
    const seen = new Set(r.attempts.map((a) => a.join(':')));
    x.attempts.forEach((a) => { const k = a.join(':'); if (!seen.has(k)) { r.attempts.push(a); seen.add(k); added++; } });
    r.attempts.sort((p, q) => p[0] - q[0]);
    r.flagged = r.flagged || !!x.flagged;
  });
  const reportKeys = new Set(state.reports.map((x) => x.id + ':' + x.t));
  incoming.reports.forEach((x) => { if (!reportKeys.has(x.id + ':' + x.t)) state.reports.push(x); });
  const examKeys = new Set(state.mockExams.map((x) => x.t));
  incoming.mockExams.forEach((x) => { if (!examKeys.has(x.t)) state.mockExams.push(x); });
  state.mockExams.sort((p, q) => p.t - q.t);
  return added;
}

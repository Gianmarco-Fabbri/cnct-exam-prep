/* The question bank: loading data/questions.json and the lookups the views use. */
const DATA_URL = new URL('../data/questions.json', import.meta.url);

// no-cache: the browser asks the server whether the file changed instead of using a stale copy.
// Returns false when the data cannot be loaded.
async function load() {
  try {
    const response = await fetch(DATA_URL, { cache: 'no-cache' });
    if (!response.ok) return false;
    /** @type {Bank} */
    const doc = await response.json();
    if (!doc || !Array.isArray(doc.questions)) return false;
    data.doc = doc;
    data.byId = Object.fromEntries(doc.questions.map((q) => [q.id, q]));
    return true;
  } catch (e) {
    return false;
  }
}

// Exam simulations saved under an older name ("Random mock exam", "Mock exam 2") show with the current one.
/** @param {string} t */
const sessionTitle = (t) => String(t || '').replace(/^(Random mock exam|Mock exam \d+)/, 'Exam simulation');
const active = () => data.doc.questions.filter((q) => q.status !== 'removed');
const unitIds = () => Object.keys(data.doc.units).sort(); // sorted: "10" would otherwise come before "01"
/** @param {string} u */
const unitName = (u) => (data.doc.units[u] ? data.doc.units[u].name : u);

// doc and byId are filled by load(), which app.js awaits before any view runs.
export const data = {
  doc: /** @type {Bank} */ (/** @type {unknown} */ (null)),
  /** @type {Record<string, Question>} */
  byId: {},
  load, sessionTitle, active, unitIds, unitName,
};

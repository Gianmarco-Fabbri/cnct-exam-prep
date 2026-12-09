/* The question bank: loading data/questions.json and the lookups the views use. */
// Lab questions (unit 10) count towards the unit the lab belongs to.
const LAB_UNIT = { 'Lab 1': '03', 'Lab 2': '04', 'Lab 3': '08', 'Lab 4': '08' };

export const data = { doc: null, byId: {} };

const DATA_URL = new URL('../data/questions.json', import.meta.url);

// no-cache: the browser asks the server whether the file changed instead of using a stale copy.
async function load() {
  const response = await fetch(DATA_URL, { cache: 'no-cache' });
  if (!response.ok) throw new Error('question data: HTTP ' + response.status);
  const doc = await response.json();
  if (!doc || !Array.isArray(doc.questions)) throw new Error('no question data');
  data.doc = doc;
  data.byId = {};
  doc.questions.forEach((q) => { data.byId[q.id] = q; });
  return doc;
}

// Exam simulations saved under an older name ("Random mock exam", "Mock exam 2") show with the current one.
const sessionTitle = (t) => String(t || '').replace(/^(Random mock exam|Mock exam \d+)/, 'Exam simulation');
const active = () => data.doc.questions.filter((q) => q.status !== 'removed');
const unitIds = () => Object.keys(data.doc.units).sort(); // sorted: "10" would otherwise come before "01"
const unitName = (u) => (data.doc.units[u] ? data.doc.units[u].name : u);
const mockExamUnit = (q) => (q.unit === '10' ? LAB_UNIT[q.topic.slice(0, 5)] || '10' : q.unit);

Object.assign(data, { load, sessionTitle, active, unitIds, unitName, mockExamUnit });

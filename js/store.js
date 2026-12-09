/* Persistent state in localStorage: the progress (see core/state.js) and the session in progress (a practice run,
 * core/practice.js, or an exam simulation, core/exam.js). */
import { toast } from './ui.js';
import { emptyState, normalize, exportPayload as payload, parseExport, merge as mergeState } from './core/state.js';

const STATE_KEY = 'cnct2026.state.v1';
const SESSION_KEY = 'cnct2026.session.v1';

export const store = { state: emptyState(), session: null, STATE_KEY, SESSION_KEY };

function read(key) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
}
let warned = false;
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) {
    if (!warned) { warned = true; toast('This browser does not save your progress (private browsing?). Use "Export" to keep it.'); }
    return false;
  }
}
function remove(key) { try { localStorage.removeItem(key); } catch (e) { /* nothing to do */ } }

function load() {
  store.state = normalize(read(STATE_KEY));
  store.session = read(SESSION_KEY);
}
const reloadState = () => { store.state = normalize(read(STATE_KEY)); };
const save = () => write(STATE_KEY, store.state);
const saveSession = () => (store.session ? write(SESSION_KEY, store.session) : remove(SESSION_KEY));
function reset() { store.state = emptyState(); store.session = null; save(); saveSession(); }

const exportPayload = (dataVersion) => payload(store.state, dataVersion);
// Adds the imported progress to the current one and saves it; returns the number of attempts added.
function merge(incoming) {
  const added = mergeState(store.state, incoming);
  save();
  return added;
}

Object.assign(store, { load, reloadState, save, saveSession, reset, exportPayload, parseExport, merge });

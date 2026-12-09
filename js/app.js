/* Start-up: load the saved state and the questions, wire the global events, render the first view. */
import { $, input, mount } from './dom.js';
import { html } from './core/html.js';
import { store } from './store.js';
import { data } from './data.js';
import * as ui from './ui.js';
import * as router from './router.js';
import { actions } from './actions.js';
import { decorate } from './icons.js';
import { onKey } from './keyboard.js';
import { importFile } from './views/settings.js';

// A saved session that refers to questions no longer in the bank is dropped.
function dropInvalidSession() {
  const s = store.session;
  const valid = s && (s.kind === 'practice' || s.kind === 'exam') && Array.isArray(s.ids) && s.ids.every((id) => data.byId[id]);
  if (s && !valid) { store.session = null; store.saveSession(); }
}

async function start() {
  store.load();
  decorate($('.topbar'));
  ui.applyTheme();
  if (!(await data.load())) {
    mount($('#app'), html`<section class="card"><h1>Questions not found</h1><p>The question data could not be loaded. Reload the page to try again.</p></section>`);
    return;
  }
  dropInvalidSession();

  document.addEventListener('click', (e) => {
    const el = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-action]'));
    if (!el || el.matches(':disabled') || !$('#app').contains(el)) return;
    const handler = actions[el.dataset.action || ''];
    if (handler) { e.preventDefault(); handler(el); }
  });
  document.addEventListener('keydown', onKey);
  $('#theme').onclick = ui.cycleTheme;
  const importInput = input('#import-file');
  importInput.onchange = () => { const f = importInput.files && importInput.files[0]; if (f) importFile(f); };
  window.addEventListener('hashchange', router.render);
  // Another tab saved progress: reload it so that the two tabs do not overwrite each other.
  window.addEventListener('storage', (e) => { if (e.key === store.STATE_KEY) store.reloadState(); });
  router.render();
}

start();

// Offline use and installation as an app: the service worker (sw.js) keeps a copy of the site's files.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => { /* the site works without it */ });
}

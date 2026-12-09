/* Shared interface pieces: toast messages, the modal dialog, confirmations, file downloads and the light/dark theme. */
import { $, mount } from './dom.js';
import { html, Html } from './core/html.js';
import { store } from './store.js';

let toastTimer = 0;
/** @param {string} text */
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3800);
}

function closeModal() { const m = $('#modal'); m.hidden = true; m.textContent = ''; m.onclick = null; }
// content is an html template; onChoice(value, modalElement) runs when an element with data-modal="value" is clicked.
/** @param {Html} content @param {(value: string, modal: HTMLElement) => void} onChoice */
function openModal(content, onChoice) {
  const m = $('#modal');
  mount(m, html`<div class="modal-box" role="dialog" aria-modal="true">${content}</div>`);
  m.hidden = false;
  m.onclick = (e) => {
    if (e.target === m) { closeModal(); return; }
    const b = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-modal]'));
    if (b) onChoice(b.dataset.modal || '', m);
  };
  const focus = $('textarea', m) || $('[data-modal="yes"]', m);
  if (focus) focus.focus();
}
const isModalOpen = () => !$('#modal').hidden;

/** @param {string} text @param {string} label @param {() => void} onYes */
function confirm(text, label, onYes) {
  openModal(html`<p>${text}</p><div class="actions"><button class="btn" data-modal="no">Cancel</button>
    <button class="btn primary" data-modal="yes">${label}</button></div>`,
  (choice) => { closeModal(); if (choice === 'yes') onYes(); });
}

/** @param {string} fileName @param {unknown} obj */
function download(fileName, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** @type {Theme[]} */
const THEMES = ['auto', 'light', 'dark'];
/** @type {Record<string, string>} */
const THEME_ICON = { auto: '◐', light: '☀︎', dark: '☾' };
function applyTheme() {
  const t = store.state.settings.theme;
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  else document.documentElement.removeAttribute('data-theme');
  const b = $('#theme');
  b.textContent = THEME_ICON[t] || THEME_ICON.auto;
  b.title = `Theme: ${t} (click to change)`;
  b.setAttribute('aria-label', `Theme: ${t}. Change theme`);
}
function cycleTheme() {
  const s = store.state.settings;
  s.theme = THEMES[(THEMES.indexOf(s.theme) + 1) % THEMES.length];
  store.save();
  applyTheme();
  toast('Theme: ' + s.theme);
}

export { toast, openModal, closeModal, isModalOpen, confirm, download, applyTheme, cycleTheme, THEMES };

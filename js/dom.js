/* The page: element lookup, and the only place where markup is put into it (from html templates). */
import { Html } from './core/html.js';

export const $ = (selector, root) => (root || document).querySelector(selector);
export const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

function markup(content) {
  if (!(content instanceof Html)) throw new TypeError('expected an html template');
  return content.text;
}
// Replaces the content of el.
export function mount(el, content) { el.innerHTML = markup(content); }
// Adds content at the start of el.
export function prepend(el, content) { el.insertAdjacentHTML('afterbegin', markup(content)); }

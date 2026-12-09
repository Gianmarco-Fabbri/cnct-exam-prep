/* The page: element lookup, and the only place where markup is put into it (from html templates). */
import { Html } from './core/html.js';

// The site's own selectors always match, so $ does not return null.
/** @param {string} selector @param {ParentNode} [root] */
export const $ = (selector, root) => /** @type {HTMLElement} */ ((root || document).querySelector(selector));
/** @param {string} selector @param {ParentNode} [root] */
export const $$ = (selector, root) => /** @type {HTMLElement[]} */ (Array.from((root || document).querySelectorAll(selector)));
// The same for form controls.
/** @param {string} selector */
export const input = (selector) => /** @type {HTMLInputElement} */ ($(selector));
/** @param {string} selector */
export const inputs = (selector) => /** @type {HTMLInputElement[]} */ ($$(selector));
/** @param {string} selector */
export const select = (selector) => /** @type {HTMLSelectElement} */ ($(selector));
/** @param {string} selector */
export const button = (selector) => /** @type {HTMLButtonElement} */ ($(selector));

/** @param {Html} content */
function markup(content) {
  if (!(content instanceof Html)) throw new TypeError('expected an html template');
  return content.text;
}
// Replaces the content of el.
/** @param {Element} el @param {Html} content */
export function mount(el, content) { el.innerHTML = markup(content); }
// Adds content at the start of el.
/** @param {Element} el @param {Html} content */
export function prepend(el, content) { el.insertAdjacentHTML('afterbegin', markup(content)); }

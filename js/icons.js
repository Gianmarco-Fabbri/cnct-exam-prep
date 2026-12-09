/* Line icons drawn for this site (24×24, stroke only, currentColor), so that no icon font or file is loaded.
 * icon(name) returns the SVG as an html template; decorate() puts the icon of every [data-icon] element before its text. */
import { raw } from './core/html.js';
import { $$, prepend } from './dom.js';
/** @type {Record<string, string>} */
const PATHS = {
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
  units: '<path d="m4 6.5 1.6 1.6L8.5 5"/><path d="m4 12.5 1.6 1.6 2.9-3.1"/><path d="M11.5 7h8.5"/><path d="M11.5 13h8.5"/><path d="M4.5 18.5h.01"/><path d="M11.5 18.5h8.5"/>',
  clock: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.5 1.8"/><path d="M10 3.5h4"/><path d="m18.5 6.5 1.2-1.2"/>',
  review: '<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4"/><path d="M19.5 4.5v4.2h-4.2"/>',
  star: '<path d="m12 4.3 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z"/>',
  settings: '<path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2"/><path d="M4 17h3"/><path d="M11 17h9"/><circle cx="9" cy="17" r="2"/>',
  play: '<path d="M8.5 5.8v12.4L18.5 12z"/>',
  data: '<path d="M12 4v11"/><path d="m8 11 4 4 4-4"/><path d="M5 19h14"/>',
  chart: '<path d="M5 19V11"/><path d="M12 19V5"/><path d="M19 19v-6"/>',
};

/** @param {string} name */
function icon(name) {
  return raw(`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true" focusable="false">${PATHS[name] || ''}</svg>`);
}

/** @param {ParentNode} [root] */
function decorate(root) {
  $$('[data-icon]', root).forEach((el) => {
    if (!el.querySelector('svg.ico')) prepend(el, icon(el.dataset.icon || ''));
  });
}

export { icon, decorate };

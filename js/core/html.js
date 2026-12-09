/* HTML templates that escape what they insert. html`<p>${text}</p>` escapes text; another template, raw() markup or
 * an icon goes in as it is; an array is joined; false, null and undefined add nothing, so ${cond && html`…`} works
 * (a number 0 would show: write ${n > 0 && …}). The views build their markup only with html, so no text from the
 * question data reaches the page unescaped. No DOM here: the tests run this module in Node. */

export class Html {
  /** @param {string} text */
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

/** @type {Record<string, string>} */
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** @param {unknown} value */
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** @param {Content} value @returns {string} */
function piece(value) {
  if (value == null || value === false) return '';
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(piece).join('');
  return escapeHtml(value);
}

/** @param {TemplateStringsArray} strings @param {Content[]} values */
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => { out += piece(value) + strings[i + 1]; });
  return new Html(out);
}

// Markup trusted as it is: fixed strings of the site, never question data.
/** @param {string} text */
export const raw = (text) => new Html(String(text));

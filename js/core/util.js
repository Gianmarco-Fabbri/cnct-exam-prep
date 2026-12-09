/* Small helpers shared by every module: shuffling and formatting. */
const LOCALE = 'en-GB';

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const formatNumber = (n, digits = 2) => Number(n).toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });
const percent = (part, total) => (total ? Math.round((100 * part) / total) : null);
const formatDate = (t) => new Date(t).toLocaleString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function formatClock(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
const today = () => new Date().toISOString().slice(0, 10);

export { shuffle, formatNumber, percent, formatDate, formatClock, today };

// Translations. The English text is the key: t('Feed {n}', { n }) looks the key
// up in the current language's dictionary and falls back to English. A
// dictionary value is either a string with {placeholders} or a function that
// gets the params and returns the text (for plurals and for a cat's sex, which
// Polish grammar needs).
// Each js/lang/pl-*.js file exports the Polish entries as default and may
// export EN with English entries that need plurals.
import * as D1 from './lang/pl-data.js';
import * as D2 from './lang/pl-misc.js';
import * as D3 from './lang/pl-main.js';
import * as D4 from './lang/pl-lake.js';
import * as D5 from './lang/pl-town.js';

export { plural, pn, sx } from './lang/grammar.js';

const KEY = 'gameOfCat.lang';

export const LANGS = { en: 'English', pl: 'Polski' };

const PARTS = [D1, D2, D3, D4, D5];
// English entries that need more than the key itself (plurals).
const EN = Object.assign({}, ...PARTS.map((d) => d.EN || {}));
const DICTS = { en: EN, pl: Object.assign({}, ...PARTS.map((d) => d.default)) };

function startLang() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && LANGS[saved]) return saved;
  } catch { /* storage may be blocked */ }
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  return nav.toLowerCase().startsWith('pl') ? 'pl' : 'en';
}

let lang = startLang();
document.documentElement.lang = lang;

export const getLang = () => lang;
export const locale = () => (lang === 'pl' ? 'pl-PL' : 'en-US');

export function setLang(l) {
  if (!LANGS[l]) return;
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  applyStatic();
}

export function t(key, p = {}) {
  let v = DICTS[lang][key];
  if (v === undefined) v = EN[key];
  if (v === undefined) v = key;
  if (typeof v === 'function') v = v(p);
  return String(v).replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? p[k] : m));
}

// Standard params for a cat: n is the HTML-escaped name, f is true for a female cat.
export const catP = (cat, extra = {}) => ({
  n: esc(cat.name || t('the cat')),
  f: cat.sex === 'f',
  ...extra,
});

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Static text in index.html: elements with data-i18n get their English text
// (kept in the attribute) translated; data-i18n-attr="aria-label,title" does
// the same for attributes, keyed by their English value.
export function applyStatic(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) {
    if (!el.dataset.i18n) el.dataset.i18n = el.textContent.trim();
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of root.querySelectorAll('[data-i18n-attr]')) {
    for (const a of el.dataset.i18nAttr.split(',')) {
      const k = `i18n${a.replace(/(^|-)(\w)/g, (m, d, c) => c.toUpperCase())}`;
      if (!el.dataset[k]) el.dataset[k] = el.getAttribute(a) || '';
      el.setAttribute(a, t(el.dataset[k]));
    }
  }
}

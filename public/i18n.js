// Übersetzung: Der deutsche Text ist zugleich der Schlüssel. Das Wörterbuch wählt der Server nach der Gerätesprache.
import { dict, lang } from '/sprache.js';
export { lang };
/** Zweite Mehrzahlform, z. B. polnisch „5 zdjęć“ */
export const manyForm = (s) => dict['@viele']?.[s] || s;
const own = navigator.language || lang;
export const locale = own.toLowerCase().startsWith(lang) ? own : lang === 'de' ? 'de-DE' : lang;
/** T`Alle ${n} zeigen` oder T(text) */
export function T(s, ...v) {
  const key = typeof s === 'string' ? s : s.reduce((a, x, i) => `${a}{${i - 1}}${x}`), out = dict[key] ?? key;
  return v.length ? out.replace(/\{(\d)\}/g, (_, i) => v[i]) : out;
}
// Meldungen des Servers mit eingesetzten Werten
const PATTERNS = ['„{0}“ gibt es hier schon. Häng zum Beispiel den ersten Buchstaben deines Nachnamens an.', 'Die Datei ist zu groß. Erlaubt sind {0} MB.'];
export function ts(msg) {
  if (dict[msg]) return dict[msg];
  for (const p of PATTERNS) { const [a, b] = p.split('{0}'); if (msg.startsWith(a) && msg.endsWith(b)) return T(p).replace('{0}', msg.slice(a.length, msg.length - b.length)); }
  return msg;
}
document.documentElement.lang = lang;
document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = T(el.textContent); });

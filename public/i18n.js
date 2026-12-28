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

// Unerwartete Fehler gehen an den eigenen Server, ohne Namen und Adressen. So lassen sie sich über die Diagnose finden.
let told = 0;
const tell = (text, wo) => { if (!text || told++ > 4 || /^Script error\.?$|ResizeObserver|AbortError|Load failed|Failed to fetch/i.test(text)) return; const pf = document.querySelector('meta[name=pfad]')?.content || ''; fetch(`${pf}/api/fehler`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: String(text), wo: String(wo || ''), seite: location.pathname.split('/')[1] || 'start', code: location.pathname.match(/^\/(?:e|box)\/([^/]+)/)?.[1], ev: location.hash.match(/^#\/e\/(\d+)/)?.[1] }), keepalive: true }).catch(() => {}); };
addEventListener('error', (e) => { if (e.message) tell(e.message, `${(e.filename || '').replace(location.origin, '')}:${e.lineno}:${e.colno}`); });
addEventListener('unhandledrejection', (e) => { const r = e.reason; if (r && r.status === undefined) tell(r.message || r, String(r.stack || '').split('\n').slice(1, 3).join(' ').replaceAll(location.origin, '')); });

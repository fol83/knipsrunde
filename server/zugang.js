// Zugang von außen nur, solange ihn eine Feier braucht. Danach macht die Knipsrunde von selbst zu, bei der nächsten wieder auf.
const DAY = 864e5, AFTER = [1, 7, 14, 30, 90, 0], EARLY = [0, 1, 7, 30];
export const RULES = { mode: 'auto', after: 30, early: 0, until: 0, admin: true, forget: false, wlan: false };
/** Eingaben prüfen, Unbekanntes bleibt beim bisherigen Wert. after 0: solange die Galerie offen ist. early 0: ab dem Anlegen. */
export function cleanRules(b, old = RULES) {
  const o = { ...RULES, ...old };
  if (['auto', 'datum', 'immer', 'zu'].includes(b?.mode)) o.mode = b.mode;
  if (AFTER.includes(Number(b?.after)) && b.after !== null) o.after = Number(b.after);
  if (EARLY.includes(Number(b?.early)) && b.early !== null) o.early = Number(b.early);
  if (Number(b?.until) > 0) o.until = Math.min(Number(b.until), Date.now() + 1100 * DAY);
  for (const k of ['admin', 'forget', 'wlan']) if (typeof b?.[k] === 'boolean') o[k] = b[k];
  return o;
}
/** Zeitraum, in dem eine Veranstaltung von außen erreichbar sein muss */
export function span(ev, r) {
  const shut = ev.gallery_until || Infinity, end = r.after ? Math.min(shut, ev.ends + r.after * DAY) : shut;
  return [r.early ? ev.starts - r.early * DAY : 0, end];
}
export const openFor = (ev, r, now = Date.now()) => { if (r.mode === 'immer') return true; if (r.mode === 'zu') return false; if (r.mode === 'datum') return now < r.until; const [a, b] = span(ev, r); return now >= a && now < b; };
/** Gesamtlage: offen oder zu, und wann sich das von selbst ändert */
export function verdict(events, r, now = Date.now()) {
  if (r.mode === 'immer') return { open: true, why: 'immer', next: 0 };
  if (r.mode === 'zu') return { open: false, why: 'zu', next: 0 };
  if (r.mode === 'datum') return now < r.until ? { open: true, why: 'datum', next: r.until } : { open: false, why: 'vorbei', next: 0 };
  const l = events.map((e) => [e, ...span(e, r)]), now2 = l.filter(([, a, b]) => now >= a && now < b);
  if (now2.length) { const [e, , b] = now2.sort((x, y) => y[2] - x[2])[0]; return { open: true, why: 'feier', event: e.name, next: b === Infinity ? 0 : b }; }
  const soon = l.filter(([, a]) => a > now).sort((x, y) => x[1] - y[1])[0];
  return soon ? { open: false, why: 'bald', event: soon[0].name, next: soon[1] } : { open: false, why: 'nichts', next: 0 };
}

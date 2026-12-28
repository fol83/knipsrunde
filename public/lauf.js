// Verwaltung: Wie lange läuft die Feier oder Reise noch? Dazu starten, pausieren, verlängern und beenden.
import { T } from './i18n.js';
import { api, ask, attempt, btn, dayTime, h, iconBtn, plural, serverClock, sheet, toast } from './common.js';

const left = (ms, dat) => { const m = Math.max(0, Math.ceil(ms / 6e4)), hrs = Math.floor(m / 60); return m >= 2880 ? dat ? plural(Math.floor(m / 1440), T`Tag`, T`Tagen`) : plural(Math.floor(m / 1440), T`Tag`, T`Tage`) : hrs ? m % 60 ? T`${hrs} Std. ${m % 60} Min.` : T`${hrs} Std.` : T`${m} Min.`; };
export const stateText = (e) => {
  const now = serverClock.now();
  if (e.paused) return T`Pausiert seit ${left(now - e.paused, true)}`;
  if (now < e.starts) return T`Beginnt in ${left(e.starts - now, true)}`;
  return now <= e.ends ? T`Läuft noch ${left(e.ends - now)}` : T`Beendet am ${dayTime(e.ends)} Uhr`;
};
const phaseNow = (e) => { const n = serverClock.now(); return n < e.starts ? 'geplant' : n <= e.ends ? 'laeuft' : 'vorbei'; };
/** Zeile mit Uhr und Balken, die sich selbst aktuell hält */
function clockRow(e) {
  const text = h('b', {}), bar = h('i'), el = h('div', { class: `lauf ${e.paused ? 'hold' : phaseNow(e)}`, role: 'status', 'aria-live': 'off' }, h('span', { class: 'ldot' }), text, h('span', { class: 'lbar', 'aria-hidden': 'true' }, bar));
  const tick = () => { text.textContent = stateText(e); bar.style.width = `${Math.min(100, Math.max(0, (serverClock.now() - e.starts) / (e.ends - e.starts) * 100))}%`; el.lastChild.hidden = phaseNow(e) !== 'laeuft'; };
  tick(); const t = setInterval(() => { if (!el.isConnected) return clearInterval(t); tick(); }, 10e3); return el;
}
const doing = (e, body, said, after) => attempt(async () => { const r = await api('POST', `/api/admin/events/${e.id}/lauf`, body); toast(said); await after(r.event); });
function moves(e, after) {
  const p = phaseNow(e), trip = Boolean(e.trip), run = (b, s) => doing(e, b, s, after);
  const start = attempt(async () => { if (await ask(trip ? T`Reise jetzt beginnen?` : T`Jetzt starten?`, trip ? T`Der erste Tag ist dann heute. Das Ende bleibt, wie es ist.` : T`Der Beginn wird auf jetzt gelegt, geplante Challenges rücken mit. Das Ende bleibt, wie es ist.`, T`Starten`, 'main')) await run({ do: 'start' }, T`Gestartet`)(); });
  const hold = attempt(async () => { if (await ask(T`Kurz pausieren?`, T`Hochladen und Fotobox machen Pause, die Slideshow zeigt „Kurze Pause“. Laufende Countdowns bekommen die Zeit danach gutgeschrieben. Die Gäste bleiben angemeldet.`, T`Pausieren`, 'main')) await run({ do: 'pause' }, T`Pausiert`)(); });
  const end = attempt(async () => { if (await ask(trip ? T`Reise jetzt beenden?` : T`Jetzt beenden?`, trip ? T`Alle Bilder bleiben. Nachträglich hochladen geht weiter so lange, wie es eingestellt ist.` : T`Alle Bilder bleiben. Nachträglich hochladen geht weiter so lange, wie es eingestellt ist. Laufende Challenges enden, noch geplante werden zu Entwürfen.`, T`Beenden`)) await run({ do: 'ende' }, T`Beendet`)(); });
  const more = (mins, name) => btn(name, run({ do: 'laenger', mins }, T`Verlängert`), { cls: 'small', ic: 'plus' }), longer = trip ? [more(1440, T`1 Tag`), more(4320, T`3 Tage`)] : [more(30, T`30 Min.`), more(60, T`1 Std.`), more(180, T`3 Std.`)];
  return { main: e.paused ? ['play', T`Weiter`, run({ do: 'weiter' }, T`Es geht weiter`)] : p === 'laeuft' ? ['pause', T`Pausieren`, hold] : p === 'geplant' ? ['play', T`Jetzt starten`, start] : null, longer: p !== 'geplant' && longer, end: p === 'laeuft' && end, over: p === 'vorbei' };
}
const inside = (e, after) => { const m = moves(e, after); return h('div', { class: 'stack' }, clockRow(e), h('p', { class: 'small soft' }, T`${dayTime(e.starts)} bis ${dayTime(e.ends)} Uhr`),
  h('div', { class: 'row' }, m.main && btn(m.main[1], m.main[2], { ic: m.main[0], cls: e.paused || m.main[0] === 'play' ? 'main' : '' }), m.end && btn(T`Vorzeitig beenden`, m.end, { cls: 'danger' })),
  m.longer && h('div', { class: 'row lmore' }, h('span', { class: 'small soft' }, m.over ? T`Wieder öffnen, ab jetzt für` : T`Verlängern um`), m.longer)); };
/** Karte auf der Startseite einer Veranstaltung oder Reise */
export const runPanel = (e, after = () => {}) => h('div', { class: 'panel laufpanel', 'data-tour': 'laufzeit' }, h('h2', {}, T`Laufzeit`), inside(e, after));
/** Schmale Leiste unter einer Kachel in der Übersicht */
export function runBar(e, after) {
  const m = moves(e, after), all = () => { const d = sheet(e.name, inside(e, async (x) => { d.close(); await after(x); })); };
  return h('div', { class: 'laufbar' }, clockRow(e), m.main && iconBtn(m.main[0], m.main[1], m.main[2]), iconBtn('clock', T`Laufzeit steuern`, all));
}

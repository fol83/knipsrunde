// Zeitplan der Challenges: Aufgaben zu einer festen Uhrzeit, mit Countdown und Extrapunkten
import { locale, T } from './i18n.js';
import { btn, clock, h, icon, iconBtn, plural, serverClock, sheet, taskPhase, time } from './common.js';
import { OCCASIONS } from './anlass.js';
import { dateField } from './termin.js';

const DAY = 864e5, MINS = [5, 10, 15, 20, 30, 60, 120];
const full = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
const hhmm = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const at = (date, t) => { const [a, b] = t.split(':').map(Number), d = new Date(date); d.setHours(a, b, 0, 0); return +d; };
const long = (ev) => ev.ends - ev.starts > DAY;
/** Diese Uhrzeit auf der Feier: 0:00 Uhr meint die Nacht nach dem Beginn, nicht die davor */
export function occurs(ev, t) { const x = at(ev.starts, t); if (x >= ev.starts) return x; const d = new Date(ev.starts); d.setDate(d.getDate() + 1); return at(d, t); }
export const bonusText = (c) => (c.bonus ? T`${plural(c.points, T`Punkt`, T`Punkte`)} und ${c.bonus} extra` : plural(c.points, T`Punkt`, T`Punkte`));

// [Uhrzeit, Titel, Beschreibung, Punkte, Extrapunkte, Minuten]
const COMMON = [['19:00', T`Anstoßen`, T`Alle Gläser hoch und auf ein Bild.`, 5, 5, 10], ['20:00', T`Gruppenfoto`, T`Alle zusammen, so eng wie möglich.`, 10, 10, 15], ['22:00', T`Fotos vom Buffet`, T`Der schönste Teller, bevor alles weg ist.`, 5, 10, 15], ['23:00', T`Tanzfläche stürmen`, T`Wer jetzt tanzt, gehört aufs Bild.`, 10, 10, 15]];
const IDEAS = {
  Geburtstag: [['00:00', T`Dem Geburtstagskind gratulieren`, T`Glückwunsch als Foto oder kurzes Video.`, 10, 20, 15], ['21:00', T`Kerzen und Torte`, T`Der Moment beim Auspusten.`, 10, 10, 10]],
  Kindergeburtstag: [['15:00', T`Kerzen und Torte`, T`Der Moment beim Auspusten.`, 10, 10, 10], ['16:30', T`Schatzsuche`, T`Zeigt euren besten Fund.`, 10, 10, 30]],
  Hochzeit: [['15:30', T`Torte anschneiden`, T`Wer hat die Hand oben?`, 10, 10, 15], ['21:00', T`Eröffnungstanz`, T`Der erste Tanz des Brautpaars.`, 10, 10, 10], ['00:00', T`Brautstrauß und Schleiertanz`, T`Wer fängt ihn?`, 10, 20, 15]],
  Silvester: [['23:55', T`Countdown`, T`Die Gesichter kurz vor Mitternacht.`, 10, 10, 5], ['00:00', T`Prosit Neujahr`, T`Umarmen, anstoßen, abdrücken.`, 10, 20, 15], ['00:15', T`Himmel in Farbe`, T`Feuerwerk mit sicherem Abstand.`, 10, 10, 20]],
  Weihnachten: [['18:00', T`Bescherung`, T`Das ehrlichste Gesicht beim Auspacken.`, 10, 10, 30], ['20:00', T`Ein Lied zusammen`, T`Singt eine Strophe und filmt es.`, 15, 10, 15]],
};
const ideas = (ev) => { const own = IDEAS[OCCASIONS[ev.look]?.tasks] || []; return [...own, ...COMMON.filter((c) => !own.some((o) => o[0] === c[0]))].map((x) => [occurs(ev, x[0]), ...x]).sort((a, b) => a[0] - b[0]); };

/** Teil des Formulars „Challenge bearbeiten“ */
export function schedule(c, ev, start) {
  const on = h('input', { type: 'checkbox', checked: Boolean(c?.starts) || start, onchange: () => draw() }), first = c?.starts || Math.max(ev.starts, Math.ceil(serverClock.now() / 9e5) * 9e5);
  const t = h('input', { type: 'time', value: hhmm(first), onchange: () => draw() }), day = long(ev) && dateField(first, { quick: false, onchange: () => draw() });
  const mins = h('select', { onchange: () => draw() }, [...new Set([...MINS, c?.mins || 15])].sort((a, b) => a - b).map((n) => h('option', { value: n, selected: n === (c?.mins || 15) }, T`${n} Minuten`)));
  const bonus = h('input', { type: 'number', min: 0, max: 100, value: c?.starts ? c.bonus : 10 }), after = h('input', { type: 'checkbox', checked: Boolean(c?.after) }), secret = h('input', { type: 'checkbox', checked: Boolean(c?.secret) });
  const note = h('p', { class: 'small soft', 'aria-live': 'polite' });
  // Ein unveränderter Termin bleibt, wie er ist, auch wenn die Feier inzwischen verschoben wurde
  const when = () => (!t.value ? null : c?.starts && t.value === hhmm(c.starts) && !day ? c.starts : day ? at(day.get(), t.value) : occurs(ev, t.value));
  const box = h('div', { class: 'stack', style: 'gap:12px' }, day && h('div', { class: 'f' }, h('b', {}, T`Tag`), day.el), h('div', { class: 'two' }, h('label', { class: 'f' }, T`Uhrzeit`, t), h('label', { class: 'f' }, T`Countdown`, mins)), note,
    h('label', { class: 'f' }, T`Extrapunkte`, h('small', {}, T`Gibt es zusätzlich, solange der Countdown läuft.`), bonus),
    h('label', { class: 'switch' }, h('span', {}, T`Danach weiter möglich`, h('small', {}, T`Nach dem Countdown gibt es noch die normalen Punkte.`)), after), h('label', { class: 'switch' }, h('span', {}, T`Bis dahin geheim`, h('small', {}, T`Gäste sehen vorher nur „Überraschung“ und die Uhrzeit.`)), secret));
  function draw() {
    box.hidden = !on.checked; const w = when(); if (!on.checked || !w) { note.textContent = ''; return; }
    const end = w + mins.value * 60e3, over = end <= serverClock.now(), out = w < ev.starts || w > ev.ends;
    note.textContent = `${T`${full.format(w)}, ${time(w)} bis ${time(end)} Uhr.`} ${over ? T`Diese Uhrzeit ist schon vorbei.` : out ? T`Das liegt außerhalb der Veranstaltung.` : ''}`; note.classList.toggle('bad', over || out);
  }
  draw();
  return { on: () => on.checked, watch: (f) => on.addEventListener('change', f), el: h('div', { class: 'stack', style: 'gap:12px' }, h('label', { class: 'switch' }, h('span', {}, T`Zu einer bestimmten Uhrzeit`, h('small', {}, T`Startet von selbst, mit Countdown bei allen Gästen und auf dem Bildschirm.`)), on), box),
    get: () => { if (!on.checked) return { starts: null }; const w = when(); if (!w) throw new Error(T`Bitte gib eine Uhrzeit an.`); return { starts: w, mins: Number(mins.value), bonus: Number(bonus.value), after: after.checked, secret: secret.checked }; } };
}
/** Übersicht aller Programmpunkte in zeitlicher Reihenfolge */
export function timeline(list, ev, edit, blitz, guests) {
  const l = list.filter((c) => c.starts).sort((a, b) => a.starts - b.starts); if (!l.length) return null;
  const say = (c) => { const p = taskPhase(c); return p === 'planned' ? (c.secret ? T`Bis dahin geheim` : null) : p === 'timed' ? [T`Läuft, noch `, h('span', { 'data-ends': c.ends }, clock((c.ends - serverClock.now()) / 1e3))] : p === 'open' ? T`Countdown vorbei, normale Punkte` : p === 'draft' ? T`Entwurf, startet nicht` : T`Beendet`; };
  return h('div', { class: 'panel' }, h('h2', {}, T`Zeitplan`), h('ol', { class: 'plan' }, l.map((c) => h('li', { class: taskPhase(c) }, h('button', { type: 'button', onclick: () => edit(c) }, h('span', { class: 'at num' }, long(ev) && h('small', {}, new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'numeric' }).format(c.starts)), time(c.starts)), h('span', { class: 'grow' }, h('b', {}, c.title), h('small', {}, `${T`${c.mins} Minuten`}, ${bonusText(c)}`, guests(c) > 0 && `, ${T`${plural(guests(c), T`Gast`, T`Gäste`)} dabei`}`), say(c) && h('small', {}, say(c)))), iconBtn('bolt', T`Jetzt schon starten`, () => blitz(c))))));
}
/** Ablauf auf dem Bildschirm: was läuft, was kommt, was war. Mit Knöpfen zum Starten und für das Ergebnis. */
export function program(list, ev, { blitz, score, back, plan }) {
  const l = list.filter((c) => (c.starts || c.ends) && c.state !== 'draft').sort((a, b) => (a.starts || a.ends) - (b.starts || b.ends)), by = (p) => l.filter((c) => taskPhase(c) === p), run = by('timed'), next = by('planned')[0], left = (t) => h('span', { class: 'num', 'data-ends': t }, clock((t - serverClock.now()) / 1e3));
  if (!l.length) return h('div', { class: 'panel' }, h('h2', {}, T`Ablauf`), h('p', { class: 'soft' }, T`Challenges mit Uhrzeit füllen zur rechten Zeit den Bildschirm. Noch ist keine geplant.`), btn(T`Zeitplan anlegen`, plan, { ic: 'clock' }));
  const state = (c) => { const p = taskPhase(c); return p === 'timed' ? [T`Läuft, noch `, left(c.ends)] : p === 'planned' ? (c === next && c.starts - serverClock.now() < 36e5 ? [T`Startet in `, left(c.starts)] : T`${c.mins} Minuten`) : T`Beendet`; };
  return h('div', { class: 'panel' }, h('h2', {}, T`Ablauf`), run[0] ? h('div', { class: 'note onair' }, h('p', { class: 'small' }, T`Jetzt auf dem Bildschirm`), h('p', {}, h('b', {}, run[0].title), ' ', left(run[0].ends)), btn(T`Zurück zur Slideshow`, back, { cls: 'small' })) : next && h('p', { class: 'soft' }, T`Als Nächstes um ${time(next.starts)} Uhr: ${next.title}`),
    h('ol', { class: 'plan' }, l.map((c) => { const p = taskPhase(c); return h('li', { class: p }, h('div', { class: 'planrow' }, h('span', { class: 'at num' }, long(ev) && c.starts && h('small', {}, new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'numeric' }).format(c.starts)), c.starts ? time(c.starts) : icon('bolt')), h('span', { class: 'grow' }, h('b', {}, c.title), h('small', {}, state(c)))), p === 'planned' ? iconBtn('bolt', T`Jetzt schon starten`, () => blitz(c)) : p !== 'timed' && iconBtn('trophy', T`Ergebnis auf dem Bildschirm zeigen`, () => score(c))); })),
    h('button', { type: 'button', class: 'btn small', onclick: plan }, icon('clock'), h('span', {}, T`Zeitplan bearbeiten`)));
}
/** Vorschläge mit Uhrzeit, passend zum Anlass */
export function pickIdeas(ev, have, add) {
  const rows = ideas(ev).filter((x) => !have.some((c) => c.title === x[2])).map(([w, t, title, info, points, bonus, mins]) => {
    const ok = w >= ev.starts && w <= ev.ends && w + mins * 60e3 > serverClock.now(), on = h('input', { type: 'checkbox', checked: ok }), clk = h('input', { type: 'time', value: t, 'aria-label': T`Uhrzeit für ${title}` });
    return { on, get: () => ({ title, info, points, bonus, mins, starts: occurs(ev, clk.value || t) }), el: h('div', { class: 'idea' }, clk, h('label', { class: 'switch grow' }, h('span', {}, title, h('small', {}, `${T`${mins} Minuten`}, ${bonusText({ points, bonus })}`)), on)) };
  });
  const d = sheet(T`Ideen mit Uhrzeit`, h('p', { class: 'soft' }, T`Wähle aus und passe die Zeiten an euren Ablauf an.`), h('div', {}, rows.map((r) => r.el)), btn(T`Übernehmen`, async () => { const list = rows.filter((r) => r.on.checked).map((r) => r.get()); if (list.length && await add(list) !== true) return; d.close(); }, { cls: 'main wide' }));
}

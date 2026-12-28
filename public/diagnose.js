// Verwaltung: Auffälligkeiten aus dem Protokoll, mit der Veranstaltung, die sie betreffen. Nur für die Hauptverwaltung.
import { T, locale } from './i18n.js';
import { api, dayTime, fill, h, icon, plural } from './common.js';

const KIND = { fehler: T`Fehler`, langsam: T`Langsam`, browser: T`Browser`, geraet: T`Bildschirm` };
const TELL = { weg: T`war nicht erreichbar`, koppeln: T`muss neu gekoppelt werden`, abgelehnt: T`hat die Übertragung abgelehnt`, fehler: T`Übertragung fehlgeschlagen` };
const text = (e) => { const m = e.art === 'geraet' && /^(\w+): (\w+)$/.exec(e.text); return m ? `${m[1]}: ${TELL[m[2]] || m[2]}` : e.text; };
export const issues = (l) => h('ul', { class: 'plain small issues' }, l.map((e) => h('li', {}, h('p', {}, h('b', {}, `${KIND[e.art] || e.art}, ${e.anzahl}×: `), text(e)), h('p', { class: 'soft' }, e.ev ? h('a', { href: `#/e/${e.ev.id}/start` }, e.ev.name) : T`Allgemein, keiner Veranstaltung zugeordnet`, `, Version ${e.v}, ${T`zuletzt ${dayTime(Date.parse(e.zuletzt))} Uhr`}`, e.max > 0 && `, ${T`bis zu ${(e.max / 1000).toLocaleString(locale, { maximumFractionDigits: 1 })} Sekunden`}`))));
/** which: { id } für eine einzelne, { trip } für alle Reisen oder alle Veranstaltungen */
export function logPanel(which) {
  const el = h('div', { class: 'panel', hidden: true });
  api('GET', '/api/admin/server/diagnose').then((x) => {
    const mine = x.liste.filter((e) => (which.id ? e.ev?.id === which.id : e.ev && e.ev.trip === Boolean(which.trip))), rest = x.liste.filter((e) => !e.ev), who = new Map(); for (const e of mine) who.set(e.ev.name, (who.get(e.ev.name) || 0) + e.anzahl);
    el.hidden = false;
    fill(el, h('h2', {}, T`Protokoll und Diagnose`), h('p', {}, mine.length ? which.id ? plural(mine.reduce((a, e) => a + e.anzahl, 0), T`Auffälligkeit`, T`Auffälligkeiten`) : T`Betroffen: ${[...who].map(([n, c]) => `${n} (${c})`).join(', ')}` : T`Alles unauffällig`),
      mine.length > 0 && h('details', { open: Boolean(which.id) && mine.length < 6 }, h('summary', {}, T`Auffälliges ansehen`), issues(mine.slice(0, 20))),
      !which.id && rest.length > 0 && h('details', {}, h('summary', {}, T`Allgemeine Meldungen des Servers`), issues(rest.slice(0, 12))),
      h('p', { class: 'small soft' }, T`Gezählt wird seit dem Update auf Version ${x.version}, höchstens sieben Tage.`, ' ', T`Das sieht nur die Hauptverwaltung.`), h('a', { class: 'btn small', href: '#/server' }, icon('server'), T`Zur ganzen Diagnose`));
  }).catch(() => el.remove());
  return el;
}

// Urlaub und Ferien in der Verwaltung: Übersicht einer Reise mit Tagen, Landkarte und Mitreisenden
import { locale, T } from './i18n.js';
import { clock, h, icon, plural } from './common.js';
import { days, fullDay, land, longDay, shortDay } from './tage.js';
import { map } from './landkarte.js';

if (!document.querySelector('link[href*="leaflet.css"]')) document.head.prepend(h('link', { rel: 'stylesheet', href: '/karte/leaflet.css' }));
let chart = null, chartFor = 0;
const left = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** Karte in der Liste aller Reisen */
export const tripCard = (e) => {
  const d = Math.round((e.ends - e.starts) / 864e5), f = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  return h('a', { class: 'tripcard', href: `#/e/${e.id}/start`, style: `--box:${e.hex}` }, h('div', { class: 'pic' }, h('img', { src: e.cover ? `/m/${e.cover}/web` : `/motiv/${/^[a-z]+$/.test(e.look || '') ? e.look : 'urlaub'}.svg`, alt: '', class: e.cover ? '' : 'art' })),
    h('div', { class: 'txt' }, h('h3', {}, e.name), e.place && h('p', { class: 'spots' }, icon('pin'), e.place), h('p', { class: 'small soft' }, T`${f.format(e.starts)} bis ${f.format(e.ends)}, ${plural(d, T`Tag`, T`Tage`)}`), h('p', { class: 'small soft' }, `${T`${e.guests} dabei`}, ${plural(e.media, T`Bild`, T`Bilder`)}`), e.wait > 0 && h('p', { class: 'small' }, h('b', { class: 'waits' }, T`${e.wait} zur Freigabe`))));
};
export function tripStart(D, { show, invite, tiles, notes, end }) {
  const t = D.trip, e = D.event, S = days({ trip: t, media: D.media, event: e }), now = t.today, today = S.list.find((x) => x.day === now), over = now > t.to, crew = D.ranking.length;
  const title = over ? T`Schön war’s` : today ? T`Tag ${today.n} von ${S.list.length}` : T`Noch ${plural(left(now, t.from), T`Tag`, T`Tage`)}`;
  if (chartFor !== e.id) { chart = map({ tiles: t.tiles, credit: t.credit, color: e.color }); chartFor = e.id; }
  if (S.route.length) requestAnimationFrame(() => chart.draw(S.route));
  const fact = (n, l, to) => h(to ? 'a' : 'div', { class: 'fact', href: to }, h('b', { class: 'num' }, n), h('span', {}, l));
  return [notes,
    h('section', { class: 'triphead' }, h('img', { src: `/motiv/${/^[a-z]+$/.test(e.look || '') ? e.look : 'urlaub'}.svg`, alt: '' }), h('div', { class: 'stack' }, h('div', {}, h('p', {}, T`${shortDay(t.from)} bis ${fullDay(t.to)}`), h('h2', {}, title)),
      h('div', { class: 'meter big', role: 'img', 'aria-label': T`Gefüllte Tage: ${S.stats.filled} von ${S.list.length}` }, S.list.map((x) => h('i', { class: `${x.filled ? 'on' : ''} ${x.day === now ? 'now' : ''}` }))),
      h('div', { class: 'row' }, h('a', { class: 'btn main', href: `/e/${e.code}/reise`, target: '_blank' }, icon('book'), T`Reisebuch`), h('button', { type: 'button', class: 'btn', onclick: invite }, icon('share'), T`Mitreisende einladen`)))),
    h('div', { class: 'facts' }, fact(crew, T`Mitreisende`, `#/e/${e.id}/gaeste`), fact(S.media.length, S.media.length === 1 ? T`Bild` : T`Bilder`, `#/e/${e.id}/bilder`), fact(S.stats.towns, S.stats.towns === 1 ? T`Ort` : T`Orte`), fact(S.stats.km.toLocaleString(locale), T`Kilometer`)),
    S.route.length > 0 && h('div', { class: 'panel mapbox' }, h('h2', {}, T`Eure Route`), chart.el, S.stats.lands.length > 0 && h('p', { class: 'small soft' }, S.stats.lands.map(land).join(', '))),
    h('div', { class: 'panel' }, h('h2', {}, T`Tag für Tag`), h('ol', { class: 'daylist' }, S.list.map((x) => { const flat = x.piles.flat(); return h('li', { class: `${x.filled ? 'on' : ''} ${x.day === now ? 'now' : ''}` }, h('span', { class: 'nr' }, x.n), h('div', { class: 'grow' }, h('b', {}, longDay(x.day)), h('p', { class: 'small soft' }, [x.places.map((p) => p.name).slice(0, 3).join(', '), x.media.length && plural(x.media.length, T`Bild`, T`Bilder`), x.notes.length && plural(x.notes.length, T`Notiz`, T`Notizen`)].filter(Boolean).join(' · ') || (x.day > now ? T`Liegt noch vor euch` : T`Noch leer`))),
      flat.length > 0 && h('div', { class: 'minis' }, flat.slice(0, 4).map((m, i) => h('button', { type: 'button', 'aria-label': T`Foto von ${m.name}`, onclick: () => show(flat, i) }, h('img', { src: `/m/${m.id}/thumb`, alt: '', loading: 'lazy' }), m.type === 'video' && h('span', { class: 'tag' }, clock(m.dur)))))); })),
      !over && !today && h('p', { class: 'small soft' }, T`Ab dem ersten Tag füllen alle Mitreisenden das Tagebuch mit Bildern, Orten und Notizen.`)),
    h('h2', {}, T`Mehr für eure Reise`), tiles, end];
}

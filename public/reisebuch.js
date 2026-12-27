// Reisebuch: die Zusammenfassung einer Reise, zum Blättern, Vorführen und Drucken
import { T, locale } from './i18n.js';
import { $, api, avatar, btn, clock, fill, h, icon, plural, viewer } from './common.js';
import { setLook } from './looks.js';
import { map } from './landkarte.js';
import { days, fullDay, land, longDay, shortDay } from './tage.js';
import * as globe from '../../karte/globus.js';

const code = location.pathname.split('/')[2].toUpperCase(), root = `/api/e/${code}`, app = $('#app');
const num = (n) => n.toLocaleString(locale);
let S;
try { S = await api('GET', `${root}/state`); } catch (e) { if ([401, 410].includes(e.status)) location.replace(`/e/${code}`); fill(app, h('div', { class: 'welcome' }, h('h1', {}, T`Keine Verbindung`), h('p', {}, e.message))); throw e; }
if (!S.trip) location.replace(`/e/${code}`);
setLook(S.event); document.title = T`${S.event.name}: Reisebuch`;

const D = days(S), flat = D.list.flatMap((x) => x.piles.flat()), seen = (m) => viewer([...flat], flat.indexOf(m), (x) => [x.cap && h('p', {}, x.cap), h('p', { class: 'small soft' }, [x.name, x.geo?.name].filter(Boolean).join(', '))]);
const flights = [];
/** Weltzoom zwischen zwei Orten, startet, sobald er ins Bild kommt */
function flight(from, to) {
  const c = h('canvas', { class: 'globe', role: 'img', 'aria-label': from ? T`Von ${from.name} nach ${to.name}` : to.name }), again = h('button', { type: 'button', class: 'ibtn again', title: T`Noch einmal`, 'aria-label': T`Noch einmal` }, icon('play'));
  let run = 0; const size = () => { const r = Math.min(2, devicePixelRatio); c.width = Math.max(320, c.clientWidth * r); c.height = Math.max(200, c.clientHeight * r); };
  const play = () => { const my = ++run; size(); return globe.fly(c, from, to, { secs: from ? 5 : 4.5, color: S.event.color, alive: () => my === run }).catch(() => { c.closest('.flight')?.remove(); }); };
  const end = async () => { ++run; size(); globe.draw(c.getContext('2d'), await globe.world(), from, to, 0.5, S.event.color); };
  again.onclick = play; flights.push(end);
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); play(); } }, { threshold: 0.35 }).observe(c);
  return h('div', { class: 'flight' }, c, again, h('p', { class: 'cap' }, from ? T`${from.name} nach ${to.name}, ${num(Math.round(globe.km(from, to)))} km` : [to.name, to.cc && land(to.cc)].filter(Boolean).join(', ')));
}
function pics(piles) {
  const l = piles.map((p) => p[0]);
  return l.length > 0 && h('div', { class: `pics n${Math.min(l.length, 6)}` }, l.map((m) => h('button', { type: 'button', class: m.w > m.h * 1.2 ? 'wide1' : '', 'aria-label': m.cap || T`Foto von ${m.name}`, onclick: () => seen(m) }, h('img', { src: `/m/${m.id}/${m.type === 'video' ? 'poster' : 'web'}`, alt: m.cap || '', loading: 'lazy' }), m.type === 'video' && h('span', { class: 'tag' }, icon('play'), clock(m.dur)), m.cap && h('span', { class: 'pcap' }, m.cap))));
}
const best = [...D.media].filter((m) => m.type === 'photo').sort((a, b) => (b.fav - a.fav) || (b.hearts - a.hearts) || (a.blur - b.blur))[0];
const crew = [...new Map([...S.ranking.map((r) => [r.id, r.name]), ...S.trip.notes.map((n) => [n.g, n.name])])].filter(([id]) => D.media.some((m) => m.g === id) || S.trip.notes.some((n) => n.g === id));
const facts = [[D.list.length, D.list.length === 1 ? T`Tag` : T`Tage`], [D.media.length, D.media.length === 1 ? T`Bild` : T`Bilder`], D.stats.towns && [D.stats.towns, D.stats.towns === 1 ? T`Ort` : T`Orte`], D.stats.lands.length && [D.stats.lands.length, D.stats.lands.length === 1 ? T`Land` : T`Länder`], D.stats.km > 0 && [num(D.stats.km), T`Kilometer`], S.trip.notes.length && [S.trip.notes.length, S.trip.notes.length === 1 ? T`Notiz` : T`Notizen`]].filter(Boolean);
let at = null;
const chapters = D.list.map((x) => {
  // Der erste Halt des Tages, der weit genug weg ist, bekommt einen Flug
  const hops = [], stops = x.media.filter((m) => m.geo?.name).map((m) => m.geo); if (x.own && !stops.length) stops.push(x.own);
  for (const p of stops) if (p.name && (!at || globe.km(at, p) > 30)) { hops.push(flight(at, p)); at = p; }
  if (!x.filled && x.day > S.trip.today) return null;
  return [hops.slice(-2), h('section', { class: 'chapter' }, h('header', {}, h('p', { class: 'nr' }, T`Tag ${x.n}`), h('h2', {}, longDay(x.day)), x.places.length > 0 && h('p', { class: 'spots' }, icon('pin'), x.places.map((p) => p.name).join(', '))),
    x.notes.map((n) => h('blockquote', {}, h('p', {}, n.text), h('footer', {}, n.name))), pics(x.piles), !x.filled && h('p', { class: 'soft' }, T`Zu diesem Tag hat niemand etwas eingetragen.`))];
});
const chart = D.route.length > 0 && map({ tiles: S.trip.tiles, credit: S.trip.credit, color: S.event.color });
fill(app, h('main', { class: 'book' },
  h('header', { class: 'cover' }, best && h('img', { src: `/m/${best.id}/web`, alt: '' }), h('div', {}, h('h1', { lang: 'de' }, S.event.name), h('p', {}, T`${shortDay(S.trip.from)} bis ${fullDay(S.trip.to)}`), S.event.place && h('p', {}, S.event.place))),
  h('nav', { class: 'row noprint' }, h('a', { class: 'btn', href: `/e/${code}` }, icon('back'), T`Zur Galerie`), h('a', { class: 'btn', href: `/e/${code}/live` }, icon('play'), T`Als Slideshow`), btn(T`Als PDF oder drucken`, print1, { ic: 'printer' })),
  h('div', { class: 'facts' }, facts.map(([n, t]) => h('div', {}, h('b', {}, n), t))),
  S.trip.today <= S.trip.to && h('p', { class: 'note noprint' }, T`Die Reise läuft noch. Das Buch füllt sich mit jedem Eintrag weiter.`),
  chart && h('section', { class: 'route' }, h('h2', {}, T`Unsere Route`), chart.el),
  D.media.length || S.trip.notes.length ? chapters : h('p', { class: 'soft', style: 'padding:30px 0' }, T`Noch ist das Buch leer. Es füllt sich mit euren Bildern und Notizen.`),
  crew.length > 0 && h('section', { class: 'chapter crew' }, h('h2', {}, T`Dabei waren`), h('div', { class: 'row' }, crew.map(([id, name]) => h('div', { class: 'who1' }, avatar(name), h('b', {}, name), h('span', { class: 'small soft' }, plural(D.media.filter((m) => m.g === id).length, T`Bild`, T`Bilder`))))))));
if (chart) chart.draw(D.route);
/** Für den Druck alle Bilder laden und die Flüge auf ein Standbild stellen */
async function print1(e) {
  const b = e.currentTarget; b.disabled = true;
  document.querySelectorAll('img[loading]').forEach((i) => { i.loading = 'eager'; });
  await Promise.all(flights.map((f) => f().catch(() => {})));
  await Promise.race([Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; })))), new Promise((ok) => { setTimeout(ok, 30000); })]);
  b.disabled = false; print();
}

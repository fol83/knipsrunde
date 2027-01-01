// Verwaltung: Bericht einer Veranstaltung mit Verlauf, Blickwinkeln, Auszeichnungen und Vergleich. Zum Ansehen, Drucken und als Tabelle.
import { T, locale } from './i18n.js';
import { api, btn, clock, day, dayTime, fill, h, icon, plural, time, viewer } from './common.js';

const num = (n, d = 0) => n.toLocaleString(locale, { maximumFractionDigits: d }), pct = (a, b) => (b ? `${Math.round(a / b * 100)} %` : '0 %');
const size = (b) => (b >= 1024 ** 3 ? `${num(b / 1024 ** 3, 1)} GB` : `${num(Math.max(b ? 1 : 0, b / 1024 ** 2))} MB`);
const dayName = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }), onDay = (d) => dayName.format(Date.parse(`${d}T12:00:00Z`));
const panel = (title, info, ...kids) => h('section', { class: `panel rep ${title === T`Zum Weiterrechnen` ? 'noprint' : ''}` }, h('div', {}, h('h2', {}, title), info && h('p', { class: 'small soft' }, info)), kids);
const AWARDS = {
  bilder: ['camera', T`Fleißigster Finger`, (a) => plural(a.n, T`Bild`, T`Bilder`)], herzen: ['heart', T`Liebling der Runde`, (a) => T`${num(a.n)} Herzen bekommen`], schnitt: ['star', T`Bestes Auge`, (a) => T`im Schnitt ${num(a.n, 1)} Herzen je Bild`],
  filme: ['video', T`Filmstar hinter der Kamera`, (a) => plural(a.n, T`Video`, T`Videos`)], aufgaben: ['flag', T`Aufgabenjäger`, (a) => T`${a.n} Challenges geschafft`], erstes: ['bolt', T`Eisbrecher`, (a) => T`das erste Bild, um ${time(a.at)} Uhr`], eule: ['clock', T`Nachteule`, (a) => T`${plural(a.n, T`Bild`, T`Bilder`)} in der letzten Stunde`],
};
const WAYS = { wlan: T`Im WLAN`, nah: T`Im WLAN über das Internet`, tailscale: T`Von unterwegs`, tunnel: T`Von unterwegs`, netz: T`Von unterwegs` };

/** Balken je Zeitabschnitt. Der Wert steht über dem höchsten, alle anderen zeigt ein Tipp oder die Tabelle. */
function chart(c) {
  const from = (b) => (c.step ? time(b.t) : onDay(b.t)), label = (b) => (c.step ? T`${time(b.t)} bis ${time(b.t + c.step * 6e4)}` : onDay(b.t)), every = Math.max(1, Math.ceil(c.bars.length / 6));
  const say = h('p', { class: 'small soft num', 'aria-live': 'polite' }), rest = () => { say.textContent = T`Am meisten los: ${label(c.peak)}, ${plural(c.peak.n, T`Bild`, T`Bilder`)}`; }, tell = (b) => { say.textContent = `${label(b)}: ${plural(b.n, T`Bild`, T`Bilder`)}`; }; rest(); addEventListener('beforeprint', rest);
  const bars = h('div', { class: 'cbars', onpointerleave: rest }, c.bars.map((b) => h('button', { type: 'button', tabindex: '-1', class: b.t === c.peak.t ? 'peak' : '', 'aria-hidden': 'true', onpointerenter: () => tell(b), onclick: () => tell(b) }, h('i', { style: `height:${b.n ? Math.max(2, b.n / c.peak.n * 100) : 0}%` }, b.t === c.peak.t && h('b', { class: 'num' }, num(b.n))))));
  return [say, h('div', { class: 'cplot', role: 'img', 'aria-label': say.textContent }, bars, h('div', { class: 'caxis small soft num', 'aria-hidden': 'true' }, c.bars.map((b, i) => h('span', {}, i % every === 0 && h('em', {}, from(b)))))),
    h('details', { class: 'noprint' }, h('summary', {}, T`Als Tabelle`), h('table', { class: 'reptable' }, h('thead', {}, h('tr', {}, h('th', {}, T`Zeit`), h('th', {}, T`Bilder`))), h('tbody', {}, c.bars.filter((b) => b.n).map((b) => h('tr', {}, h('td', {}, label(b)), h('td', {}, num(b.n)))))))];
}
const row = (name, info, n, share) => h('div', { class: 'rank' }, h('div', { class: 'grow' }, h('b', {}, name), info && h('p', { class: 'small soft' }, info), share !== undefined && h('div', { class: 'meter' }, h('i', { style: `width:${Math.round(share * 100)}%` }))), h('span', { class: 'num' }, n));

/** D: Daten der Verwaltung, url: Adresse der Schnittstelle, kept: zuletzt geladener Bericht, damit beim Neuzeichnen nichts flackert */
let kept = null;
export function reportView(D, url) {
  const el = h('div', { class: 'stack report', 'data-tour': 'bericht' }, kept?.id === D.event.id ? kept.nodes : h('div', { class: 'spin', role: 'progressbar', 'aria-label': T`Bitte warten` }));
  const load = () => api('GET', url('/bericht')).then((r) => { kept = { id: D.event.id, nodes: draw(r, D, url, load) }; fill(el, kept.nodes); }).catch((e) => fill(el, h('p', { class: 'note' }, e.message)));
  load(); return el;
}
function draw(r, D, url, reload) {
  const e = r.event, t = r.traffic, ways = Object.entries(t.ways).reduce((a, [k, n]) => a.set(WAYS[k] || k, (a.get(WAYS[k] || k) || 0) + n), new Map());
  const see = (pics, i) => viewer(pics.map((p) => ({ ...p, st: 'ready', cap: '', w: 0, h: 0, ...D.media.find((m) => m.id === p.id) })), i, (m) => [m.cap && h('p', {}, m.cap), h('p', { class: 'small soft' }, `${m.name}, ${dayTime(m.at)}`)]);
  const shots = (pics, cls, text) => h('div', { class: cls }, pics.map((p, i) => h('button', { type: 'button', 'aria-label': T`Foto von ${p.name}`, onclick: () => see(pics, i) }, h('img', { src: `/m/${p.id}/thumb`, alt: '', decoding: 'async' }), h('span', {}, text(p)))));
  const fact = (n, l) => h('div', { class: 'fact' }, h('b', { class: 'num' }, n), h('span', {}, l)), head = h('div', { class: 'rephead' }, h('div', { class: 'grow' }, h('h2', { lang: 'de', class: 'onpaper' }, e.name), h('p', { class: 'soft' }, [day(e.starts), e.trip && day(e.ends), e.place].filter(Boolean).join(', ')), h('p', { class: 'small soft' }, e.running ? T`Zwischenstand von ${time(r.at)} Uhr` : T`Stand ${dayTime(r.at)} Uhr`)),
    h('div', { class: 'row noprint' }, e.running && btn(T`Aktualisieren`, reload, { ic: 'flip', cls: 'small' }), r.media > 0 && btn(T`Drucken oder als PDF`, () => print(), { ic: 'printer', cls: 'small main' })));
  if (!r.media) return [head, h('div', { class: 'empty' }, h('h2', {}, T`Noch nichts zu berichten`), h('p', { class: 'soft' }, T`Sobald die ersten Bilder da sind, entsteht hier der Bericht von selbst.`))];
  const c = r.care, care = [[c.similar, T`ähnliche Bilder liegen in Stapeln`], [c.wait, T`warten auf Freigabe`], [c.hidden, T`ausgeblendet`], [c.adult, T`erst ab 18 sichtbar`], [c.failed, T`nicht lesbar`]].filter(([n]) => n);
  const most = Math.max(1, ...r.before.map((b) => b.media)), per = (b) => (b.active ? b.media / b.active : 0);
  return [head,
    h('div', { class: 'facts' }, fact(num(r.media), T`Bilder und Videos`), fact(num(r.hearts), T`Herzen`), fact(pct(r.active, r.guests), T`haben mitgeknipst, ${num(r.active)} von ${num(r.guests)}`), fact(num(r.media / Math.max(1, r.active + (r.box ? 1 : 0)), 1), T`Bilder je Knipser`), r.span && !e.trip && fact(T`${num((r.span.last - r.span.first) / 36e5, 1)} Std.`, T`vom ersten bis zum letzten Bild`), r.videos > 0 && fact(clock(r.secs), T`Minuten Film in ${plural(r.videos, T`Video`, T`Videos`)}`)),
    r.curve && panel(T`So lief es`, e.trip ? T`Bilder je Tag` : r.curve.step ? T`Bilder je ${r.curve.step} Minuten` : T`Bilder je Tag`, chart(r.curve), r.outside > 0 && h('p', { class: 'small soft' }, T`${plural(r.outside, T`Bild`, T`Bilder`)} von einem anderen Tag fehlen in dieser Kurve.`)),
    r.moments.length > 0 && panel(T`Blickwinkel`, T`Derselbe Moment, gleichzeitig von mehreren Gästen geknipst.`, r.moments.map((m) => h('div', { class: 'moment' }, h('p', {}, h('b', { class: 'num' }, T`${time(m.from)} Uhr`), ` · ${T`${m.people} Blickwinkel in zwei Minuten`}`), shots(m.pics, 'angles', (p) => p.name)))),
    r.awards.length > 0 && panel(T`Auszeichnungen`, T`Zum Vorlesen oder für die Dankeskarte.`, h('div', { class: 'awards' }, r.awards.map((a) => { const [ic, title, info] = AWARDS[a.k]; return h('div', {}, h('span', { class: 'mark' }, icon(ic)), h('div', {}, h('p', { class: 'small soft' }, title), h('b', {}, a.name), h('p', { class: 'small' }, info(a)))); }))),
    r.top.length > 0 && panel(T`Die beliebtesten Bilder`, T`${num(r.loved)} von ${num(r.media)} Bildern haben mindestens ein Herz.`, shots(r.top, 'angles top6', (p) => `♥ ${num(p.hearts)} · ${p.name}`)),
    r.tasks.length > 0 && panel(T`Challenges`, T`Wie viele Gäste mitgemacht haben und wer zuerst da war.`, h('div', {}, r.tasks.map((x) => row(x.title, x.first ? T`Zuerst ${x.first.name}, ${dayTime(x.first.at)} Uhr. ${plural(x.media, T`Bild`, T`Bilder`)}.` : T`Noch kein Bild`, T`${num(x.guests)} dabei`, r.guests ? x.guests / r.guests : 0)))),
    r.places.length > 0 && e.trip && panel(T`Orte`, T`Wo die meisten Bilder entstanden sind.`, h('div', {}, r.places.map((p) => row(p.name, '', num(p.n), p.n / r.places[0].n)))),
    r.before.length > 1 && panel(e.trip ? T`Im Vergleich mit anderen Reisen` : T`Im Vergleich mit anderen Feiern`, T`Die letzten fünf, die du verwaltest.`, h('div', { class: 'scroll' }, h('table', { class: 'reptable' }, h('thead', {}, h('tr', {}, [T`Name`, T`Gäste`, T`Mitgeknipst`, T`Bilder`, T`Je Knipser`, T`Herzen`].map((x) => h('th', {}, x)))), h('tbody', {}, r.before.map((b, i) => h('tr', { class: i ? '' : 'me' }, h('td', {}, h('b', {}, b.name), h('div', { class: 'meter' }, h('i', { style: `width:${Math.max(1, b.media / most * 100)}%` })), h('small', { class: 'soft' }, day(b.starts))), h('td', {}, num(b.guests)), h('td', {}, pct(b.active, b.guests)), h('td', {}, num(b.media)), h('td', {}, num(per(b), 1)), h('td', {}, num(b.hearts)))))))),
    h('div', { class: 'cols' }, panel(T`Bilder im Einzelnen`, '', h('ul', { class: 'plain repfacts' }, [[num(r.photos), T`Fotos`], [num(r.videos), T`Videos`], [num(r.captions), T`mit Bildtext`], r.box > 0 && [num(r.box), T`aus der Fotobox`], r.prints > 0 && [num(r.prints), T`gedruckt`], [size(r.bytes), T`Originale auf deinem Server`], ...care.map(([n, l]) => [num(n), l])].filter(Boolean).map(([n, l]) => h('li', {}, h('b', { class: 'num' }, n), ' ', l)))),
      panel(T`Übertragen`, '', h('ul', { class: 'plain repfacts' }, [[size(t.up), T`hochgeladen`], [size(t.down), T`angesehen und heruntergeladen`], ...[...ways].map(([l, n]) => [num(n), `${plural(n, T`Gast`, T`Gäste`).replace(/^\S+\s/, '')}: ${l}`])].map(([n, l]) => h('li', {}, h('b', { class: 'num' }, n), ' ', l))))),
    panel(T`Zum Weiterrechnen`, T`Öffnet sich in Excel, Numbers und LibreOffice.`, h('div', { class: 'row noprint' }, h('a', { class: 'btn small', href: url('/bericht/gaeste.csv'), download: '' }, icon('download'), T`Gäste als Tabelle`), h('a', { class: 'btn small', href: url('/bericht/bilder.csv'), download: '' }, icon('download'), T`Bilder als Tabelle`)), h('p', { class: 'small soft' }, T`Über einzelne Gäste steht im Bericht nur, was alle in der Galerie sehen. Wer wem ein Herz gegeben oder wer nichts geknipst hat, zeigt er nicht.`))];
}

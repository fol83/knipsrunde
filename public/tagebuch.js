// Reiter „Reise“ in der Gäste-App: Tage füllen, Orte eintragen, Landkarte
import { T, locale } from './i18n.js';
import { api, attempt, btn, clock, fill, h, icon, plural, sheet, toast } from './common.js';
import { map } from './landkarte.js';
import { days, land, longDay } from './tage.js';

let chart = null, all = false;
export function journal(S, { root, code, show, add, redraw }) {
  const t = S.trip, D = days(S), now = t.today, past = D.list.filter((x) => x.day <= now).reverse(), ahead = D.list.length - past.length, today = D.list.find((x) => x.day === now);
  chart ??= map({ tiles: t.tiles, credit: t.credit, color: S.event.color });
  if (D.route.length) requestAnimationFrame(() => chart.draw(D.route));
  const pct = Math.round(D.stats.filled / D.list.length * 100), over = now > t.to;
  return h('div', { class: 'pad stack trip' },
    h('div', { class: 'panel' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('h2', {}, over ? T`Die Reise ist vorbei` : today ? T`Tag ${today.n} von ${D.list.length}` : T`Bald geht es los`), h('p', { class: 'soft' }, T`Gefüllte Tage: ${D.stats.filled} von ${D.list.length}`))),
      h('div', { class: 'meter big', role: 'img', 'aria-label': `${pct} %` }, D.list.map((x) => h('i', { class: `${x.filled ? 'on' : ''} ${x.day === now ? 'now' : ''}` }))),
      h('a', { class: `btn wide ${over ? 'main' : ''}`, href: `/e/${code}/reise` }, icon('book'), over ? T`Reisebuch ansehen` : T`Reisebuch, Stand heute`)),
    D.route.length > 0 && h('div', { class: 'panel mapbox' }, chart.el, h('p', { class: 'small soft' }, [D.stats.towns && plural(D.stats.towns, T`Ort`, T`Orte`), D.stats.lands.length && D.stats.lands.map(land).join(', '), D.stats.km > 0 && T`${D.stats.km.toLocaleString(locale)} km Luftlinie`].filter(Boolean).join(' · '))),
    past.map((x) => card(x, S, { root, show, add })),
    ahead > 0 && h('p', { class: 'soft small', style: 'text-align:center' }, past.length ? T`Noch ${plural(ahead, T`Tag`, T`Tage`)} vor euch` : T`Ab dem ersten Tag könnt ihr hier Bilder, Orte und Notizen eintragen.`),
    D.other.length > 0 && h('p', { class: 'soft small' }, T`Außerhalb des Zeitraums und deshalb nur in der Galerie: ${plural(D.other.length, T`Bild`, T`Bilder`)}`));
}
function card(x, S, { root, show, add }) {
  const flat = x.piles.flat(), mine = x.notes.find((n) => n.g === S.me.id), can = S.event.uploads;
  return h('section', { class: `panel day ${x.filled ? '' : 'empty1'}` },
    h('div', { class: 'row' }, h('div', { class: 'grow' }, h('p', { class: 'small soft' }, T`Tag ${x.n}`), h('h3', {}, longDay(x.day))), h('button', { type: 'button', class: 'btn small', onclick: () => townSheet(x, root) }, icon('pin'), x.places.length ? x.places.slice(0, 2).map((p) => p.name).join(', ') + (x.places.length > 2 ? ` +${x.places.length - 2}` : '') : T`Ort eintragen`)),
    x.piles.length > 0 && h('div', { class: 'strip' }, x.piles.map((p) => h('button', { type: 'button', class: `cell ${p.length > 1 ? 'pile' : ''}`, 'aria-label': T`Ansehen: ${p[0].name}`, onclick: () => show(flat, flat.indexOf(p[0])) }, h('img', { src: `/m/${p[0].id}/thumb`, alt: '', loading: 'lazy' }), p[0].type === 'video' && h('span', { class: 'tag' }, clock(p[0].dur)), p.length > 1 && h('span', { class: 'tag many' }, icon('images'), p.length)))),
    x.notes.map((n) => h('blockquote', {}, h('p', {}, n.text), h('footer', { class: 'small soft' }, n.name))),
    !x.filled && h('p', { class: 'soft' }, T`Dieser Tag ist noch leer. Was habt ihr erlebt?`),
    h('div', { class: 'row' }, btn(mine ? T`Notiz ändern` : T`Notiz schreiben`, () => noteSheet(x, mine, root), { ic: 'edit', cls: 'small' }), can && btn(T`Bilder ergänzen`, () => add(x.day), { ic: 'plus', cls: 'small' })));
}
function noteSheet(x, mine, root) {
  const t = h('textarea', { maxlength: 1500, rows: 6, placeholder: T`Was war heute das Schönste?` }, mine?.text || '');
  const d = sheet(longDay(x.day), h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); await api('PUT', `${root}/day/${x.day}`, { text: t.value }); d.close(); toast(t.value.trim() ? T`Eingetragen` : T`Gelöscht`); }) }, h('label', { class: 'f' }, T`Deine Notiz`, h('small', {}, T`Alle Mitreisenden können sie lesen, sie kommt ins Reisebuch.`), t), btn(T`Speichern`, null, { type: 'submit', cls: 'main wide' })));
  setTimeout(() => t.focus(), 50);
}
function townSheet(x, root) {
  const q = h('input', { type: 'search', autocomplete: 'off', placeholder: T`Stadt oder Dorf`, 'aria-label': T`Ort suchen`, oninput: () => { clearTimeout(timer); timer = setTimeout(find, 200); } }), out = h('div', { class: 'group towns' }); let timer, run = 0;
  const save = (p) => attempt(async () => { await api('PUT', `${root}/day/${x.day}/place`, p || {}); d.close(); });
  async function find() { const my = ++run, l = q.value.trim().length > 1 ? await api('GET', `${root}/towns?q=${encodeURIComponent(q.value)}`).catch(() => []) : []; if (my === run) fill(out, l.map((p) => h('button', { type: 'button', class: 'btn wide', onclick: save(p) }, h('b', {}, p.name), ` ${land(p.cc)}`)), !l.length && q.value.trim().length > 1 && h('p', { class: 'soft' }, T`Kein Ort gefunden. Versuch die nächste größere Stadt.`)); }
  const d = sheet(T`Wo wart ihr?`, h('p', { class: 'small soft' }, T`Fotos mit Standort ordnen sich von selbst zu. Der eingetragene Ort gilt für Bilder ohne Standort.`), q, out, x.own && btn(T`${x.own.name} entfernen`, save(null), { ic: 'trash', cls: 'wide' }));
  setTimeout(() => q.focus(), 50);
}

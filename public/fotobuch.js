// Fotobuch: die besten Fotos auswählen und als Paket für jeden Anbieter herunterladen
import { locale, T } from './i18n.js';
import { api, attempt, btn, fill, h, icon, plural, stack } from './common.js';

const dayKey = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short' }), hour = 36e5;
/** Fotos, die sich zum Drucken eignen: freigegeben, scharf, je Serie nur das beste */
export const printable = (D) => stack(D.media.filter((m) => m.type === 'photo' && m.st === 'ready' && m.ok && !m.hid && !m.adult && !m.sus)).map((p) => p[0]);
/** Beste Auswahl, gleichmäßig über Tage oder Stunden verteilt: Favoriten zuerst, dann Herzen, dann Schärfe */
export function choose(list, n, trip) {
  if (list.length <= n) return new Set(list.map((m) => m.id));
  const score = (m) => (m.fav ? 1000 : 0) + m.hearts * 10 + Math.min(5, (m.blur || 0) * 5) - (m.w * m.h < 15e5 ? 200 : 0), by = new Map();
  for (const m of list) { const k = trip ? dayKey.format(m.at) : Math.floor(m.at / hour); if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
  const piles = [...by.values()].map((l) => l.sort((a, b) => score(b) - score(a))), out = new Set(list.filter((m) => m.fav).slice(0, n).map((m) => m.id));
  for (let i = 0; out.size < n && i < list.length; i++) for (const p of piles) if (p[i] && out.size < n) out.add(p[i].id);
  return out;
}
const SHOPS = () => [
];
export function bookView(D, url) {
  const list = printable(D).sort((a, b) => a.at - b.at), trip = Boolean(D.event.trip), favs = list.filter((m) => m.fav).length;
  if (!list.length) return h('div', { class: 'empty' }, h('h2', {}, T`Noch keine Fotos für ein Buch`), h('p', { class: 'soft' }, T`Sobald freigegebene Fotos da sind, stellst du hier dein Fotobuch zusammen.`));
  const sizes = [[40, T`Klein, etwa 40 Fotos`, T`rund 26 Seiten`], [80, T`Mittel, etwa 80 Fotos`, T`rund 40 Seiten`], [150, T`Groß, etwa 150 Fotos`, T`rund 70 Seiten`], favs > 0 && [0, T`Nur Favoriten`, plural(favs, T`Foto`, T`Fotos`)], [1e6, T`Alle geeigneten`, plural(list.length, T`Foto`, T`Fotos`)]].filter((x) => x && (x[0] < list.length || [0, 1e6].includes(x[0])));
  let size = sizes.find((x) => x[0] > 0)[0], chosen; const grid = h('div', { class: 'grid pickgrid' }), sum = h('b', {}), get = btn(T`Paket herunterladen`, null, { ic: 'download', cls: 'main' });
  const cells = new Map(list.map((m) => [m.id, h('button', { type: 'button', class: 'cell', 'aria-label': T`Foto von ${m.name}`, onclick: () => { chosen.has(m.id) ? chosen.delete(m.id) : chosen.add(m.id); mark(); } }, h('img', { src: `/m/${m.id}/thumb`, alt: '', loading: 'lazy' }), m.w * m.h < 15e5 && h('span', { class: 'tag' }, T`Klein`), h('span', { class: 'tick' }, icon('check')))]));
  const mark = () => { for (const [id, el] of cells) el.setAttribute('aria-pressed', String(chosen.has(id))); sum.textContent = T`${plural(chosen.size, T`Foto`, T`Fotos`)} ausgewählt`; get.disabled = !chosen.size; };
  const pick = () => { chosen = size === 0 ? new Set(list.filter((m) => m.fav).map((m) => m.id)) : choose(list, size, trip); mark(); };
  const kinds = h('div', { class: 'choices', role: 'radiogroup', 'aria-label': T`Umfang` }, sizes.map(([n, t, i]) => h('label', {}, h('input', { type: 'radio', name: 'umfang', checked: n === size, onchange: () => { size = n; pick(); } }), h('span', {}, h('b', {}, t), h('small', {}, i)))));
  get.addEventListener('click', attempt(async () => { const { sel } = await api('POST', url('/pick'), { ids: [...chosen] }); h('a', { href: url(`/fotobuch?sel=${sel}`), download: '' }).click(); }));
  if (trip) { let last = ''; const f = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }); fill(grid, list.flatMap((m) => { const d = dayKey.format(m.at), head = d !== last && h('h3', { class: 'gridday' }, f.format(m.at)); last = d; return [head, cells.get(m.id)]; })); } else fill(grid, [...cells.values()]);
  pick();
  const step = (n, t, ...x) => h('div', { class: 'panel' }, h('h2', {}, `${n}. ${t}`), x);
  return [h('p', { class: 'soft' }, T`Aus euren besten Bildern wird ein gedrucktes Buch. Die Knipsrunde stellt sie zusammen, den Druck übernimmt ein Anbieter deiner Wahl.`),
    h('div', { class: 'cols' }, step(1, T`Wie dick soll es werden?`, kinds, h('p', { class: 'small soft' }, T`Ausgewählt werden Favoriten und Bilder mit Herzen, gut über die Zeit verteilt. Doppelte, unscharfe und zurückgehaltene bleiben draußen. Die Seitenzahl ist nur ein Anhaltspunkt.`)),
      step(2, T`Paket herunterladen`, sum, get, h('p', { class: 'small soft' }, T`Eine ZIP-Datei mit Fotos in voller Größe als JPEG, der Reihe nach nummeriert und mit Aufnahmedatum. Dazu eine Textdatei mit Bildunterschriften${trip ? T`, Orten und Notizen` : ''} zum Hineinkopieren. Bei vielen iPhone-Fotos dauert es etwas.`), trip && h('a', { class: 'btn', href: `/e/${D.event.code}/reise`, target: '_blank' }, icon('book'), T`Reisebuch ansehen und als PDF sichern`))),
    step(3, T`Beim Anbieter gestalten`, h('p', {}, T`Entpacke die ZIP-Datei am Computer. Alle Anbieter haben einen Assistenten, der die Fotos von selbst auf die Seiten verteilt:`), h('div', {}, SHOPS().map(([n, u, t]) => h('div', { class: 'rank' }, h('div', { class: 'grow' }, h('b', {}, n), h('p', { class: 'small soft' }, t)), h('a', { class: 'btn small', href: u, target: '_blank', rel: 'noopener noreferrer' }, T`Öffnen`)))), h('p', { class: 'small soft' }, T`Sortiere dort nach Aufnahmedatum oder Dateiname, dann stimmt die Reihenfolge. Die Knipsrunde hat mit den Anbietern nichts zu tun und bekommt nichts dafür.`)),
    h('div', { class: 'panel' }, h('h2', {}, T`Sicher bestellen`), h('ul', { class: 'plain small' }, [T`Es geht nichts von allein an einen Anbieter. Du lädst die Bilder selbst dort hoch, erst dann verlassen sie deinen Server.`, T`Standorte und Gerätedaten sind aus den Fotos im Paket entfernt.`, T`Frage alle, die groß zu sehen sind, bevor du Bücher verschenkst oder verkaufst. Bei Kindern die Eltern.`, T`Lade Software und Apps nur von der Seite des Anbieters oder aus dem App-Store.`, T`Lösche dein Projekt und die Bilder beim Anbieter, wenn das Buch angekommen ist.`].map((t) => h('li', {}, t)))),
    h('details', { class: 'panel' }, h('summary', {}, T`Auswahl ansehen und ändern`), h('p', { class: 'small soft', style: 'padding-top:10px' }, T`Tippe Bilder an, um sie dazuzunehmen oder wegzulassen.`), grid)];
}

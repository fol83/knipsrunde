// Hilfe und Handbuch: Die Texte stehen in hilfe/de.md und hilfe/en.md und werden hier angezeigt und durchsucht
import { lang, T } from './i18n.js';
import { $, at, btn, fill, h, icon, langPick } from './common.js';
const guest = new URLSearchParams(location.search).has('gast');
import { tourList } from './touren.js';
const load = async (l) => { const r = await fetch(at(`/hilfe/${l}.md`)); return r.ok ? r.text() : ''; };
// Deutsch und Englisch haben das ganze Handbuch. Andere Sprachen haben die wichtigsten Kapitel, der Rest folgt auf Englisch.
const mine = await load(lang), full = ['de', 'en'].includes(lang) ? '' : await load('en');

/** Fett, Code und sonst nichts. Alles läuft über textContent. */
const inline = (t) => t.split(/(\*\*[^*]+\*\*|`[^`]+`|https:\/\/github\.com\/[\w/-]+)/).filter(Boolean).map((x) => (x.startsWith('**') ? h('b', {}, x.slice(2, -2)) : x.startsWith('`') ? h('code', {}, x.slice(1, -1)) : /^https:/.test(x) ? h('a', { href: x, target: '_blank', rel: 'noopener' }, x) : x));
/** Bildschirmfoto aus einer Zeile wie ![Text](bilder/de/a-start.webp). Antippen zeigt es groß. */
const PHONE = /\/g-/;
function shot(line) {
  const m = line.match(/^\[([^\]]*)\]\((bilder\/[\w/-]+\.webp)\)/); if (!m) return null; const [, text, file] = m, phone = PHONE.test(file);
  return h('figure', { class: phone ? 'shot phone' : 'shot' }, h('button', { type: 'button', 'aria-label': T`${text}, vergrößern`, onclick: () => zoom(file, text) }, h('img', { src: `/hilfe/${file}`, alt: text, width: phone ? 640 : 1360, height: phone ? 1280 : /tv-/.test(file) ? 765 : /box-/.test(file) ? 945 : 882, loading: guest ? 'eager' : 'lazy', decoding: 'async' })), h('figcaption', {}, text));
}
function zoom(file, text) {
  const d = h('dialog', { class: 'zoom', 'aria-label': text, onclick: () => d.close(), onclose: () => d.remove() }, h('button', { type: 'button', class: 'icon', 'aria-label': T`Schließen` }, icon('close')), h('img', { src: `/hilfe/${file}`, alt: text }), h('p', {}, text));
  document.body.append(d); d.showModal();
}
function blocks(lines) {
  const out = []; let i = 0; const take = (re) => { const l = []; while (i < lines.length && re.test(lines[i])) l.push(lines[i++].replace(re, '')); return l; };
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) i++;
    else if (/^- /.test(l)) out.push(h('ul', {}, take(/^- /).map((x) => h('li', {}, inline(x)))));
    else if (/^\d+\. /.test(l)) out.push(h('ol', {}, take(/^\d+\. /).map((x) => h('li', {}, inline(x)))));
    else if (/^> /.test(l)) out.push(h('p', { class: 'note' }, inline(take(/^> /).join(' '))));
    else if (/^\|/.test(l)) { const rows = take(/^\|/).filter((r) => !/^[-|: ]+$/.test(r)).map((r) => r.replace(/\|\s*$/, '').split('|').map((c) => c.trim())); out.push(h('div', { class: 'tablebox' }, h('table', {}, h('thead', {}, h('tr', {}, rows[0].map((c) => h('th', {}, inline(c))))), h('tbody', {}, rows.slice(1).map((r) => h('tr', {}, r.map((c) => h('td', {}, inline(c))))))))); }
    else if (/^!\[/.test(l)) out.push(h('div', { class: 'shots' }, take(/^!(?=\[)/).map(shot)));
    else { out.push(h('p', {}, inline(l))); i++; }
  }
  return out;
}
const parse = (src) => src.split(/^# /m).slice(1).map((g) => { const [head, ...rest] = g.split(/^## /m); return { title: head.trim(), topics: rest.map((t) => { const [first, ...lines] = t.split('\n'), m = first.match(/^\[([\w-]+)\] (.*)$/); return { id: m[1], title: m[2], el: h('article', { class: 'topic', id: m[1] }, h('h3', {}, m[2]), blocks(lines)), text: `${m[2]} ${lines.join(' ').replace(/\(bilder\/[^)]*\)/g, '')}`.toLowerCase() }; }) }; }).filter((g) => !guest || g.topics[0].id.startsWith('gast'));
let groups = parse(mine);
if (full) { const have = new Set(groups.flatMap((g) => g.topics.map((t) => t.id))), rest = parse(full).map((g) => ({ ...g, topics: g.topics.filter((t) => !have.has(t.id)) })).filter((g) => g.topics.length); if (rest.length) rest[0].note = T`Die folgenden Kapitel gibt es nur auf Englisch.`; groups = guest ? groups : [...groups, ...rest]; if (!mine) groups = parse(full); }
if (!guest) groups.splice(1, 0, { title: T`Schritt für Schritt erklärt`, topics: [{ id: 'touren', title: T`Geführte Touren`, el: h('article', { class: 'topic', id: 'touren' }, h('h3', {}, T`Geführte Touren`), h('p', {}, T`Klappe ein Thema auf und lies die Schritte. Mit „Zeig es mir“ führt dich die Verwaltung an die richtigen Stellen.`), tourList()), text: 'tutorial tour '+tourList().textContent.toLowerCase() }] });

const q = h('input', { type: 'search', placeholder: T`Suchen, zum Beispiel Gäste-WLAN`, 'aria-label': T`Hilfe durchsuchen`, autocomplete: 'off' }), doc = h('div', { class: 'doc' }), links = h('nav', { 'aria-label': T`Inhalt` });
const toc = h('details', { class: 'toc', open: matchMedia('(min-width: 900px)').matches }, h('summary', {}, T`Inhalt`), links);
const paint = () => {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean), hit = groups.map((g) => ({ ...g, topics: g.topics.filter((t) => words.every((w) => t.text.includes(w))) })).filter((g) => g.topics.length);
  fill(links, hit.map((g) => [h('b', {}, g.title), g.topics.map((t) => h('a', { href: `#${t.id}`, onclick: () => { if (innerWidth < 900) toc.open = false; } }, t.title))]));
  fill(doc, hit.length ? hit.map((g) => h('section', {}, g.note && h('p', { class: 'note' }, g.note), h('h2', {}, g.title), g.topics.map((t) => t.el))) : h('div', { class: 'empty' }, h('h2', {}, T`Nichts gefunden`), h('p', { class: 'soft' }, T`Versuch es mit einem anderen Wort.`)));
};
q.addEventListener('input', paint);
document.documentElement.lang = lang; document.title = T`Hilfe`;
fill($('#app'), h('header', { class: 'helptop' }, h('div', { class: 'row' }, h('a', { class: 'btn small', href: guest ? '/' : '/admin', onclick: (e) => { if (guest || (history.length > 1 && document.referrer.startsWith(location.origin))) { e.preventDefault(); history.back(); } } }, icon('back'), T`Zurück`), !guest && btn(T`Drucken oder als PDF sichern`, () => window.print(), { ic: 'printer', cls: 'small' }), langPick('langpick')), h('h1', {}, T`Hilfe`), !guest && q), !guest && toc, doc);
paint();
const jump = () => { const el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) { el.scrollIntoView(); for (const a of links.querySelectorAll('a')) a.toggleAttribute('aria-current', a.hash === location.hash); } };
addEventListener('hashchange', jump); jump(); document.fonts?.ready.then(jump);

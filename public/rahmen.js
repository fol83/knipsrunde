// Rahmen der Verwaltung: am Rechner eine Seitenleiste mit allen Bereichen, auf dem Handy eine Leiste unten
import { T } from './i18n.js';
import { $, fill, h, icon } from './common.js';

/** Name dieser Knipsrunde, falls der Betreiber einen vergeben hat */
let brand = '';
export const setBrand = (n) => { brand = n || ''; };

/**
 * groups: [{ key, name, ic, subs: [[key, name, zahl]] }], go(key) liefert die Adresse.
 * Unterpunkte stehen am Rechner in der Seitenleiste und auf dem Handy als Reiter unter dem Titel.
 */
export function shell(app, { groups, cur, go, title, sub, back, role, action, last = {} }) {
  const num = (n) => n > 0 && h('span', { class: 'num pend', 'aria-label': T`${n} warten auf Freigabe` }, n);
  const sum = (g) => (g.subs || []).reduce((a, [, , n]) => a + (n || 0), 0), inside = (g) => g.key === cur || (g.subs || []).some(([k]) => k === cur);
  const link = (k, body, cls, on = k === cur) => h('a', { href: k === 'hilfe' ? '/hilfe' : go(k), class: cls, 'aria-current': on ? 'page' : null }, body);
  const side = h('nav', { class: 'side', 'aria-label': T`Bereiche` }, h('a', { class: 'brand', href: '#/' }, icon('camera'), h('b', {}, brand || 'Knipsrunde')), role && h('p', { class: 'rolechip' }, role), back && h('a', { class: 'all', href: back.href }, icon('back'), back.name),
    groups.map((g) => (g.subs ? h('div', { class: 'group' }, h('p', { class: 'cap' }, icon(g.ic), g.name), g.subs.map(([k, n, c]) => link(k, [n, num(c)], 'sub'))) : link(g.key, [icon(g.ic), g.name], 'top'))));
  const dock = h('nav', { class: 'adock', 'aria-label': T`Bereiche` }, groups.map((g) => link(g.subs ? last[g.key] || g.subs[0][0] : g.key, [icon(g.ic), g.short ? [h('span', { class: 'short' }, g.short), h('span', { class: 'long' }, g.name)] : h('span', {}, g.name), num(sum(g))], '', inside(g))));
  const here = groups.find(inside), subs = here?.subs?.length > 1 && h('div', { class: 'seg subs' }, here.subs.map(([k, n, c]) => link(k, [n, num(c)], '')));
  const bar = h('header', { class: 'bar' }, h('div', { class: 'stack', style: 'gap:8px' }, h('div', { class: 'row', style: 'flex-wrap:nowrap' }, back && h('a', { class: 'ibtn backbtn', href: back.href, 'aria-label': back.name }, icon('back')), h('div', { class: 'grow' }, h('h1', {}, title), sub && h('p', { class: 'small soft' }, sub)), action), subs));
  let main = $('main', app);
  if (!main || !$('.side', app)) { main = h('main', {}); fill(app, side, h('div', { class: 'page' }, bar, main), dock); } else { const y = $('.side', app).scrollTop; $('.side', app).replaceWith(side); side.scrollTop = y; $('.bar', app).replaceWith(bar); $('.adock', app).replaceWith(dock); }
  const on = subs && $('[aria-current]', subs); if (on) subs.scrollLeft = on.offsetLeft - 40;
  return main;
}
/** Bereiche außerhalb einer Veranstaltung */
export const homeNav = (boss) => [{ key: '', name: T`Veranstaltungen`, short: T`Feiern`, ic: 'home' }, { key: 'reisen', name: T`Reisen`, ic: 'globe' }, boss && { key: 'server', name: T`Server`, ic: 'server' }, { key: 'konto', name: boss ? T`Anmeldung` : T`Mein Konto`, ic: 'user' }, { key: 'hilfe', name: T`Hilfe`, ic: 'help' }].filter(Boolean);

// Verwaltung: Wer ist gerade verbunden, auf welchem Weg, mit wie viel Datenverkehr
import { T } from './i18n.js';
import { guestMap } from './topologie.js';
import { api, avatar, dayTime, fill, h, icon, plural } from './common.js';

const WAY = { wlan: ['wifi', T`Im WLAN, direkt`], nah: ['wifi', T`Im WLAN, über das Internet`], tailscale: ['globe', T`Unterwegs, über Tailscale`], tunnel: ['globe', T`Unterwegs, über Cloudflare`], netz: ['globe', T`Unterwegs, über das Internet`] };
export const size = (n) => { const u = n >= 1e9 ? [1e9, 'GB'] : n >= 1e6 ? [1e6, 'MB'] : [1e3, 'KB'], x = n / u[0]; return `${x.toLocaleString(document.documentElement.lang || 'de', { maximumFractionDigits: x < 10 ? 1 : 0 })} ${u[1]}`; };
const kept = new Map();
export function connections(url) {
  if (kept.has(url(''))) { const k = kept.get(url('')); k.load(); return k.el; }
  const el = h('div', { class: 'panel', 'aria-live': 'off' }), box = h('div', { class: 'stack' }); let all = false, d, view = 'karte';
  const draw = () => {
    const on = d.guests.filter((g) => g.on), up = d.guests.reduce((a, g) => a + g.up, 0), down = d.guests.reduce((a, g) => a + g.down, 0), ways = Object.entries(WAY).map(([k, [, n]]) => [n, on.filter((g) => g.way === k).length]).filter(([, n]) => n);
    const list = all ? d.guests : on.length ? on : d.guests.slice(0, 5);
    fill(box, h('p', {}, h('b', {}, on.length ? T`${plural(on.length, T`Gast`, T`Gäste`)} gerade verbunden` : T`Gerade ist niemand verbunden`), view === 'liste' && ways.length > 0 && h('small', { class: 'soft', style: 'display:block' }, ways.map(([n, c]) => `${n}: ${c}`).join(', '))),
      h('div', { class: 'seg' }, [['karte', T`Karte`], ['liste', T`Liste`]].map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(view === k), onclick: () => { view = k; draw(); } }, n))), view === 'karte' && guestMap(on),
      d.guests.length > 0 && h('p', { class: 'small soft' }, T`Zusammen ${size(up)} hochgeladen und ${size(down)} geladen.`),
      view === 'liste' && list.length > 0 && h('div', {}, list.map((g) => h('div', { class: 'rank' }, avatar(g.name), h('div', { class: 'grow' }, h('b', {}, g.name), h('p', { class: 'small soft' }, g.on ? [icon(WAY[g.way]?.[0] || 'globe'), ' ', WAY[g.way]?.[1] || '', g.dev && `, ${g.dev}`] : T`Zuletzt ${dayTime(g.seen)}`)), h('span', { class: 'small num', style: 'text-align:right' }, `↑ ${size(g.up)}`, h('br'), `↓ ${size(g.down)}`)))),
      view === 'liste' && d.guests.length > list.length && h('button', { type: 'button', class: 'btn small', onclick: () => { all = true; draw(); } }, T`Alle anzeigen`), view === 'liste' && h('p', { class: 'small soft' }, T`↑ vom Handy zum Server, ↓ vom Server zum Handy. IP-Adressen werden nicht gespeichert.`));
  };
  const load = async () => { try { d = await api('GET', url('/verbindungen')); draw(); } catch { /* nächster Versuch gleich */ } };
  setInterval(() => { if (el.isConnected && !document.hidden) load(); }, 10e3); kept.set(url(''), { el, load }); load(); return fill(el, h('h2', {}, T`So sind deine Gäste verbunden`), box);
}

// Geführte Touren: Eine Karte erklärt Schritt für Schritt, ein Rahmen zeigt auf die passende Stelle. Die Seite bleibt dabei bedienbar.
import { T } from './i18n.js';
import { api, btn, fill, h, iconBtn } from './common.js';
import { tours } from './touren-texte.js';
export const TOURS = tours(T);
const KEY = 'kr_tour', keep = (v) => { try { if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch { /* privater Modus */ } }, kept = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
let now = null, card, ring, tick, moved = '';

/** Die Veranstaltung, um die es gerade geht: die offene, sonst eine laufende, sonst die neueste */
async function party() {
  const open = location.hash.match(/^#\/e\/(\d+)/)?.[1] || now.id; const l = (await api('GET', '/api/admin/events')).filter((e) => !e.trip);
  return (l.find((e) => String(e.id) === String(open)) || l.find((e) => e.phase === 'laeuft') || l.sort((a, b) => b.id - a.id)[0])?.id;
}
const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
function point() {
  const s = TOURS[now.key].steps[now.i], el = s.hit && [...document.querySelectorAll(`[data-tour~="${s.hit}"]`)].find(seen), busy = document.querySelector('dialog[open]');
  card.hidden = Boolean(busy); ring.hidden = !el || Boolean(busy); if (!el || busy) return;
  const mark = `${now.key}${now.i}`; if (moved !== mark) { moved = mark; const r = el.getBoundingClientRect(), room = innerHeight - card.offsetHeight - 40, top = (document.querySelector('.bar')?.getBoundingClientRect().bottom || 0) + 16; if (!el.closest('.bar') && (r.top < top || r.bottom > room)) scrollBy({ top: r.top - Math.max(top, (top + room - r.height) / 2), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  const r = el.getBoundingClientRect(); Object.assign(ring.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
}
export function endTour() { clearInterval(tick); removeEventListener('scroll', point); card?.remove(); ring?.remove(); document.body.classList.remove('touring'); card = ring = now = null; keep(null); }
async function step(i) {
  const t = TOURS[now.key], s = t.steps[i]; now.i = i; moved = ''; let to = s.go, none = false;
  if (to.includes('*')) { now.id = await party(); if (!now) return; if (now.id) to = to.replace('*', now.id); else none = true; }
  keep(now); if (!none && location.hash.replace(/^#\/?/, '') !== to) location.hash = `#/${to}`;
  const end = i === t.steps.length - 1, title = h('b', { tabindex: '-1' }, t.name);
  fill(card, h('div', { class: 'row', style: 'flex-wrap:nowrap' }, h('div', { class: 'grow' }, title, h('p', { class: 'small soft' }, T`Schritt ${i + 1} von ${t.steps.length}`)), iconBtn('close', T`Tour beenden`, endTour)),
    h('p', { 'aria-live': 'polite' }, none ? T`Dafür brauchst du zuerst eine Veranstaltung.` : s.text),
    h('div', { class: 'row' }, i > 0 && btn(T`Zurück`, () => step(i - 1), { cls: 'small' }), h('span', { class: 'grow' }), none && TOURS.planen && btn(T`Erste Feier planen`, () => startTour('planen'), { cls: 'small main' }), !none && btn(end ? T`Fertig` : T`Weiter`, () => (end ? endTour() : step(i + 1)), { cls: 'small main' })));
  title.focus({ preventScroll: true }); point();
}
export function startTour(key, i = 0, id) {
  if (!TOURS[key]) return; endTour(); now = { key, i, id };
  ring = h('div', { class: 'tourring', 'aria-hidden': 'true', hidden: true }); card = h('section', { class: 'tourcard', 'aria-label': T`Tour` }); document.body.append(ring, card); document.body.classList.add('touring');
  tick = setInterval(point, 250); addEventListener('scroll', point, { passive: true }); step(Math.min(i, TOURS[key].steps.length - 1)).catch(endTour);
}
/** Nach einem Neuladen der Seite dort weitermachen */
export const resumeTour = () => { const k = kept(); if (k && !now) startTour(k.key, k.i, k.id); };
/** Liste aller Touren, je eine Karte zum Aufklappen mit den Schritten zum Lesen */
export const tourList = (boss = true) => h('div', { class: 'tours' }, Object.entries(TOURS).filter(([, t]) => boss || !t.boss).map(([k, t]) => h('details', {}, h('summary', {}, h('span', {}, h('b', {}, t.name), h('small', {}, t.info))), h('ol', {}, t.steps.map((s) => h('li', {}, s.text))), h('a', { class: 'btn small main', href: `/admin#/tour/${k}` }, T`Zeig es mir`))));

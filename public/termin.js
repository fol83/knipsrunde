// Datum, Uhrzeit und Dauer ohne die fummeligen Standardfelder der Browser
import { locale, T } from './i18n.js';
import { fill, h, icon, iconBtn } from './common.js';

const DAY = 864e5;
const midnight = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d; };
const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const same = (a, b) => Boolean(a && b) && +midnight(a) === +midnight(b);
const long = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const month = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
const short = new Intl.DateTimeFormat(locale, { weekday: 'short' }), hm = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
const show = (x) => hm.format(new Date(`2024-01-01T${x}`));
const pad = (n) => String(n).padStart(2, '0');

/** Knopf mit ausgeschriebenem Datum, darunter klappt ein Monatskalender auf. `empty` erlaubt „kein Datum“. */
export function dateField(value, { empty, quick = true, onchange = () => {} } = {}) {
  let v = value ? midnight(value) : null, page = midnight(v || Date.now());
  page.setDate(1);
  const label = h('span', { class: 'grow' }), b = h('button', { type: 'button', class: 'field', 'aria-expanded': 'false', onclick: () => toggle(cal.hidden) }, icon('calendar'), label);
  const cal = h('div', { class: 'cal', hidden: true }), el = h('div', {}, b, cal);
  const toggle = (on) => { cal.hidden = !on; b.setAttribute('aria-expanded', String(on)); if (on) { page = midnight(v || Date.now()); page.setDate(1); draw(); } };
  const pick = (d) => { v = d && midnight(d); name(); toggle(false); onchange(v); b.focus(); };
  const name = () => { label.textContent = v ? long.format(v) : empty; };
  const turn = (n) => { page.setMonth(page.getMonth() + n); draw(); };
  function draw() {
    const now = midnight(Date.now()), sat = plus(now, ((6 - now.getDay() + 7) % 7) || 7), first = plus(page, -((page.getDay() + 6) % 7));
    const chip = (label, d) => h('button', { type: 'button', 'aria-pressed': String(d ? same(d, v) : !v), onclick: () => pick(d) }, label);
    const weeks = Math.ceil(((page.getDay() + 6) % 7 + new Date(page.getFullYear(), page.getMonth() + 1, 0).getDate()) / 7);
    fill(cal, (empty || quick) && h('div', { class: 'seg' }, empty && chip(empty, null), quick && [chip(T`Heute`, now), chip(T`Morgen`, plus(now, 1)), chip(T`Samstag`, sat), chip(T`Samstag darauf`, plus(sat, 7))]),
      h('div', { class: 'calhead' }, iconBtn('back', T`Voriger Monat`, () => turn(-1)), h('b', { 'aria-live': 'polite' }, month.format(page)), iconBtn('next', T`Nächster Monat`, () => turn(1))),
      h('div', { class: 'days' }, Array.from({ length: 7 }, (_, i) => short.format(new Date(2024, 0, 1 + i))).map((x) => h('span', { 'aria-hidden': 'true' }, x)), Array.from({ length: weeks * 7 }, (_, i) => {
        const d = plus(first, i);
        return h('button', { type: 'button', class: `${d.getMonth() !== page.getMonth() ? 'out' : ''} ${same(d, now) ? 'today' : ''} ${d < now ? 'past' : ''}`, 'aria-pressed': String(same(d, v)), 'aria-label': long.format(d), onclick: () => pick(d) }, d.getDate());
      })));
  }
  name();
  return { el, get: () => v, set: (d) => { v = d && midnight(d); name(); } };
}

/** Uhrzeit als Liste in halben Stunden; krumme Zeiten bestehender Termine bleiben erhalten */
export function timeField(value, onchange = () => {}) {
  const d = new Date(value), mine = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const list = [...new Set([...Array.from({ length: 48 }, (_, i) => `${pad(i >> 1)}:${i % 2 ? '30' : '00'}`), mine])].sort();
  const el = h('select', { onchange }, list.map((x) => h('option', { value: x, selected: x === mine }, T`${show(x)} Uhr`)));
  return { el, set: (ts) => { const x = new Date(ts), s = `${pad(x.getHours())}:${pad(x.getMinutes())}`; if (![...el.options].some((o) => o.value === s)) el.append(h('option', { value: s }, T`${show(s)} Uhr`)); el.value = s; } };
}
const join = (date, time) => { const [hh, mm] = time.split(':').map(Number), d = new Date(date); d.setHours(hh, mm, 0, 0); return +d; };

/** Beginn plus Dauer. Ein eigenes Ende gibt es nur, wenn man es will. */
export function when(starts, ends) {
  const HOURS = [3, 5, 7, 10], len = (ends - starts) / 36e5;
  let mode = HOURS.includes(len) ? len : 'own';
  const note = h('p', { class: 'small soft', 'aria-live': 'polite' }), chips = h('div', { class: 'seg wrapseg', role: 'group', 'aria-label': T`Dauer` });
  const d1 = dateField(starts, { onchange: sync }), t1 = timeField(starts, sync), d2 = dateField(ends, { quick: false, onchange: sync }), t2 = timeField(ends, sync);
  const own = h('div', { class: 'whenrow' }, h('div', { class: 'f' }, h('b', {}, T`Ende`), d2.el), h('label', { class: 'f' }, T`Uhrzeit`, t2.el));
  let before = +starts;
  const from = () => join(d1.get(), t1.el.value);
  const to = () => (mode === 'own' ? join(d2.get(), t2.el.value) : from() + mode * 36e5);
  function sync() {
    // Verschiebt sich der Beginn, wandert ein eigenes Ende mit
    if (mode === 'own' && from() !== before) { const e = to() + from() - before; d2.set(e); t2.set(e); }
    before = from(); draw();
  }
  function draw() {
    fill(chips, HOURS.map((n) => h('button', { type: 'button', 'aria-pressed': String(mode === n), onclick: () => { mode = n; draw(); } }, T`${n} Stunden`)),
      h('button', { type: 'button', 'aria-pressed': String(mode === 'own'), onclick: () => { const e = to(); mode = 'own'; d2.set(e); t2.set(e); draw(); } }, T`Eigenes Ende`));
    own.hidden = mode !== 'own';
    const e = to(), days = Math.round((midnight(e) - midnight(from())) / DAY), at = new Date(e);
    note.textContent = e <= from() ? T`Das Ende liegt vor dem Beginn. Bitte wähle ein späteres Ende.` : T`Geht bis ${days === 0 ? '' : days === 1 ? T`zum nächsten Tag, ` : `${long.format(at)}, `}${hm.format(at)} Uhr.`;
    note.classList.toggle('bad', e <= from());
  }
  draw();
  return {
    el: h('div', { class: 'stack', style: 'gap:10px' }, h('div', { class: 'whenrow' }, h('div', { class: 'f' }, h('b', {}, T`Tag`), d1.el), h('label', { class: 'f' }, T`Beginn`, t1.el)), h('div', { class: 'f' }, h('b', {}, T`Wie lange?`), chips), own, note),
    get: () => ({ starts: from(), ends: to() }),
  };
}

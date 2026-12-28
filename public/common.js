import { lang, locale, manyForm, T, ts } from './i18n.js';
/** Kleiner DOM-Baukasten. Texte laufen immer über textContent, nie über innerHTML. */
// In Home Assistant liegt die Verwaltung unter einem eigenen Pfad. Seiten für Gäste öffnen sich dort unter der eigentlichen Adresse der App.
const meta = (n) => document.querySelector(`meta[name=${n}]`)?.content || '', PATH = meta('pfad'), DIRECT = meta('direkt');
export const inHa = Boolean(PATH);
export const at = (u) => (!PATH || typeof u !== 'string' || !/^\/(?!\/)/.test(u) ? u : /^\/(e|g|tv|box|strom|impressum|datenschutz)(\/|$)/.test(u) ? DIRECT + u : PATH + u);
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (['value', 'checked', 'disabled', 'muted', 'selected', 'hidden', 'multiple', 'autoplay', 'controls', 'loop'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : k === 'src' || k === 'href' || k === 'poster' ? at(v) : v);
  }
  // Gästeseiten lassen sich nicht in Home Assistant einbetten, sie öffnen sich in einem eigenen Fenster
  if (PATH && tag === 'a' && !el.target && typeof props?.href === 'string' && DIRECT && at(props.href).startsWith(DIRECT)) { el.target = '_blank'; el.rel = 'noopener'; }
  el.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export const fill = (el, ...kids) => { el.textContent = ''; el.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false)); return el; };

const NAMES = { de: 'Deutsch', en: 'English', es: 'Español', fr: 'Français', it: 'Italiano', nl: 'Nederlands', pl: 'Polski', tr: 'Türkçe' };
/** Sprache wählen. Merkt sich dieses Gerät, sonst gilt die Sprache des Geräts. */
export function langPick(cls = 'f', note) {
  const now = document.cookie.match(/(?:^|; )sprache=(\w\w)/)?.[1] || '';
  return h('label', { class: cls }, T`Sprache`, note && h('small', {}, note), h('select', { onchange: (e) => { document.cookie = `sprache=${e.target.value}; Path=${PATH || '/'}; SameSite=Lax; Max-Age=${e.target.value ? 31536e3 : 0}`; location.reload(); } }, h('option', { value: '' }, T`Automatisch, wie das Gerät`), Object.entries(NAMES).map(([v, n]) => h('option', { value: v, lang: v, selected: v === now }, n))));
}

/** Links zu Impressum und Datenschutz, sobald der Betreiber sie hinterlegt hat */
export function legal(el = h('p', { class: 'small soft legal' })) {
  fetch(at('/api/ueber')).then((r) => r.json()).then((a) => { const l = [a.impressum && h('a', { href: '/impressum' }, T`Impressum`), a.datenschutz && h('a', { href: '/datenschutz' }, T`Datenschutz`)].filter(Boolean); if (l.length) fill(el, l); else el.remove(); }).catch(() => el.remove());
  return el;
}
const ICONS = {
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400ZM9 19.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400Z', home: 'M4 11.500 12 4.500l8 7V20h-5.500v-5.500h-5V20H4Z', people: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 19.500c.6-3.500 3-5.200 6.500-5.200s5.900 1.700 6.500 5.200M15.500 4.800a3.500 3.500 0 0 1 0 6.500M18 14.800c2 .8 3.200 2.300 3.600 4.700', server: 'M4 4.500h16v6.500H4ZM4 13h16v6.500H4ZM7.500 7.700h.01M7.500 16.200h.01M11 7.700h5.500M11 16.200h5.500',
  globe: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17ZM3.500 12h17M12 3.500c5 5.500 5 11.500 0 17M12 3.500c-5 5.500-5 11.500 0 17', pin: 'M12 21s6.500-6.200 6.500-11a6.500 6.500 0 0 0-13 0c0 4.800 6.500 11 6.500 11ZM12 12.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600Z', book: 'M12 6.500C10 5 7 4.500 4 4.500v14c3 0 6 .5 8 2 2-1.500 5-2 8-2v-14c-3 0-6 .5-8 2ZM12 6.500v14',
  help: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17ZM9.600 9.800a2.500 2.500 0 1 1 3.600 2.300c-.8.4-1.200.9-1.200 1.700M12 16.600v.1',
  crown: 'M4 18.500h16M4.500 15.500 3 7l5 3.500L12 5l4 5.500L21 7l-1.500 8.500Z',
  printer: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7Z', lock: 'M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3', flip: 'M4.500 11a7.500 7.500 0 0 1 13-4.200L20 9M20 4v5h-5M19.500 13a7.500 7.500 0 0 1-13 4.200L4 15M4 20v-5h5', grid: 'M4 5h7v6H4ZM13 5h7v6h-7ZM4 13h7v6H4ZM13 13h7v6h-7Z', card: 'M5 3.500h14v17H5ZM8.500 8h7M8.500 11.500h7M8.500 15h4',
  heart: 'M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.5 2.5c0 6.2-8.5 11.1-8.5 11.1Z',
  star: 'm12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.500 9.700l5.900-.8Z',
  camera: 'M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9.500a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Zm8 9a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400Z',
  video: 'M3.500 7h11v10h-11ZM14.500 11l6-3.500v9l-6-3.500',
  images: 'M7 4h13v13H7ZM4 8v12h12M7 14l4-4 5 5 2-2 2 2',
  bell: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15ZM10 21h4', wifi: 'M3 9.500a13 13 0 0 1 18 0M6 13a8.500 8.500 0 0 1 12 0M9 16.300a4.200 4.200 0 0 1 6 0M12 19.500h.1', undo: 'M4 9h10a5.500 5.500 0 0 1 0 11H9M8 5 4 9l4 4', redo: 'M20 9H10a5.500 5.500 0 0 0 0 11h5M16 5l4 4-4 4', text: 'M5 7V5h14v2M12 5v14M9.500 19h5', shapes: 'M4 13h7v7H4ZM16.500 20a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM12 3.500 16 10H8Z',
  gift: 'M4 9h16v4H4ZM5.500 13v7h13v-7M12 9v11M12 9c-5 0-5-5-2.500-5C11.500 4 12 9 12 9Zm0 0c5 0 5-5 2.500-5C12.500 4 12 9 12 9Z', qr: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2M20 14v3h-2M14 20h2v-2M20 20h.1', crop: 'M7 2.500V17h14.500M2.500 7H17v14.500', layers: 'm12 4 8.500 4.500L12 13 3.500 8.500ZM4 12.500l8 4.300 8-4.300M4 16.500l8 4.300 8-4.300', unlock: 'M5.500 11h13v9h-13ZM8.500 11V7.500a3.500 3.500 0 0 1 6.800-1.200',
  al: 'M4 4v16M7.500 7H19v3.500H7.500ZM7.500 13.500h7V17h-7Z', ac: 'M12 3v18M5 7h14v3.500H5ZM8 13.500h8V17H8Z', ar: 'M20 4v16M5 7h11.500v3.500H5ZM9.500 13.500h7V17h-7Z', at: 'M4 4h16M7 7.500V19h3.500V7.500ZM13.500 7.500v7H17v-7Z', am: 'M3 12h18M7 5v14h3.500V5ZM13.500 8v8H17V8Z', ab: 'M4 20h16M7 5v11.500h3.500V5ZM13.500 9.500v7H17v-7Z', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
  close: 'm6 6 12 12M18 6 6 18', back: 'M15 5l-7 7 7 7', next: 'm9 5 7 7-7 7',
  trash: 'M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5M14 11v5',
  download: 'M12 4v11m-4.500-4.500L12 15l4.500-4.500M5 19.500h14', edit: 'M4 20l1-4L16 5l3 3L8 19ZM14 7l3 3',
  hide: 'M4 4l16 16M9.900 5.700A9.600 9.600 0 0 1 12 5.500c6 0 9 6.500 9 6.500a14 14 0 0 1-2.700 3.500M6.200 7.600A14 14 0 0 0 3 12s3 6.500 9 6.500a9 9 0 0 0 4-.9M10 10a2.800 2.800 0 0 0 4 4',
  show: 'M3 12s3-6.500 9-6.500S21 12 21 12s-3 6.500-9 6.500S3 12 3 12Zm9 2.800a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600Z',
  frame: 'M4 4h16v16H4ZM8 8h8v8H8Z', wand: 'M5 19 15 9M13.500 7.500l3 3M18 3v4M16 5h4M20 12v3M18.500 13.500h3M8 4v3M6.500 5.500h3',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.500V12l3 2',
  flag: 'M6 21V4M6 5h12l-2.500 4L18 13H6', bolt: 'M13 3 5 14h6l-1 7 8-11h-6Z', more: 'M5 11.2v1.6M12 11.2v1.6M19 11.2v1.6M4.200 12h1.600M11.200 12h1.600M18.200 12h1.600',
  tv: 'M3.500 5h17v11.500h-17ZM8 20h8', play: 'M8 5v14l11-7Z', pause: 'M8 5v14M16 5v14', prev: 'M18 5v14L8 12ZM6 5v14', skip: 'M6 5v14l10-7ZM18 5v14',
  check: 'm5 12.500 4.500 4.500L19 7.500', plus: 'M12 5v14M5 12h14', trophy: 'M8 4h8v6a4 4 0 0 1-8 0ZM8 5.500H4.500c0 3 1.500 4.500 3.700 4.700M16 5.500h3.500c0 3-1.500 4.500-3.700 4.700M12 14v4M8.500 20h7',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6', cast: 'M4 6h16v12h-5M4 18h.01M4 14a4 4 0 0 1 4 4M4 10a8 8 0 0 1 8 8',
  sound: 'M4 9.500h3.500L12 5.500v13l-4.500-4H4ZM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11', mute: 'M4 9.500h3.500L12 5.500v13l-4.500-4H4ZM16 9.500l5 5M21 9.500l-5 5',
  full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', key: 'M14.500 13.500a4.500 4.500 0 1 0-4.200-2.800L4 17v3h3l1-1v-2h2l1.700-1.700M15.500 8.500h.01', calendar: 'M4 6h16v14H4ZM4 10.500h16M8.500 3.500V8M15.500 3.500V8',
  copy: 'M9 9h11v11H9ZM5 15H4V4h11v1', share: 'M12 15V4M8 7.500 12 4l4 3.500M6 11H5v9h14v-9h-1', film: 'M4 5h16v14H4ZM8 5v14M16 5v14M4 9.700h4M4 14.300h4M16 9.700h4M16 14.300h4',
};
export function icon(name, filled) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `icon${filled ? ' filled' : ''}`); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(s.namespaceURI, 'path');
  p.setAttribute('d', ICONS[name]); s.append(p);
  return s;
}
export const btn = (label, onclick, { cls = '', ic, type = 'button', ...rest } = {}) => h('button', { type, class: `btn ${cls}`, onclick, ...rest }, ic && icon(ic), h('span', {}, label));
export const iconBtn = (ic, label, onclick, { cls = '', filled, ...rest } = {}) => h('button', { type: 'button', class: `ibtn ${cls}`, 'aria-label': label, title: label, onclick, ...rest }, icon(ic, filled));

export class ApiError extends Error { constructor(status, data) { super(data?.error ? ts(data.error) : T`Der Server antwortet nicht.`); this.status = status; this.data = data; } }
export async function api(method, url, body) {
  let r;
  try {
    r = await fetch(at(url), { method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new ApiError(0, { error: T`Keine Verbindung. Prüfe WLAN oder mobile Daten.` }); }
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, data);
  return data;
}
let toastTimer;
export function toast(text, bad) {
  let t = $('#toast');
  if (!t) document.body.append(t = h('div', { id: 'toast', role: 'status', popover: 'manual' }));
  t.textContent = text; t.className = bad ? 'bad' : '';
  try { t.hidePopover?.(); t.showPopover?.(); } catch { /* ältere Browser zeigen ihn ohne Popover */ }
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.remove('on'); try { t.hidePopover?.(); } catch { /* egal */ } }, bad ? 5000 : 2600);
}
/** Fehler einer Aktion als Hinweis zeigen */
export const attempt = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { if (!(e instanceof ApiError)) console.error(e); toast(e.message, true); } };

export function sheet(title, ...body) {
  const d = h('dialog', { class: 'sheet', 'aria-label': title });
  d.append(h('div', { class: 'sheet-in' }, h('header', {}, h('h2', {}, title), iconBtn('close', T`Schließen`, () => d.close())), ...body.flat(9).filter(Boolean)));
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}
export function ask(title, text, action, cls = 'danger') {
  return new Promise((ok) => {
    let yes = false;
    const d = sheet(title, h('p', {}, text), h('div', { class: 'row end' }, btn(T`Abbrechen`, () => d.close()), btn(action, () => { yes = true; d.close(); }, { cls })));
    d.addEventListener('close', () => ok(yes));
  });
}
const fmt = (o) => { const f = new Intl.DateTimeFormat(locale, o); return (at) => f.format(new Date(at)); };
export const day = fmt({ weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
export const time = fmt({ hour: '2-digit', minute: '2-digit' });
export const dayTime = fmt({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const clock = (s) => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), p = (n) => String(n).padStart(2, '0'); return m >= 60 ? `${Math.floor(m / 60)}:${p(m % 60)}:${p(s % 60)}` : `${m}:${p(s % 60)}`; };
const rules = new Intl.PluralRules(lang);
export const plural = (n, one, many) => { const k = rules.select(n); return `${n.toLocaleString(locale)} ${k === 'one' ? one : k === 'few' ? many : manyForm(many)}`; };
/** Ähnliche Fotos zu Stapeln zusammenfassen, das beste liegt oben: [[Bild, ähnliche …], …] */
export function stack(list) {
  const by = new Map(), out = [];
  for (const m of list) {
    const s = m.grp && m.type === 'photo' && by.get(m.grp);
    if (s) s.push(m); else { const n = [m]; out.push(n); if (m.grp && m.type === 'photo') by.set(m.grp, n); }
  }
  for (const s of out) s.sort((a, b) => (b.fav - a.fav) || (b.hearts - a.hearts) || (a.blur - b.blur) || (b.at - a.at));
  return out;
}
/** „Bild 2 von 3 ähnlichen“ in der Großansicht */
export function alike(m, list) { const s = m.grp ? list.filter((x) => x.grp === m.grp) : []; return s.length > 1 && h('p', { class: 'small soft' }, T`Bild ${s.indexOf(m) + 1} von ${s.length} ähnlichen`); }
/** Wer die meisten Bilder gemacht hat. Bei Gleichstand tragen alle an der Spitze die Krone. */
export const topShots = (ranking) => { const max = Math.max(0, ...ranking.map((r) => r.media)); return new Set(ranking.filter((r) => max > 0 && r.media === max).map((r) => r.id)); };
export const byShots = (ranking) => [...ranking].filter((r) => r.media > 0).sort((a, b) => b.media - a.media || a.name.localeCompare(b.name));
export const crown = () => { const i = icon('crown', true); i.classList.add('crown'); return i; };
/** Kreis mit Anfangsbuchstaben, an der Spitze mit Krone */
/** Kennzeichen für alle, die die Veranstaltung verwalten */
export const role = (r) => r?.adm > 0 && h('span', { class: 'role' }, icon('key'), T`Admin`);
export const avatar = (name, first) => h('span', { class: `av ${first ? 'first' : ''}` }, first && crown(), initials(name));
export function initials(name) { const p = name.trim().split(/\s+/); return ([...p[0]][0] + (p[1] ? [...p[1]][0] : '')).toUpperCase(); }

/* Tempo der letzten größeren Dateien in Mbit/s, damit die Verwaltung langsame Geräte erkennt */
const tempo = [];
try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { const ms = e.responseEnd - e.responseStart; if (e.transferSize > 3e4 && ms > 4) { tempo.push(e.transferSize * 8 / ms / 1000); if (tempo.length > 7) tempo.shift(); } } }).observe({ type: 'resource', buffered: true }); } catch { /* älterer Browser */ }
/** Zusätzliche Messwerte einer Seite, zum Beispiel Bilder je Sekunde */
export const vitals = {};
function pulse(id) {
  const mid = [...tempo].sort((a, b) => a - b)[Math.floor(tempo.length / 2)];
  fetch(at(`/api/puls/${id}`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ net: navigator.connection?.type || '', mbit: mid, w: Math.round(screen.width * devicePixelRatio), h: Math.round(screen.height * devicePixelRatio), ...vitals }) }).catch(() => {});
}
/** Live-Verbindung; meldet nach jeder Unterbrechung `again`, damit der Stand neu geladen wird. */
export function live(url, handlers, again) {
  let first = true, es, retry, heard = 0;
  const open = () => {
    es?.close(); heard = 0; es = new EventSource(at(url));
    es.onopen = () => { dispatchEvent(new CustomEvent('verbindung', { detail: true })); if (!first) again(); first = false; };
    es.onerror = () => { dispatchEvent(new CustomEvent('verbindung', { detail: false })); if (es.readyState === 2) { clearTimeout(retry); retry = setTimeout(open, 5000); } };
    es.addEventListener('puls', (e) => { heard = Date.now(); pulse(JSON.parse(e.data).id); });
    for (const [k, fn] of Object.entries(handlers)) es.addEventListener(k, (e) => fn(JSON.parse(e.data)));
  };
  open();
  // Nach Standby hält das iPhone eine tote Leitung oft für offen. Bleibt der Puls aus, wird sie neu aufgebaut.
  const check = () => { if (!document.hidden && (es.readyState === 2 || (heard && Date.now() - heard > 45e3))) { clearTimeout(retry); open(); } };
  document.addEventListener('visibilitychange', check); addEventListener('online', check); setInterval(check, 10e3);
}
/** Wo steht eine Challenge gerade? planned: kommt noch, timed: Countdown läuft, open: ohne Zeitdruck, dazu draft und closed */
export const taskPhase = (c) => { const now = serverClock.now(); return ['draft', 'closed'].includes(c.state) ? c.state : c.starts > now ? 'planned' : c.ends > now ? 'timed' : c.ends && !c.after ? 'closed' : 'open'; };
export const serverClock = { off: 0, set(now) { this.off = now - Date.now(); }, now() { return Date.now() + this.off; } };

/** Vollbild-Ansicht mit Wischen. `foot(m)` liefert die Leiste unter dem Bild. */
export function viewer(list, start, foot) {
  const d = h('dialog', { class: 'viewer', 'aria-label': T`Bildansicht` });
  const track = h('div', { class: 'track', tabindex: '0' });
  const bar = h('div', { class: 'vbar' });
  let cur = start;
  const slides = list.map((m) => h('div', { class: 'vslide', 'data-id': m.id }));
  track.append(...slides);
  const load = (i) => {
    slides.forEach((s, j) => {
      const near = Math.abs(j - i) <= 1, m = list[j];
      if (!near) { if (s.firstChild) s.replaceChildren(); return; }
      if (!s.firstChild) {
        s.append(m.st !== 'ready' ? h('p', {}, m.st === 'failed' ? T`Diese Datei konnte nicht gelesen werden.` : T`Wird noch vorbereitet.`)
          : m.type === 'video' ? h('video', { src: `/m/${m.id}/web?s=${m.s}`, poster: `/m/${m.id}/poster`, controls: true, playsinline: true, preload: 'metadata', 'x-webkit-airplay': 'allow' })
            : h('img', { src: `/m/${m.id}/web`, alt: m.cap || T`Foto von ${m.name}` }));
      }
      if (j !== i) s.querySelector('video')?.pause();
    });
  };
  const show = () => { load(cur); fill(bar, foot(list[cur], d, show)); };
  const go = (n) => { const i = Math.min(list.length - 1, Math.max(0, cur + n)); slides[i].scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' }); };
  track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== cur && list[i]) { cur = i; show(); } }, { passive: true });
  d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
  d.append(track, iconBtn('close', T`Schließen`, () => d.close(), { cls: 'vclose' }), iconBtn('back', T`Vorheriges`, () => go(-1), { cls: 'vprev' }), iconBtn('next', T`Nächstes`, () => go(1), { cls: 'vnext' }), bar);
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  track.scrollLeft = start * track.clientWidth;
  show(); track.focus();
  d.refresh = (m) => { const i = list.findIndex((x) => x.id === m.id); if (i >= 0) { list[i] = m; if (i === cur) show(); } };
  return d;
}
/** Video an Apple TV (AirPlay) oder Chromecast schicken, wenn der Browser das kann */
export function castButton(video, cls = '') {
  if (window.WebKitPlaybackTargetAvailabilityEvent) return btn(T`Per AirPlay senden`, () => video.webkitShowPlaybackTargetPicker(), { ic: 'cast', cls });
  if (video.remote?.prompt) return btn(T`An Fernseher senden`, attempt(async () => { try { await video.remote.prompt(); } catch (e) { if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') throw new Error(T`Kein passender Fernseher im WLAN gefunden.`); } }), { ic: 'cast', cls });
  return null;
}
export async function copy(text, said = T`Link kopiert`) {
  try { await navigator.clipboard.writeText(text); } catch {
    const t = h('textarea', { value: text, style: 'position:fixed;opacity:0' }); (document.querySelector('dialog[open]') || document.body).append(t); t.select(); document.execCommand('copy'); t.remove();
  }
  toast(said);
}
export const shareLink = (title, url) => (navigator.share ? navigator.share({ title, url }).catch(() => {}) : copy(url));

/** Großer Anfangsbuchstabe, weil dasselbe Wort in anderen Sprachen mitten im Satz klein steht */
export const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Entwurf eines Fotobuchs: verteilt die Bilder auf Seiten, zeigt sie an und schreibt sie als PDF. Alles im Browser, nichts verlässt den Server.
import { locale, T } from './i18n.js';
import { at } from './common.js';

/** Übliche Buchformate, Maße in Millimetern */
export const FORMATS = { q15: [150, 150], q21: [210, 210], q30: [300, 300], l19: [190, 150], l28: [280, 210], l38: [380, 290], p21: [210, 280], p28: [280, 360] };
export const DENSITY = { luftig: [1, 2, 1, 2, 2], mittel: [1, 3, 2, 3, 2], dicht: [2, 4, 3, 4, 3] };
export const BLEED = 3;
const dayKey = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short' }), dayName = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }), dateName = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' });
const ratio = (m) => m.w / m.h || 1, score = (m) => (m.fav ? 100 : 0) + m.hearts * 10 + (m.blur || 0);

/** Reihenfolge der Seiten: Einband, Titel, Bilder (auf Reisen nach Tagen), Schluss, Rückseite */
export function pagesOf(list, ev, trip, density = 'mittel') {
  const best = [...list].sort((a, b) => score(b) - score(a))[0], pages = [{ kind: 'einband', photo: best }, { kind: 'titel' }], beat = DENSITY[density];
  const parts = [];
  for (const m of list) { const k = trip ? dayKey.format(m.at) : ''; if (parts.at(-1)?.key !== k) parts.push({ key: k, items: [] }); parts.at(-1).items.push(m); }
  let b = 0;
  for (const p of parts) {
    const place = trip?.places?.find((x) => x.day === p.key)?.name, notes = trip?.notes?.filter((x) => x.day === p.key) || [];
    for (let i = 0; i < p.items.length;) {
      const left = p.items.length - i; let n = Math.min(beat[b++ % beat.length], left);
      if (left - n === 1 && n < 4 && n > 1) n++; // kein einzelnes Bild übrig lassen, wenn es noch dazupasst
      pages.push({ kind: 'bilder', photos: p.items.slice(i, i + n), head: trip && i === 0 ? { title: dayName.format(p.items[0].at), place } : null, notes: i === 0 ? notes : [] }); i += n;
    }
  }
  pages.push({ kind: 'schluss', names: [...new Set(list.map((m) => m.name))], n: list.length });
  if ((pages.length - 1) % 2) pages.splice(pages.length - 1, 0, { kind: 'leer' });
  pages.push({ kind: 'rueck' });
  return pages;
}
/** Beste Anordnung ohne nennenswerten Beschnitt: probiert alle Aufteilungen in Reihen und Spalten durch */
function trees(l) {
  if (l.length === 1) return [{ a: ratio(l[0]), m: l[0] }];
  const out = [];
  for (let i = 1; i < l.length; i++) for (const x of trees(l.slice(0, i))) for (const y of trees(l.slice(i))) { out.push({ a: x.a + y.a, row: [x, y] }); out.push({ a: 1 / (1 / x.a + 1 / y.a), col: [x, y] }); }
  return out;
}
function smallest(t, w, h) { if (t.m) return w * h; const [x, y] = t.row || t.col, k = t.row ? x.a / (x.a + y.a) : (1 / x.a) / (1 / x.a + 1 / y.a); return Math.min(...(t.row ? [smallest(x, w * k, h), smallest(y, w * (1 - k), h)] : [smallest(x, w, h * k), smallest(y, w, h * (1 - k))])); }
export function arrange(photos, W, H, gap) {
  const want = W / H, size = (t) => (t.a > want ? [W, W / t.a] : [H * t.a, H]);
  const best = trees(photos).map((t) => { const [w, h] = size(t); return [w * h / (W * H) + 1.2 * smallest(t, w, h) * photos.length / (W * H), t]; }).sort((a, b) => b[0] - a[0])[0][1];
  let [w, h] = size(best); if (w * h > W * H * 0.86) [w, h] = [W, H];
  const out = [], put = (t, x, y, w, h) => {
    if (t.m) return out.push({ m: t.m, x, y, w, h });
    const [p, q] = t.row || t.col;
    if (t.row) { const a = (w - gap) * p.a / t.a; put(p, x, y, a, h); put(q, x + a + gap, y, w - gap - a, h); } else { const a = (h - gap) * (1 / p.a) * t.a; put(p, x, y, w, a); put(q, x, y + a + gap, w, h - gap - a); }
  };
  put(best, (W - w) / 2, (H - h) / 2, w, h);
  return out;
}
const cache = new Map();
/** Bilder zwischenspeichern, aber nie zu viele große auf einmal */
function load(m, kind) {
  const k = `${m.id}/${kind}`; if (cache.has(k)) return cache.get(k);
  const p = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = at(`/m/${k}`); });
  cache.set(k, p); if (kind !== 'thumb') for (const o of [...cache.keys()].filter((x) => !x.endsWith('/thumb')).slice(0, -8)) cache.delete(o);
  return p;
}
const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r * 0.3 + g * 0.59 + b * 0.11 > 150; };
function lines(c, text, w, max) {
  const out = [];
  for (const par of String(text).split('\n')) { let l = ''; for (const word of par.split(/\s+/)) { const n = l ? `${l} ${word}` : word; if (l && c.measureText(n).width > w) { out.push(l); l = word; } else l = n; } out.push(l); }
  if (out.length > max) { out.length = max; out[max - 1] = `${out[max - 1].replace(/[\s.,]+$/, '')} …`; }
  return out;
}
/** Eine Seite zeichnen. `px` sind Bildpunkte je Millimeter, `big` nimmt die großen Bilder statt der Vorschau. */
export async function paint(canvas, page, no, book, { px, big = false, bleed = 0 } = {}) {
  const [W, H] = FORMATS[book.format], { ev, texts } = book, u = Math.min(W, H) / 210;
  canvas.width = Math.round((W + 2 * bleed) * px); canvas.height = Math.round((H + 2 * bleed) * px);
  const c = canvas.getContext('2d'); c.imageSmoothingQuality = 'high'; c.scale(px, px); c.translate(bleed, bleed);
  const all = (col) => { c.fillStyle = col; c.fillRect(-bleed, -bleed, W + 2 * bleed, H + 2 * bleed); }, head = (s) => { c.font = `800 ${s}px Anybody, sans-serif`; }, text = (s, w = 400) => { c.font = `${w} ${s}px system-ui, sans-serif`; };
  const photo = async (m, x, y, w, h) => { const i = await load(m, big ? 'web' : 'thumb'); if (!i) { c.fillStyle = '#ddd'; c.fillRect(x, y, w, h); return; } const s = Math.max(w / i.naturalWidth, h / i.naturalHeight), sw = w / s, sh = h / s; c.drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) * 0.42, sw, sh, x, y, w, h); };
  const title = (t, w, max, size, min) => { let s = size, l; do { head(s); l = lines(c, t, w, 9); s *= 0.92; } while ((l.length > max || l.some((x) => c.measureText(x).width > w)) && s > min); return [l, s / 0.92]; };
  const ink = light(ev.hex) ? '#1b1b1f' : '#fff', dates = ev.ends - ev.starts > 864e5 ? T`${dateName.format(ev.starts)} bis ${dateName.format(ev.ends)}` : dateName.format(ev.starts);
  all('#fff'); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  if (page.kind === 'einband') {
    const band = H * 0.3; await photo(page.photo, -bleed, -bleed, W + 2 * bleed, H - band + bleed);
    c.fillStyle = ev.hex; c.fillRect(-bleed, H - band, W + 2 * bleed, band + bleed); c.fillStyle = ink;
    let [l, s] = title(book.title || ev.name, W - 28 * u, 1, 22 * u, 13 * u); if (l.length > 1) [l, s] = title(book.title || ev.name, W - 28 * u, 2, Math.min(22 * u, (band - 26 * u) / 2.05), 7 * u);
    const tall = l.length * s * 1.05 + 8 * u; let y = H - band + (band - tall) / 2 + s * 0.78;
    head(s); for (const x of l) { c.fillText(x, 14 * u, y); y += s * 1.05; } text(5.4 * u, 500); c.fillText(dates, 14 * u, y - s * 1.05 + 11.5 * u);
  } else if (page.kind === 'titel') {
    c.fillStyle = '#1b1b1f'; const [l, s] = title(book.title || ev.name, W - 40 * u, 3, 15 * u, 7 * u); let y = H * 0.42; head(s); for (const x of l) { c.fillText(x, 20 * u, y); y += s * 1.1; }
    text(5 * u); c.fillStyle = '#55555e'; for (const x of [dates, ev.place].filter(Boolean)) { c.fillText(x, 20 * u, y + 2 * u); y += 7.5 * u; }
    c.fillStyle = ev.hex; c.fillRect(20 * u, y + 6 * u, 24 * u, 2.4 * u);
  } else if (page.kind === 'schluss') {
    c.fillStyle = '#1b1b1f'; head(13 * u); c.fillText(T`Dabei waren`, 20 * u, H * 0.3); text(5.4 * u); let y = H * 0.3 + 12 * u; const l = lines(c, page.names.join(', '), W - 40 * u, Math.floor((H * 0.55) / (8 * u))); for (const x of l) { c.fillText(x, 20 * u, y); y += 8 * u; }
    c.fillStyle = '#77777f'; c.fillText(T`Danke für ${page.n} gemeinsame Bilder.`, 20 * u, y + 6 * u);
  } else if (page.kind === 'rueck') { all(ev.hex); c.fillStyle = ink; text(4.4 * u, 500); c.textAlign = 'center'; c.fillText(ev.name, W / 2, H - 16 * u); }
  else if (page.kind === 'bilder') {
    const caps = texts ? page.photos.map((m) => m.cap).filter(Boolean) : [], one = page.photos.length === 1 && !page.head && !caps.length && !page.notes.length, r = ratio(page.photos[0]), pr = W / H;
    // Ein einzelnes Bild füllt die ganze Seite, wenn dafür höchstens ein Viertel wegfällt
    if (one && Math.min(r / pr, pr / r) > 0.75) { await photo(page.photos[0], -bleed, -bleed, W + 2 * bleed, H + 2 * bleed); return; }
    const m = 12 * u; let top = m, bottom = H - m - (texts || page.head ? 5 * u : 0);
    if (page.head) { c.fillStyle = '#1b1b1f'; const [l, s] = title(page.head.title, W - 2 * m, 1, 9 * u, 5 * u); head(s); c.fillText(l[0], m, top + s * 0.8); top += s + 2 * u; if (page.head.place) { text(4.6 * u); c.fillStyle = '#55555e'; c.fillText(page.head.place, m, top + 3.4 * u); top += 7 * u; } top += 2 * u; }
    if (texts && page.notes.length) { text(4.2 * u); c.fillStyle = '#33333a'; const l = lines(c, page.notes.map((n) => n.text).join('\n'), W - 2 * m, 5); for (const x of l) { c.fillText(x, m, top + 3.4 * u); top += 5.8 * u; } top += 3 * u; }
    if (caps.length) { text(4.6 * u); const l = lines(c, caps.join('  |  '), W - 2 * m, 2); c.fillStyle = '#55555e'; bottom -= l.length * 6 * u + u; let y = bottom + 6.6 * u; for (const x of l) { c.fillText(x, m, y); y += 6 * u; } }
    for (const b of arrange(page.photos, W - 2 * m, bottom - top, 3 * u)) await photo(b.m, m + b.x, top + b.y, b.w, b.h);
  }
  if (['bilder', 'schluss'].includes(page.kind)) { text(3.4 * u); c.fillStyle = '#8a8a92'; c.textAlign = no % 2 ? 'left' : 'right'; c.fillText(String(no), no % 2 ? 12 * u : W - 12 * u, H - 6 * u); }
}
/** Eine Seite des Entwurfs als frei bearbeitbares Blatt für den Editor, Maße in Tausendsteln der Breite */
export function pageDoc(page, no, book) {
  const [W, H] = FORMATS[book.format], f = 1000 / W, { ev, texts } = book, u = Math.min(W, H) / 210, c = document.createElement('canvas').getContext('2d'), items = [], R = (n) => Math.round(n * f * 10) / 10, dates = ev.ends - ev.starts > 864e5 ? T`${dateName.format(ev.starts)} bis ${dateName.format(ev.ends)}` : dateName.format(ev.starts);
  const text = (s, x, y, w, h, size, more = {}) => items.push({ t: 'text', s: String(s), x: R(x), y: R(y), w: R(w), h: R(h), z: R(size), f: 'normal', wt: 400, c: '#1b1b1f', al: 'links', va: 'oben', lh: 1.35, ...more }), head = (s, x, y, w, h, size, more = {}) => text(s, x, y, w, h, size, { f: 'anybody', wt: 800, lh: 1.05, ...more });
  const photo = (m, x, y, w, h) => items.push({ t: 'foto', k: 'eck', x: R(x), y: R(y), w: R(w), h: R(h), p: { ref: `m:${m.id}`, x: 0.5, y: 0.42, z: 1 } }), form = (x, y, w, h, col) => items.push({ t: 'form', k: 'eck', x: R(x), y: R(y), w: R(w), h: R(h), c: col }), ink = light(ev.hex) ? '#1b1b1f' : '#ffffff', name = book.title || ev.name; let bg = '#ffffff';
  if (page.kind === 'einband') { const band = H * 0.3; photo(page.photo, 0, 0, W, H - band); form(0, H - band, W, band, '@'); head(name, 14 * u, H - band + band * 0.14, W - 28 * u, band * 0.46, 22 * u, { c: ink, va: 'unten' }); text(dates, 14 * u, H - band * 0.36, W - 28 * u, 8 * u, 5.4 * u, { c: ink, wt: 500 }); }
  else if (page.kind === 'titel') { head(name, 20 * u, H * 0.3, W - 40 * u, H * 0.17, 15 * u, { va: 'unten' }); text([dates, ev.place].filter(Boolean).join('\n'), 20 * u, H * 0.49, W - 40 * u, 16 * u, 5 * u, { c: '#55555e' }); form(20 * u, H * 0.49 + 19 * u, 24 * u, 2.4 * u, '@'); }
  else if (page.kind === 'schluss') { head(T`Dabei waren`, 20 * u, H * 0.2, W - 40 * u, 16 * u, 13 * u); text(page.names.join(', '), 20 * u, H * 0.3, W - 40 * u, H * 0.5, 5.4 * u, { lh: 1.48 }); text(T`Danke für ${page.n} gemeinsame Bilder.`, 20 * u, H * 0.84, W - 40 * u, 8 * u, 5 * u, { c: '#77777f' }); }
  else if (page.kind === 'rueck') { bg = '@'; text(ev.name, 20 * u, H - 22 * u, W - 40 * u, 9 * u, 4.4 * u, { c: ink, al: 'mitte', wt: 500 }); }
  else if (page.kind === 'bilder') {
    const caps = texts ? page.photos.map((m) => m.cap).filter(Boolean) : [], one = page.photos.length === 1 && !page.head && !caps.length && !page.notes.length, r = ratio(page.photos[0]), pr = W / H, m = 12 * u; let top = m, bottom = H - m - (texts || page.head ? 5 * u : 0);
    if (one && Math.min(r / pr, pr / r) > 0.75) photo(page.photos[0], 0, 0, W, H);
    else {
      if (page.head) { head(page.head.title, m, top, W - 2 * m, 11 * u, 9 * u); top += 11 * u; if (page.head.place) { text(page.head.place, m, top, W - 2 * m, 7 * u, 4.6 * u, { c: '#55555e' }); top += 7 * u; } top += 2 * u; }
      if (texts && page.notes.length) { const s = page.notes.map((n) => n.text).join('\n'); c.font = `400 ${4.2 * u}px system-ui, sans-serif`; const h = lines(c, s, W - 2 * m, 5).length * 5.8 * u; text(s, m, top, W - 2 * m, h, 4.2 * u, { c: '#33333a' }); top += h + 3 * u; }
      if (caps.length) { const s = caps.join('  |  '); c.font = `400 ${4.6 * u}px system-ui, sans-serif`; const h = lines(c, s, W - 2 * m, 2).length * 6.4 * u; bottom -= h + u; text(s, m, bottom + 1.5 * u, W - 2 * m, h, 4.6 * u, { c: '#55555e' }); }
      for (const b of arrange(page.photos, W - 2 * m, bottom - top, 3 * u)) photo(b.m, m + b.x, top + b.y, b.w, b.h);
    }
  }
  if (['bilder', 'schluss'].includes(page.kind) && !(items.length === 1 && items[0].w === 1000)) { text('', no % 2 ? 12 * u : W - 32 * u, H - 9.5 * u, 20 * u, 5 * u, 3.4 * u, { c: '#8a8a92', al: no % 2 ? 'links' : 'rechts', b: 'seite' }); }
  return { h: Math.round(H * f * 10) / 10, bg: { c: bg }, items };
}
/** Leere Aufteilungen für eine Buchseite: Plätze für Fotos, wahlweise mit Textzeile */
export function layoutsFor(format) {
  const [W, H] = FORMATS[format], h = H * 1000 / W, m = 57, g = 16, foto = (x, y, w, t) => ({ t: 'foto', k: 'eck', x, y, w, h: t, p: null }), i = 1000 - 2 * m, k = h - 2 * m, doc = (...items) => ({ h: Math.round(h * 10) / 10, bg: { c: '#ffffff' }, items }), a = (i - g) / 2, b = (k - g) / 2, line = (y, z = 44, t = 80) => ({ t: 'text', s: T`Dein Text`, x: m, y, w: i, h: t, f: 'anybody', wt: 700, z, c: '#1b1b1f', al: 'mitte', va: 'mitte', lh: 1.15 });
  return [[T`Leeres Blatt`, doc()], [T`Ganze Seite`, doc(foto(0, 0, 1000, h))], [T`Ein Bild mit Rand`, doc(foto(m, m, i, k))], [T`Bild und Text`, doc(foto(m, m, i, k - 100), line(h - m - 80))], [T`Zwei nebeneinander`, doc(foto(m, m, a, k), foto(m + a + g, m, a, k))], [T`Zwei übereinander`, doc(foto(m, m, i, b), foto(m, m + b + g, i, b))],
    [T`Eins groß, zwei klein`, doc(foto(m, m, i * 0.62, k), foto(m + i * 0.62 + g, m, i * 0.38 - g, b), foto(m + i * 0.62 + g, m + b + g, i * 0.38 - g, b))], [T`Vier Bilder`, doc(foto(m, m, a, b), foto(m + a + g, m, a, b), foto(m, m + b + g, a, b), foto(m + a + g, m + b + g, a, b))], [T`Nur Text`, doc(line(h / 2 - 100, 80, 200))]].map(([name, d]) => ({ name, doc: d }));
}
/** Kleines PDF: jede Seite ein JPEG in der richtigen Größe, dazu das Endformat für die Druckerei */
export async function makePdf(pages, book, { dpi = 200, bleed = 0, progress = () => {}, stop = () => false, draw = paint } = {}) {
  await fonts(); const [W, H] = FORMATS[book.format], px = dpi / 25.4, pt = (mm) => (mm * 72 / 25.4).toFixed(2), parts = [], offs = []; let len = 0;
  const enc = new TextEncoder(), add = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.size ?? b.length; }, obj = (n, body) => { offs[n] = len; add(`${n} 0 obj\n${body}\nendobj\n`); };
  const hex = (s) => `<FEFF${[...String(s)].flatMap((ch) => ch.length > 1 ? [ch.charCodeAt(0), ch.charCodeAt(1)] : [ch.charCodeAt(0)]).map((n) => n.toString(16).padStart(4, '0')).join('')}>`;
  add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const c = document.createElement('canvas');
  for (let i = 0; i < pages.length; i++) {
    if (stop()) return null; progress(i, pages.length);
    await draw(c, pages[i], i, book, { px, big: true, bleed });
    const jpg = await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.9); }); if (!jpg) throw new Error(T`Das Buch ist für dieses Gerät zu groß. Nimm einen Computer oder ein kleineres Format.`);
    const n = 4 + i * 3, w = pt(W + 2 * bleed), h = pt(H + 2 * bleed), cmd = `q ${w} 0 0 ${h} 0 0 cm /B Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/TrimBox[${pt(bleed)} ${pt(bleed)} ${pt(W + bleed)} ${pt(H + bleed)}]/Resources<</XObject<</B ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`);
    offs[n + 1] = len; add(`${n + 1} 0 obj\n<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.size}>>\nstream\n`); add(jpg); add('\nendstream\nendobj\n');
    obj(n + 2, `<</Length ${cmd.length}>>\nstream\n${cmd}\nendstream`);
  }
  c.width = c.height = 1;
  obj(1, '<</Type/Catalog/Pages 2 0 R/PageLayout/TwoPageRight>>'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`); obj(3, `<</Title ${hex(book.title || book.ev.name)}/Creator(Knipsrunde)>>`);
  const total = 4 + pages.length * 3, start = len; add(`xref\n0 ${total}\n0000000000 65535 f \n${Array.from({ length: total - 1 }, (_, i) => `${String(offs[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${total}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
export const fonts = () => document.fonts.load('800 20px Anybody').catch(() => {});

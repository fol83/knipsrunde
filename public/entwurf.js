// Eigene Entwürfe: ein Blatt mit frei platzierten Elementen. Karte, Kärtchen, Aushang, Fotobuch und Fotobox-Rahmen nutzen dasselbe.
// Alle Maße in Tausendsteln der Blattbreite. Gezeichnet wird auf ein Canvas, damit Vorschau, Bild, PDF und Ausdruck gleich aussehen.
import { T } from './i18n.js';
import { at, cap } from './common.js';

export const FACES = {
  anybody: [T`Knipsrunde`, 'Anybody, system-ui, sans-serif', [300, 900]], normal: [T`Schlicht`, "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", [400, 700]], fraunces: [T`Klassisch`, 'Fraunces, Georgia, serif', [300, 900]],
  oswald: [T`Plakat`, 'Oswald, Impact, sans-serif', [300, 700]], caveat: [T`Handschrift`, 'Caveat, cursive', [400, 700]], vibes: [T`Festlich`, "'Great Vibes', cursive", [400, 400]], pacifico: [T`Pinsel`, 'Pacifico, cursive', [400, 400]],
};
export const SHAPES = { eck: T`Rechteck`, rund: T`Abgerundet`, kreis: T`Kreis oder Oval`, bogen: T`Torbogen`, herz: T`Herz`, stern: T`Stern`, blume: T`Blume`, sechseck: T`Sechseck`, dreieck: T`Dreieck`, blase: T`Sprechblase`, band: T`Banderole`, linie: T`Linie` };
export const PATTERNS = { '': T`Ohne Muster`, punkte: T`Punkte`, streifen: T`Streifen`, karo: T`Karo`, konfetti: T`Konfetti`, herzen: cap(T`Herzen`), sterne: T`Sterne`, wellen: T`Wellen` };
const need = { anybody: (w) => `${w} ${w >= 700 ? 'expanded ' : ''}20px Anybody`, fraunces: (w) => `${w} 20px Fraunces`, oswald: (w) => `${w} 20px Oswald`, caveat: (w) => `${w} 20px Caveat`, vibes: () => "400 20px 'Great Vibes'", pacifico: () => '400 20px Pacifico' };
export const clone = (x) => JSON.parse(JSON.stringify(x));
let nr = 0; export const uid = () => `${Date.now().toString(36)}${(nr++).toString(36)}`;

/* ---------- Bilder ---------- */
const imgs = new Map();
/** Adresse eines Bildes: „k:“ gehört zum Entwurf, „m:“ ist aus der Galerie, sonst ein Motiv */
export const srcOf = (ref, url, big) => (ref.startsWith('k:') ? url(`/karte/${ref.slice(2)}`) : ref.startsWith('m:') ? `/m/${ref.slice(2)}/${big ? 'web' : 'thumb'}` : `/motiv/${ref.slice(2)}.svg`);
async function fetchImage(ref, url, big) {
  let src = at(srcOf(ref, url, big));
  // Firefox zeichnet SVG nur mit fester Größe
  if (ref.startsWith('a:')) src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent((await (await fetch(src)).text()).replace('<svg ', '<svg width="1500" height="1600" '))}`;
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
}
/** Lädt, was der Entwurf braucht. Danach zeichnet `drawDoc` ohne zu warten. */
export async function prepare(doc, env, big) {
  const jobs = [], want = (ref, large) => { const k = `${ref}${large ? '!' : ''}`; if (!imgs.has(k)) imgs.set(k, { p: fetchImage(ref, env.url, large).then((i) => { const e = imgs.get(k); if (e) e.img = i; if (!i) imgs.delete(k); }) }); const e = imgs.get(k); e.t = Date.now(); jobs.push(e.p); };
  if (doc.bg.p) want(doc.bg.p.ref, true);
  for (const i of doc.items) { if (i.t === 'foto' && i.p) want(i.p.ref, big || i.p.ref.startsWith('k:') || i.w > 420); if (i.t === 'motiv') want(`a:${i.k}`); if (i.t === 'text') { const n = need[i.f]; if (n) jobs.push(document.fonts.load(n(i.wt), i.s || 'Aa').catch(() => {})); } }
  await Promise.all(jobs);
  const large = [...imgs].filter(([k, e]) => k.startsWith('m:') && k.endsWith('!') && e.img).sort((a, b) => a[1].t - b[1].t); for (const [k] of large.slice(0, -16)) imgs.delete(k);
}
const ready = (ref, big) => imgs.get(`${ref}!`)?.img || (!big && imgs.get(ref)?.img) || imgs.get(ref)?.img || null;

/* ---------- Formen ---------- */
/** Umriss einer Form im Kasten 0, 0, w, h */
export function outline(c, k, w, h, rad = 0) {
  c.beginPath(); const s = Math.min(w, h);
  if (k === 'rund') c.roundRect(0, 0, w, h, rad || s * 0.12);
  else if (k === 'kreis') c.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7);
  else if (k === 'bogen') { const r = Math.min(w / 2, h); c.moveTo(0, h); c.lineTo(0, r); c.ellipse(w / 2, r, w / 2, r, 0, Math.PI, 0); c.lineTo(w, h); c.closePath(); }
  else if (k === 'herz') { c.moveTo(w / 2, h * 0.27); c.bezierCurveTo(w * 0.42, -h * 0.02, 0, -h * 0.02, 0, h * 0.34); c.bezierCurveTo(0, h * 0.6, w * 0.32, h * 0.8, w / 2, h); c.bezierCurveTo(w * 0.68, h * 0.8, w, h * 0.6, w, h * 0.34); c.bezierCurveTo(w, -h * 0.02, w * 0.58, -h * 0.02, w / 2, h * 0.27); c.closePath(); }
  else if (k === 'stern' || k === 'sechseck' || k === 'dreieck') { const n = { stern: 10, sechseck: 6, dreieck: 3 }[k], p = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI - Math.PI / 2, r = k === 'stern' && i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }), xs = p.map((x) => x[0]), ys = p.map((x) => x[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((x - x0) / (x1 - x0) * w, (y - y0) / (y1 - y0) * h)); c.closePath(); }
  else if (k === 'blume') { for (let i = 0; i <= 96; i++) { const a = i / 96 * 2 * Math.PI, r = 0.86 + 0.14 * Math.cos(a * 8); c[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r * w / 2, h / 2 + Math.sin(a) * r * h / 2); } c.closePath(); }
  else if (k === 'blase') { const b = h * 0.8, r = Math.min(b, w) * 0.24; c.roundRect(0, 0, w, b, r); c.moveTo(w * 0.2, b - 1); c.lineTo(w * 0.16, h); c.lineTo(w * 0.4, b - 1); }
  else if (k === 'band') { const e = Math.min(h * 0.45, w * 0.12); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w - e, h / 2); c.lineTo(w, h); c.lineTo(0, h); c.lineTo(e, h / 2); c.closePath(); }
  else c.rect(0, 0, w, h);
}
const dice = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
function pattern(c, k, W, H, color, size = 1) {
  c.save(); c.fillStyle = c.strokeStyle = color; const g = 90 * size, put = (x, y, w, draw) => { c.save(); c.translate(x, y); draw(w); c.restore(); };
  if (k === 'streifen') { c.lineWidth = g * 0.35; for (let x = -H; x < W + H; x += g) { c.beginPath(); c.moveTo(x, -20); c.lineTo(x + H + 40, H + 20); c.stroke(); } }
  if (k === 'karo') { c.globalAlpha *= 0.55; for (let x = 0; x < W; x += g) c.fillRect(x, -20, g / 2, H + 40); for (let y = 0; y < H; y += g) c.fillRect(-20, y, W + 40, g / 2); }
  if (k === 'wellen') { c.lineWidth = g * 0.09; for (let y = 0; y < H + g; y += g * 0.6) { c.beginPath(); for (let x = -20; x <= W + 20; x += 12) c[x > -20 ? 'lineTo' : 'moveTo'](x, y + Math.sin(x / g * 3) * g * 0.16); c.stroke(); } }
  if (['punkte', 'herzen', 'sterne'].includes(k)) for (let y = 0, r = 0; y < H + g; y += g * 0.75, r++) for (let x = r % 2 ? g / 2 : 0; x < W + g; x += g) { const s = g * (k === 'punkte' ? 0.24 : 0.34); put(x - s / 2, y - s / 2, s, (w) => { outline(c, { punkte: 'kreis', herzen: 'herz', sterne: 'stern' }[k], w, w); c.fill(); }); }
  if (k === 'konfetti') { const R = dice(77), all = [color, '#ff5a4e', '#ffc72e', '#2b6df5', '#17a673', '#8b5cf6']; for (let i = 0; i < W * H / (g * g) * 1.7; i++) { c.fillStyle = all[i % 6]; c.save(); c.translate(R() * W, R() * H); c.rotate(R() * 6); const s = g * (0.1 + R() * 0.12); if (i % 3) c.fillRect(-s, -s * 0.4, s * 2, s * 0.8); else { c.beginPath(); c.arc(0, 0, s * 0.7, 0, 7); c.fill(); } c.restore(); } }
  c.restore();
}

/* ---------- Text ---------- */
export const fontOf = (i, s) => `${i.it ? 'italic ' : ''}${i.wt} ${i.f === 'anybody' && i.st ? `${i.st} ` : ''}${s}px ${FACES[i.f][1]}`;
/** Text so groß wie eingestellt, kleiner nur, wenn er sonst nicht in den Kasten passt */
export function layoutText(c, i, str) {
  const w = i.w - (i.pad || 0) * 2, h = i.h - (i.pad || 0) * 2, lh = i.lh || 1.15; let s = i.z, lines;
  const wrap = () => str.split('\n').flatMap((p) => { const out = []; let l = ''; for (const word of p.split(/ +/)) { const t = l ? `${l} ${word}` : word; if (l && c.measureText(t).width > w) { out.push(l); l = word; } else l = t; } out.push(l); return out; });
  for (;;) { c.font = fontOf(i, s); lines = wrap(); if (s <= 6 || (lines.length * s * lh <= h + 0.5 && lines.every((l) => c.measureText(l).width <= w + 0.5))) break; s *= 0.96; }
  return { s, lines, lh };
}
const ink = (color, env) => (color === '@' ? env.color : color);

/* ---------- Zeichnen ---------- */
function cover(c, img, p, w, h) { const iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(w / iw, h / ih) * (p.z || 1); c.drawImage(img, -(iw * k - w) * p.x, -(ih * k - h) * p.y, iw * k, ih * k); }
const TONES = { sw: 'grayscale(1) contrast(1.1)', sepia: 'sepia(.8)', warm: 'sepia(.25) saturate(1.3)', blass: 'saturate(.55) brightness(1.1)' };
function item(c, i, env, o) {
  c.save(); c.translate(i.x + i.w / 2, i.y + i.h / 2); c.rotate((i.r || 0) * Math.PI / 180); c.translate(-i.w / 2, -i.h / 2); c.globalAlpha = i.o ?? 1;
  const shade = () => { if (i.sh) { c.shadowColor = '#0008'; c.shadowBlur = 22 * o.k; c.shadowOffsetY = 7 * o.k; } }, plain = () => { c.shadowColor = 'transparent'; };
  if (i.t === 'text') {
    const str = env.text(i); if (i.bg) { shade(); c.fillStyle = ink(i.bg, env); outline(c, i.rad ? 'rund' : 'eck', i.w, i.h, i.rad); c.fill(); plain(); }
    if (str) { const l = layoutText(c, i, str), tall = l.lines.length * l.s * l.lh, p = i.pad || 0, y0 = i.va === 'unten' ? i.h - p - tall : i.va === 'mitte' ? (i.h - tall) / 2 : p; if (i.sh && !i.bg) shade(); c.fillStyle = ink(i.c, env); c.textBaseline = 'middle'; c.textAlign = i.al === 'mitte' ? 'center' : i.al === 'rechts' ? 'right' : 'left'; const x = i.al === 'mitte' ? i.w / 2 : i.al === 'rechts' ? i.w - p : p; l.lines.forEach((t, n) => c.fillText(t, x, y0 + (n + 0.5) * l.s * l.lh)); }
    else if (o.edit) { c.fillStyle = '#8888'; c.font = `400 ${Math.min(34, i.h * 0.6)}px system-ui`; c.textBaseline = 'middle'; c.fillText(T`Text`, 0, i.h / 2); }
  } else if (i.t === 'foto') {
    const img = i.p && ready(i.p.ref, o.big); if (!img && !o.edit) { c.restore(); return; }
    if (i.sh || i.bw) { shade(); outline(c, i.k, i.w, i.h, i.rad); c.fillStyle = i.bw ? ink(i.bc || '#ffffff', env) : '#fff'; c.fill(); plain(); }
    const b = i.bw || 0, w = i.w - 2 * b, h = i.h - (i.pola ? 4.6 : 2) * b; c.translate(b, b); outline(c, i.k, w, h, Math.max(0, (i.rad || 0) - b)); c.clip();
    if (img) { if (TONES[i.tone]) c.filter = TONES[i.tone]; cover(c, img, i.p, w, h); c.filter = 'none'; if (i.dim) { const g = c.createLinearGradient(0, h * 0.2, 0, h * 0.8); g.addColorStop(0, '#0b0e2200'); g.addColorStop(1, `rgba(11,14,34,${i.dim})`); c.fillStyle = g; c.fillRect(0, 0, w, h); } }
    else { c.fillStyle = '#c9ccda'; c.fillRect(0, 0, w, h); c.fillStyle = '#5c6078'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${Math.min(34, w / 7)}px system-ui`; c.fillText(T`Foto wählen`, w / 2, h / 2); }
  } else if (i.t === 'form') {
    if (i.k === 'linie') { shade(); c.strokeStyle = ink(i.c, env); c.lineWidth = i.sw || 4; c.lineCap = 'round'; if (i.dash) c.setLineDash([(i.sw || 4) * 2.5, (i.sw || 4) * 2.5]); c.beginPath(); c.moveTo(0, i.h / 2); c.lineTo(i.w, i.h / 2); c.stroke(); } else { outline(c, i.k, i.w, i.h, i.rad); if (i.c) { shade(); c.fillStyle = ink(i.c, env); c.fill(); plain(); } if (i.sw) { c.strokeStyle = ink(i.sc || '#1b1f3b', env); c.lineWidth = i.sw; c.lineJoin = 'round'; c.stroke(); } }
  } else if (i.t === 'motiv') { const img = ready(`a:${i.k}`); if (img) { shade(); c.drawImage(img, 0, 0, i.w, i.h); } }
  else if (i.t === 'qr') { const img = i.k === 'wlan' ? env.wifiQr : env.qr; if (i.bg !== '') { shade(); c.fillStyle = ink(i.bg || '#ffffff', env); outline(c, 'rund', i.w, i.h, i.rad ?? i.w * 0.07); c.fill(); plain(); } const m = i.bg === '' ? 0 : i.w * 0.09; if (img) c.drawImage(img, m, m, i.w - 2 * m, i.h - 2 * m); else if (o.edit) { c.fillStyle = '#5c6078'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${i.w / 10}px system-ui`; c.fillText(T`WLAN fehlt`, i.w / 2, i.h / 2); } }
  c.restore();
}
/**
 * Entwurf zeichnen. Breite in Bildpunkten, `bleed` in Tausendsteln der Breite.
 * layer: nur „unten“ (alles vor dem Fenster) oder „oben“; Fenster eines Fotobox-Rahmens werden ausgestanzt.
 */
export function drawDoc(canvas, doc, env, { px, bleed = 0, edit = false, big = false } = {}) {
  const k = px / 1000, H = doc.h; const cw = Math.round((1000 + 2 * bleed) * k), ch = Math.round((H + 2 * bleed) * k); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const c = canvas.getContext('2d'), o = { edit, big, k }; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, cw, ch); c.setTransform(k, 0, 0, k, bleed * k, bleed * k); c.imageSmoothingQuality = 'high';
  const b = doc.bg, full = () => c.fillRect(-bleed, -bleed, 1000 + 2 * bleed, H + 2 * bleed);
  if (b.c2) { const a = (b.a ?? 180) * Math.PI / 180, x = Math.sin(a), y = -Math.cos(a), r = Math.abs(x) * 500 + Math.abs(y) * H / 2, g = c.createLinearGradient(500 - x * r, H / 2 - y * r, 500 + x * r, H / 2 + y * r); g.addColorStop(0, ink(b.c, env)); g.addColorStop(1, ink(b.c2, env)); c.fillStyle = g; } else c.fillStyle = ink(b.c || '#ffffff', env); full();
  if (b.m) { c.save(); c.globalAlpha = b.mo ?? 0.25; pattern(c, b.m, 1000, H, ink(b.mc || '#1b1f3b', env), b.ms || 1); c.restore(); }
  if (b.p) { const img = ready(b.p.ref, true); if (img) { c.save(); c.translate(-bleed, -bleed); cover(c, img, b.p, 1000 + 2 * bleed, H + 2 * bleed); if (b.dim) { c.fillStyle = `rgba(11,14,34,${b.dim})`; c.fillRect(0, 0, 1000 + 2 * bleed, H + 2 * bleed); } c.restore(); } }
  if (b.deko && env.deko) { c.save(); env.deko(c, b.deko, doc, cw, bleed); c.restore(); }
  for (const i of doc.items) if (i.t !== 'fenster') item(c, bleed ? spill(i, bleed, H) : i, env, o); else { c.save(); if (!edit) c.globalCompositeOperation = 'destination-out'; c.translate(i.x, i.y); outline(c, i.k, i.w, i.h, i.rad); c.fillStyle = edit ? '#b9c4d6' : '#000'; c.fill(); if (edit && env.sample) { c.clip(); cover2(c, env.sample, i.w, i.h); } c.restore(); }
}
/** Was bis an die Kante reicht, geht im Beschnitt weiter, damit nach dem Schneiden kein weißer Rand bleibt */
const spill = (i, b, H) => { if (i.r || !['foto', 'form'].includes(i.t) || i.k !== 'eck') return i; const l = i.x <= 1 ? b : 0, t = i.y <= 1 ? b : 0, r = i.x + i.w >= 999 ? b : 0, u = i.y + i.h >= H - 1 ? b : 0; return { ...i, x: i.x - l, y: i.y - t, w: i.w + l + r, h: i.h + t + u }; };
const cover2 = (c, img, w, h) => { const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.max(w / iw, h / ih); c.drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k); };
/** Neue Elemente mit sinnvollen Vorgaben, mittig auf dem Blatt */
export function fresh(t, doc, x = {}) {
  const box = (w, h) => ({ id: uid(), t, x: (1000 - w) / 2, y: (doc.h - h) / 2, w, h, r: 0 }), m = Math.min(1000, doc.h);
  if (t === 'text') return { ...box(700, m * 0.14), s: '', f: 'anybody', wt: 700, z: m * 0.07, c: dark(doc) ? '#ffffff' : '#1b1f3b', al: 'mitte', va: 'mitte', lh: 1.15, ...x };
  if (t === 'foto') return { ...box(m * 0.5, m * 0.5), k: 'rund', rad: 24, ...x };
  if (t === 'form') return { ...box(x.k === 'linie' ? 500 : m * 0.3, x.k === 'linie' ? 40 : x.k === 'band' ? m * 0.12 : m * 0.3), c: '@', ...(x.k === 'linie' ? { sw: 6 } : {}), ...x };
  if (t === 'motiv') return { ...box(m * 0.45, m * 0.48), ...x };
  if (t === 'qr') return { ...box(m * 0.3, m * 0.3), k: 'feier', bg: '#ffffff', ...x };
  return { ...box(m * 0.8, m * 0.6), k: 'eck', ...x };
}
export function dark(doc) { const c = doc.bg.p ? '#333333' : /^#/.test(doc.bg.c || '') ? doc.bg.c : '#ffffff', [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return r * 0.3 + g * 0.59 + b * 0.11 < 110; }

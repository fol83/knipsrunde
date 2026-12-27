// Filter und Rahmen der Fotobox. Vorschau und fertiges Bild rechnen mit denselben Werten.
import { cap } from './common.js';
import { T, locale } from './i18n.js';

/** Filter als Kette von CSS-Funktionen: live über CSS, im fertigen Bild als Farbmatrix, weil Safari das im Canvas nicht überall kann */
export const FILTERS = {
  original: [T`Original`, []], sw: [T`Schwarz-Weiß`, [['grayscale', 1], ['contrast', 1.15]]], warm: [T`Warm`, [['sepia', 0.3], ['saturate', 1.35], ['brightness', 1.05]]],
  kuehl: [T`Kühl`, [['hue-rotate', 180], ['sepia', 0.32], ['hue-rotate', -180], ['brightness', 1.04]]], knallig: [T`Knallig`, [['saturate', 1.7], ['contrast', 1.08]]],
  retro: [T`Retro`, [['sepia', 0.5], ['contrast', 0.88], ['brightness', 1.12], ['saturate', 1.2]]], sepia: [T`Sepia`, [['sepia', 0.95], ['contrast', 1.05]]],
};
export const css = (k) => (FILTERS[k] || FILTERS.original)[1].map(([f, v]) => `${f}(${v}${f === 'hue-rotate' ? 'deg' : ''})`).join(' ') || 'none';
const matrix = ([f, v]) => {
  if (f === 'brightness') return [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0];
  if (f === 'contrast') { const o = 127.5 * (1 - v); return [v, 0, 0, o, 0, v, 0, o, 0, 0, v, o]; }
  if (f === 'hue-rotate') { const a = v * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0]; }
  if (f === 'sepia') { const i = 1 - v; return [0.393 + 0.607 * i, 0.769 - 0.769 * i, 0.189 - 0.189 * i, 0, 0.349 - 0.349 * i, 0.686 + 0.314 * i, 0.168 - 0.168 * i, 0, 0.272 - 0.272 * i, 0.534 - 0.534 * i, 0.131 + 0.869 * i, 0]; }
  const s = f === 'grayscale' ? 1 - v : v; return [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s, 0];
};
/** Filter auf eine Kopie der Aufnahme rechnen, das Original bleibt für einen anderen Filter erhalten */
export function filtered(src, key) {
  const steps = (FILTERS[key] || FILTERS.original)[1].map(matrix); if (!steps.length) return src;
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0);
  const img = x.getImageData(0, 0, c.width, c.height), d = img.data, cut = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    for (const m of steps) { const p = cut(m[0] * r + m[1] * g + m[2] * b + m[3]), q = cut(m[4] * r + m[5] * g + m[6] * b + m[7]); b = cut(m[8] * r + m[9] * g + m[10] * b + m[11]); r = p; g = q; }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  x.putImageData(img, 0, 0); return c;
}

/* ---------- Rahmen ---------- */
// Maße in Bildpunkten auf 10 × 15 cm bei 300 dpi: Rand seitlich, Rand oben, Streifen unten
export const FRAMES = {
  ohne: { name: T`Ohne Rahmen`, m: 0, top: 0, band: 0 }, farbe: { name: T`Farbe der Feier`, m: 30, top: 30, band: 150 }, sofort: { name: T`Sofortbild`, m: 60, top: 60, band: 210, bg: '#fdfcf8', ink: '#2b2b30' },
  film: { name: T`Filmstreifen`, m: 40, top: 100, band: 190, bg: '#141416', ink: '#f4e9c8' }, gold: { name: T`Gold`, m: 74, top: 74, band: 180, bg: '#14213a', ink: '#e7c873' }, konfetti: { name: T`Konfetti`, m: 80, top: 80, band: 180, bg: '#ffffff', ink: '#1b1f3b' },
  herzen: { name: cap(T`Herzen`), m: 80, top: 80, band: 180, bg: '#fff0f1', ink: '#a3213c' }, schnee: { name: T`Schnee`, m: 80, top: 80, band: 180, bg: '#1d3d5c', ink: '#ffffff' },
};
/** Selbst gestalteter Rahmen: ein Bild mit durchsichtigem Fenster, quer und hoch */
const own = {};
FRAMES.eigen = { name: T`Eigener Rahmen`, m: 30, top: 30, band: 150, own: true };
export async function loadOwn(list, src) { for (const k of ['rahmenq', 'rahmenh']) { const o = list?.[k]; if (!o) { delete own[k]; continue; } if (own[k]?.v === o.v) continue; const i = new Image(); i.src = src(k, o.v); try { await i.decode(); own[k] = { img: i, win: o.win, v: o.v }; } catch { delete own[k]; } } }
export const ownFor = ([W, H]) => own[W > H ? 'rahmenq' : 'rahmenh'];
export const paper = (wide) => (wide ? [1800, 1200] : [1200, 1800]);
/** Plätze der Bilder auf dem Papier: [x, y, Breite, Höhe] */
export function slots(kind, frame, [W, H]) {
  const { m, top, band } = FRAMES[frame] || FRAMES.farbe, g = 30, o = frame === 'eigen' && ownFor([W, H]);
  if (o) { const [x, y, w, h] = o.win; if (kind !== 'collage') return [[x, y, w, h]]; const a = (w - g) / 2, b = (h - g) / 2; return [0, 1, 2, 3].map((i) => [x + (i % 2) * (a + g), y + Math.floor(i / 2) * (b + g), a, b]); }
  if (kind !== 'collage') return [[m, top, W - 2 * m, H - top - (band || 0)]];
  const a = m || g, t = top || g, w = (W - 2 * a - g) / 2, h = (H - t - (band || g) - g) / 2;
  return [0, 1, 2, 3].map((i) => [a + (i % 2) * (w + g), t + Math.floor(i / 2) * (h + g), w, h]);
}
const seeded = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const heart = (x, s) => { x.beginPath(); x.moveTo(0, s * 0.9); x.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.7, -s * 1.1, 0, -s * 0.35); x.bezierCurveTo(s * 0.7, -s * 1.1, s * 1.5, -s * 0.2, 0, s * 0.9); x.fill(); };
const flake = (x, s) => { x.lineWidth = s * 0.16; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, s); x.moveTo(0, s * 0.55); x.lineTo(s * 0.28, s * 0.83); x.moveTo(0, s * 0.55); x.lineTo(-s * 0.28, s * 0.83); x.stroke(); } };
/** Kleine Formen gleichmäßig rund um das Bild streuen, nie in den Text */
function scatter(x, W, H, f, draw) {
  const r = seeded(77), put = (a, b, s) => { x.save(); x.translate(a, b); x.rotate((r() - 0.5) * 1.2); draw(x, s, r); x.restore(); }, step = 74;
  for (let a = step / 2; a < W; a += step) put(a + (r() - 0.5) * 26, f.top / 2 + (r() - 0.5) * 18, 13 + r() * 13);
  for (let b = f.top + step / 2; b < H - f.band; b += step) { put(f.m / 2 + (r() - 0.5) * 18, b + (r() - 0.5) * 26, 13 + r() * 13); put(W - f.m / 2 + (r() - 0.5) * 18, b + (r() - 0.5) * 26, 13 + r() * 13); }
}
/** Hintergrund, Schmuck und Beschriftung zeichnen. Die Bilder kommen danach auf ihre Plätze. */
export function paintFrame(x, key, [W, H], ev) {
  if (key === 'eigen' && ownFor([W, H])) { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); return; }
  const f = FRAMES[key] || FRAMES.farbe, ink = f.ink || '#1b1f3b';
  x.fillStyle = f.bg || (key === 'ohne' ? '#fff' : ev.color); x.fillRect(0, 0, W, H); if (!f.band) return;
  if (key === 'film') { x.fillStyle = '#fdfcf8'; for (let a = 28; a < W - 30; a += 76) { x.beginPath(); x.roundRect(a, 26, 44, 48, 9); x.fill(); x.beginPath(); x.roundRect(a, H - 60, 44, 40, 9); x.fill(); } }
  if (key === 'gold') { x.strokeStyle = ink; x.lineWidth = 6; x.strokeRect(24, 24, W - 48, H - 48); x.lineWidth = 2.5; x.strokeRect(38, 38, W - 76, H - 76); }
  if (key === 'konfetti') scatter(x, W, H, f, (c, s, r) => { c.fillStyle = [ev.color, '#ff5a5f', '#2f8fff', '#ffc72e', '#22b573', '#8f5bd6'][Math.floor(r() * 6)]; if (r() > 0.45) c.fillRect(-s * 0.4, -s, s * 0.8, s * 2); else { c.beginPath(); c.arc(0, 0, s * 0.7, 0, 7); c.fill(); } });
  if (key === 'herzen') scatter(x, W, H, f, (c, s, r) => { c.fillStyle = ['#e2375a', '#f58aa0', '#c81e45'][Math.floor(r() * 3)]; heart(c, s); });
  if (key === 'schnee') scatter(x, W, H, f, (c, s) => { c.strokeStyle = '#ffffffd9'; flake(c, s); });
  const face = getComputedStyle(document.documentElement).getPropertyValue('--head') || 'system-ui, sans-serif', date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(Date.now());
  const side = Math.max(44, f.m), mid = H - f.band / 2 + (key === 'film' ? -26 : key === 'gold' ? -8 : 4); x.fillStyle = ink; x.textBaseline = 'middle'; x.textAlign = 'left';
  x.font = '600 34px system-ui, sans-serif'; const dw = x.measureText(date).width; x.fillText(date, W - side - dw, mid);
  let s = 74; const room = W - 2 * side - dw - 50; do { x.font = `800 ${s}px ${face}`; s -= 2; } while (x.measureText(ev.name).width > room && s > 22);
  x.fillText(ev.name, side, mid, room);
}
/** Alles zusammen: Rahmen, gefilterte Bilder, bei „Ohne Rahmen“ nur das Bild */
export function composeBox(shots, kind, { frame, filter, ev, wide, scale = 1 }) {
  const size = paper(wide), c = document.createElement('canvas'); c.width = size[0] * scale; c.height = size[1] * scale; const x = c.getContext('2d'); x.scale(scale, scale); x.imageSmoothingQuality = 'high';
  paintFrame(x, frame, size, ev); const place = slots(kind, frame, size);
  shots.map((s) => filtered(s, filter)).forEach((s, i) => { const [a, b, w, h] = place[i], k = Math.max(w / s.width, h / s.height), sw = w / k, sh = h / k; x.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, a, b, w, h); });
  if (frame === 'eigen' && ownFor(size)) x.drawImage(ownFor(size).img, 0, 0, size[0], size[1]);
  return c;
}

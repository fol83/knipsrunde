// Einladungen: gezeichnet auf ein Canvas, damit Vorschau, Bild und Ausdruck gleich aussehen
const INK = '#1b1f3b', NIGHT = '#2b315a', DISPLAY = 'Anybody, system-ui, sans-serif', BODY = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
export const SIZES = { karte: [1654, 2339], handy: [1080, 1920] };

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
/** Text in einen Kasten einpassen: so groß wie möglich, höchstens `max` */
function text(c, str, x, y, w, h, { max = 100, weight = 800, stretch = 'expanded', color = INK, align = 'left', valign = 'top', lh = 1.06, face = DISPLAY } = {}) {
  str = String(str || '').trim();
  if (!str) return { top: y, bottom: y };
  const font = (s) => { c.font = `${weight} ${face === DISPLAY ? stretch : 'normal'} ${s}px ${face}`; };
  const wrap = () => str.split('\n').flatMap((p) => { const out = []; let line = ''; for (const word of p.split(/ +/)) { const t = line ? `${line} ${word}` : word; if (line && c.measureText(t).width > w) { out.push(line); line = word; } else line = t; } out.push(line); return out; });
  let s = max, lines;
  for (;;) { font(s); lines = wrap(); if (s <= 8 || (lines.length * s * lh <= h && lines.every((l) => c.measureText(l).width <= w))) break; s *= 0.96; }
  const tall = lines.length * s * lh, y0 = valign === 'bottom' ? y + h - tall : valign === 'middle' ? y + (h - tall) / 2 : y;
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  const ax = align === 'center' ? x + w / 2 : align === 'right' ? x + w : x;
  lines.forEach((l, i) => c.fillText(l, ax, y0 + (i + 0.5) * s * lh));
  return { top: y0, bottom: y0 + tall, size: s };
}
/** Bild füllt den Kasten; Ausschnitt und Zoom kommen vom Nutzer */
function cover(c, p, x, y, w, h) {
  const iw = p.img.naturalWidth, ih = p.img.naturalHeight, k = Math.max(w / iw, h / ih) * (p.z || 1);
  c.drawImage(p.img, x - (iw * k - w) * p.x, y - (ih * k - h) * p.y, iw * k, ih * k);
}
function clipped(c, path, draw) { c.save(); path(); c.clip(); draw(); c.restore(); }
function photo(c, d, i, x, y, w, h, r = 0, empty = '#ffffff38', glyph = '#ffffffb0') {
  const p = d.photos[i];
  clipped(c, () => rr(c, x, y, w, h, r), () => { if (p) cover(c, p, x, y, w, h); else { c.fillStyle = empty; c.fillRect(x, y, w, h); camera(c, x + w / 2, y + h / 2, Math.min(w, h) * 0.34, glyph); } });
}
function camera(c, x, y, s, color) {
  c.save(); c.strokeStyle = color; c.lineWidth = s * 0.075; c.lineJoin = 'round';
  rr(c, x - s / 2, y - s * 0.3, s, s * 0.66, s * 0.09); c.stroke();
  c.beginPath(); c.moveTo(x - s * 0.2, y - s * 0.3); c.lineTo(x - s * 0.12, y - s * 0.43); c.lineTo(x + s * 0.12, y - s * 0.43); c.lineTo(x + s * 0.2, y - s * 0.3); c.stroke();
  c.beginPath(); c.arc(x, y + s * 0.03, s * 0.17, 0, 7); c.stroke(); c.restore();
}
function qr(c, d, x, y, s, r = s * 0.07) { c.fillStyle = '#fff'; rr(c, x, y, s, s, r); c.fill(); const m = s * 0.09; c.drawImage(d.qr, x + m, y + m, s - 2 * m, s - 2 * m); }
const facts = (d) => [...d.date, d.place].filter(Boolean).join('\n');
function word(c, d, x, y, w, h, { bg = INK, fg = '#fff', align = 'left' } = {}) {
  if (!d.word) return;
  const t = `${d.wordLabel}: ${d.word}`; let s = h * 0.44; const f = () => { c.font = `700 normal ${s}px ${DISPLAY}`; }; f();
  while (c.measureText(t).width > w - h * 0.8 && s > 8) { s *= 0.95; f(); }
  const bw = c.measureText(t).width + h * 0.8, bx = align === 'center' ? x + (w - bw) / 2 : x;
  c.fillStyle = bg; rr(c, bx, y, bw, h, h * 0.24); c.fill(); c.fillStyle = fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, bx + h * 0.4, y + h * 0.53);
}
const small = (c, d, x, y, w, h, o) => d.link && text(c, d.link, x, y, w, h, { max: h * 0.42, weight: 500, face: BODY, lh: 1.25, ...o });

export const LAYOUTS = {
  /* Die Karte ist die Kamera, das Foto sitzt im Objektiv */
  kamera: { name: 'Kamera', photos: 1, draw(c, W, H, d) {
    const u = W / 100, m = 7 * u, low = H - 7 * u;
    c.fillStyle = d.color; c.fillRect(0, 0, W, H);
    const flat = H / W < 1.6, th = flat ? 21 * u : H * 0.19;
    text(c, d.title, m, 6 * u, W - 2 * m, th, { max: 15 * u, stretch: 'extra-expanded', valign: 'middle' });
    const by = th + (flat ? 13 : 17) * u, bh = (flat ? 48 : 58) * u, R = bh * 0.45, cy = by + bh / 2;
    c.fillStyle = INK; rr(c, m + 9 * u, by - 5 * u, 20 * u, 9 * u, 2 * u); c.fill(); rr(c, m, by, W - 2 * m, bh, 6 * u); c.fill();
    c.fillStyle = '#e5383f'; rr(c, W - m - 22 * u, by - 3 * u, 12 * u, 4 * u, 1.4 * u); c.fill();
    c.fillStyle = d.color; c.beginPath(); c.arc(W - m - 9 * u, by + 9 * u, 2.6 * u, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2, cy, R, 0, 7); c.fill();
    if (d.photos[0]) clipped(c, () => { c.beginPath(); c.arc(W / 2, cy, R * 0.9, 0, 7); }, () => cover(c, d.photos[0], W / 2 - R * 0.9, cy - R * 0.9, R * 1.8, R * 1.8));
    else { const s = R * 1.24; c.drawImage(d.qr, W / 2 - s / 2, cy - s / 2, s, s); }
    const y = by + bh + 5 * u, q = d.photos[0] ? 30 * u : 0, tw = W - 2 * m - (q ? q + 5 * u : 0), wh = d.word ? 8 * u : 0;
    if (q) qr(c, d, W - m - q, low - q - (d.link ? 6 * u : 0), q);
    const f = text(c, facts(d), m, y, tw, (low - y) * 0.36, { max: 5.4 * u, weight: 700, stretch: 'normal', lh: 1.22 });
    const t = text(c, d.text, m, f.bottom + 2.5 * u, tw, low - f.bottom - (wh ? wh + 6 * u : 3 * u) - (d.link && !q ? 6 * u : 0), { max: 3.7 * u, weight: 500, face: BODY, lh: 1.35 });
    word(c, d, m, t.bottom + 3 * u, tw, wh);
    small(c, d, m, low - 4 * u, W - 2 * m, 5.5 * u, { align: q ? 'right' : 'left' });
  } },
  /* Ein Foto über die ganze Karte */
  vollbild: { name: 'Vollbild', photos: 1, draw(c, W, H, d) {
    const u = W / 100, m = 7 * u, low = H - 7 * u, q = 29 * u, k = 37 * u, top = H * 0.42;
    c.fillStyle = NIGHT; c.fillRect(0, 0, W, H);
    if (d.photos[0]) cover(c, d.photos[0], 0, 0, W, H); else camera(c, W / 2, H * 0.27, 34 * u, d.color);
    const g = c.createLinearGradient(0, H * 0.28, 0, H * 0.78); g.addColorStop(0, '#12152d00'); g.addColorStop(0.55, '#12152dc8'); g.addColorStop(1, '#12152df2'); c.fillStyle = g; c.fillRect(0, H * 0.28, W, H);
    const wh = d.word ? 8 * u : 0, by = low - k - (d.link ? 6 * u : 0);
    text(c, d.title, m, top, W - 2 * m, by - top - 5 * u, { max: 14 * u, color: '#fff', stretch: 'extra-expanded', valign: 'bottom' });
    qr(c, d, W - m - q, by + k - q, q);
    const tw = W - 2 * m - q - 5 * u, f = text(c, facts(d), m, by, tw, k * 0.45, { max: 5 * u, weight: 700, stretch: 'normal', color: d.color, lh: 1.2 });
    if (wh) word(c, d, m, by + k - wh, tw, wh, { bg: d.color, fg: INK });
    text(c, d.text, m, f.bottom + 1.8 * u, tw, by + k - wh - f.bottom - 3.6 * u, { max: 3.3 * u, weight: 500, face: BODY, color: '#fff', lh: 1.3 });
    small(c, d, m, low - 4 * u, W - 2 * m, 5.5 * u, { color: '#ffffffd0', align: 'right' });
  } },
  /* Sofortbilder auf dem Tisch */
  sofortbild: { name: 'Sofortbilder', photos: 3, draw(c, W, H, d) {
    const u = W / 100, m = 7 * u, low = H - 7 * u, n = Math.max(1, d.photos.length);
    c.fillStyle = NIGHT; c.fillRect(0, 0, W, H);
    const zone = H * (H / W < 1.6 ? 0.42 : 0.47), z = H / W < 1.6 ? 0.9 : 1, spots = n === 1 ? [[50, 0.5, 58, -4]] : n === 2 ? [[31, 0.42, 45, -8], [68, 0.58, 45, 6]] : [[28, 0.33, 40, -9], [72, 0.36, 40, 7], [49, 0.69, 40, -3]];
    spots.forEach(([px, py, pw, a], i) => {
      const w = pw * u * z, h = w * 1.16; c.save(); c.translate(px * u, 4 * u + zone * py); c.rotate(a * Math.PI / 180);
      c.shadowColor = '#0009'; c.shadowBlur = 4 * u; c.shadowOffsetY = u; c.fillStyle = '#fff'; c.fillRect(-w / 2, -h / 2, w, h); c.shadowColor = 'transparent';
      const b = w * 0.055; photo(c, d, i, -w / 2 + b, -h / 2 + b, w - 2 * b, h - b - w * 0.2, 0, d.color, INK); c.restore();
    });
    const q = 28 * u, k = 36 * u, by = low - k - (d.link ? 6 * u : 0), ty = zone + 7 * u, tw = W - 2 * m - q - 5 * u, wh = d.word ? 8 * u : 0;
    text(c, d.title, m, ty, W - 2 * m, by - ty - 4 * u, { max: 11 * u, color: d.color, stretch: 'extra-expanded', valign: 'middle' });
    qr(c, d, W - m - q, by + k - q, q);
    const f = text(c, facts(d), m, by, tw, k * 0.45, { max: 4.8 * u, weight: 700, stretch: 'normal', color: '#fff', lh: 1.2 });
    text(c, d.text, m, f.bottom + 1.8 * u, tw, by + k - wh - f.bottom - 3.6 * u, { max: 3.3 * u, weight: 500, face: BODY, color: '#dfe3f7', lh: 1.3 });
    if (wh) word(c, d, m, by + k - wh, tw, wh, { bg: d.color, fg: INK });
    small(c, d, m, low - 4 * u, W - 2 * m, 5.5 * u, { color: '#c3c9e8', align: 'right' });
  } },
  /* Filmstreifen am Rand */
  film: { name: 'Filmstreifen', photos: 4, draw(c, W, H, d) {
    const u = W / 100, sw = 40 * u, x0 = 5 * u, n = 4;
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#14172c'; c.fillRect(x0, 0, sw, H);
    const step = H / 24; for (let i = 0; i < 24; i++) for (const x of [x0 + 1.4 * u, x0 + sw - 4.2 * u]) { c.fillStyle = '#fff'; rr(c, x, i * step + step * 0.28, 2.8 * u, step * 0.44, 0.6 * u); c.fill(); }
    const fh = H / n; for (let i = 0; i < n; i++) photo(c, d, d.photos.length ? i % d.photos.length : 0, x0 + 6 * u, i * fh + 1.2 * u, sw - 12 * u, fh - 2.4 * u, 1.2 * u, d.color, INK);
    const x = x0 + sw + 6 * u, w = W - x - 6 * u, low = H - 7 * u, q = Math.min(w, 36 * u), by = low - q - (d.link ? 7 * u : 0), wh = d.word ? 7.5 * u : 0;
    const t = text(c, d.title, x, 7 * u, w, H * 0.27, { max: 11 * u, stretch: 'normal', lh: 1.02 });
    c.fillStyle = d.color; c.fillRect(x, t.bottom + 4 * u, 16 * u, 2 * u);
    const f = text(c, facts(d), x, t.bottom + 10 * u, w, H * 0.16, { max: 4.6 * u, weight: 700, stretch: 'normal', lh: 1.25 });
    const p = text(c, d.text, x, f.bottom + 3 * u, w, by - f.bottom - wh - 12 * u, { max: 3.6 * u, weight: 500, face: BODY, lh: 1.35 });
    if (wh) word(c, d, x, p.bottom + 3 * u, w, wh);
    c.drawImage(d.qr, x, by, q, q); small(c, d, x, by + q + 1.6 * u, w, 7 * u);
  } },
  /* Eintrittskarte mit Abriss */
  ticket: { name: 'Eintrittskarte', photos: 1, draw(c, W, H, d) {
    const u = W / 100, m = 6 * u, w = W - 2 * m, h = H - 2 * m, cut = m + h * 0.69, n = 4 * u, r = 3 * u;
    c.fillStyle = d.color; c.fillRect(0, 0, W, H);
    const shape = () => { c.beginPath(); c.moveTo(m + r, m); c.arcTo(m + w, m, m + w, m + r, r); c.lineTo(m + w, cut - n); c.arc(m + w, cut, n, -Math.PI / 2, Math.PI / 2, true); c.arcTo(m + w, m + h, m, m + h, r); c.arcTo(m, m + h, m, cut, r); c.lineTo(m, cut + n); c.arc(m, cut, n, Math.PI / 2, -Math.PI / 2, true); c.arcTo(m, m, m + w, m, r); c.closePath(); };
    c.fillStyle = '#fff'; shape(); c.fill();
    const ph = h * (H / W < 1.6 ? 0.29 : 0.36); clipped(c, shape, () => photo(c, d, 0, m, m, w, ph, 0, INK, d.color));
    c.strokeStyle = INK; c.lineWidth = 0.5 * u; c.setLineDash([1.6 * u, 1.6 * u]); c.beginPath(); c.moveTo(m + n + 2 * u, cut); c.lineTo(m + w - n - 2 * u, cut); c.stroke(); c.setLineDash([]);
    const x = m + 6 * u, iw = w - 12 * u, ty = m + ph + 5 * u, th = cut - ty - 5 * u;
    const t = text(c, d.title, x, ty, iw, th * 0.42, { max: 11.5 * u, stretch: 'extra-expanded' });
    const f = text(c, facts(d), x, t.bottom + 3 * u, iw, th * 0.29, { max: 4.8 * u, weight: 700, stretch: 'normal', lh: 1.22 });
    text(c, d.text, x, f.bottom + 2 * u, iw, cut - f.bottom - 6 * u, { max: 3.4 * u, weight: 500, face: BODY, lh: 1.3 });
    const sh = m + h - cut, q = Math.min(sh - 9 * u, 36 * u), qy = cut + (sh - q) / 2 + 0.5 * u, tx = x + q + 6 * u, tw = m + w - 6 * u - tx;
    c.drawImage(d.qr, x, qy, q, q);
    const s = text(c, d.scan, tx, qy, tw, q * 0.42, { max: 6 * u, stretch: 'normal' });
    if (d.word) word(c, d, tx, s.bottom + 2.5 * u, tw, 7.5 * u);
    small(c, d, tx, qy + q - 8 * u, tw, 8 * u, { valign: 'bottom' });
  } },
  /* Ruhig und festlich, für Hochzeit, Taufe oder Jubiläum */
  festlich: { name: 'Festlich', photos: 1, draw(c, W, H, d) {
    const u = W / 100, mid = (y, hh, s, o) => text(c, s, 14 * u, y, 72 * u, hh, { align: 'center', ...o });
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.strokeStyle = d.color; c.lineWidth = 1.1 * u; c.strokeRect(4.5 * u, 4.5 * u, W - 9 * u, H - 9 * u);
    const flat = H / W < 1.6, pw = (flat ? 40 : 46) * u, ph = H * (flat ? 0.27 : 0.33), px = (W - pw) / 2, py = (flat ? 9 : 11) * u, arch = () => { c.beginPath(); c.moveTo(px, py + ph); c.lineTo(px, py + pw / 2); c.arc(W / 2, py + pw / 2, pw / 2, Math.PI, 0); c.lineTo(px + pw, py + ph); c.closePath(); };
    clipped(c, arch, () => photo(c, d, 0, px, py, pw, ph, 0, d.color, INK));
    const low = H - 8.5 * u, q = (flat ? 22 : 25) * u, by = low - q - (d.link ? 5.5 * u : 0), wh = d.word ? 7 * u : 0, y = py + ph + 4.5 * u, room = by - (wh ? wh + 5 * u : 3 * u) - y;
    const t = mid(y, room * 0.38, d.title, { max: 9 * u, weight: 300, stretch: 'extra-expanded', lh: 1.14 });
    const f = mid(t.bottom + 2.4 * u, room * 0.28, facts(d), { max: 3.9 * u, weight: 500, stretch: 'expanded', lh: 1.45 });
    mid(f.bottom + 2 * u, y + room - f.bottom - 2 * u, d.text, { max: 3.2 * u, weight: 400, face: BODY, lh: 1.4 });
    if (wh) word(c, d, 14 * u, by - wh - 3 * u, 72 * u, wh, { bg: d.color, fg: INK, align: 'center' });
    c.drawImage(d.qr, (W - q) / 2, by, q, q); small(c, d, 14 * u, by + q + 1.2 * u, 72 * u, 5 * u, { align: 'center', max: 2.1 * u });
  } },
};
export async function paintCard(canvas, layout, format, data) {
  await Promise.all(['300 extra-expanded', '500 expanded', '700 normal', '800 extra-expanded', '800 expanded', '800 normal'].map((f) => document.fonts.load(`${f} 40px Anybody`)));
  const [W, H] = SIZES[format]; canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d'); c.imageSmoothingQuality = 'high';
  (LAYOUTS[layout] || LAYOUTS.kamera).draw(c, W, H, data);
}

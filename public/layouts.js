// Einladungen: gezeichnet auf ein Canvas, damit Vorschau, Bild und Ausdruck gleich aussehen
const INK = '#1b1f3b', NIGHT = '#2b315a', DISPLAY = 'Anybody, system-ui, sans-serif', BODY = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
export const SIZES = { karte: [1654, 2339], handy: [1080, 1920], mini: [1004, 638] };

/** Beim Zerlegen für den Editor wandern Texte, Fotos und QR-Codes in diese Liste, statt gezeichnet zu werden */
let rec = null;
function take(c, W, x, y, w, h, more) {
  const m = c.getTransform(), k = Math.hypot(m.a, m.b), f = 1000 / W, cx = x + w / 2, cy = y + h / 2, X = (m.a * cx + m.c * cy + m.e) * f, Y = (m.b * cx + m.d * cy + m.f) * f, R = (n) => Math.round(n * 10) / 10, B = w * k * f, H = h * k * f;
  const it = { x: R(X - B / 2), y: R(Y - H / 2), w: R(B), h: R(H), r: R(Math.atan2(m.b, m.a) * 180 / Math.PI), ...more(k * f) }, i = rec.items.findIndex((o) => o.t === 'text' && it.t === 'text' && o.s === it.s && o.x === it.x && o.y === it.y); if (i >= 0) rec.items.splice(i, 1);
  rec.items.push(it);
}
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
  if (rec) {
    const free = valign === 'top' ? Math.min(h, tall * 1.2) : h, one = { left: 'links', center: 'mitte', right: 'rechts' };
    take(c, rec.W, x, y, w, free, (k) => ({ t: 'text', s: str, f: face === DISPLAY ? 'anybody' : 'normal', wt: weight, st: face === DISPLAY && stretch !== 'normal' ? stretch : '', z: Math.round(Math.min(max, h / lh) * k * 10) / 10, c: color, al: one[align], va: { top: 'oben', middle: 'mitte', bottom: 'unten' }[valign], lh }));
    return { top: y0, bottom: y0 + tall, size: s };
  }
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  const ax = align === 'center' ? x + w / 2 : align === 'right' ? x + w : x;
  lines.forEach((l, i) => c.fillText(l, ax, y0 + (i + 0.5) * s * lh));
  return { top: y0, bottom: y0 + tall, size: s };
}
/** Bild füllt den Kasten; Ausschnitt und Zoom kommen vom Nutzer */
function cover(c, p, x, y, w, h) {
  if (rec) { const q = rec.clip, near = q && Math.abs(q.w - w) < 3 && Math.abs(q.h - h) < 3; take(c, rec.W, x, y, w, h, (k) => ({ t: 'foto', k: near ? q.k : 'eck', rad: near ? Math.round(q.r * k) : 0, p: p.ref ? { ref: p.ref, x: p.x, y: p.y, z: p.z || 1 } : null, ...(w >= rec.W * 0.98 && h >= rec.W ? { dim: 0.9 } : {}) })); return; }
  const iw = p.img.naturalWidth, ih = p.img.naturalHeight, k = Math.max(w / iw, h / ih) * (p.z || 1);
  c.drawImage(p.img, x - (iw * k - w) * p.x, y - (ih * k - h) * p.y, iw * k, ih * k);
}
function clipped(c, path, draw) {
  const was = rec?.clip;
  if (rec) { rec.clip = null; const a = c.arc, r = c.roundRect; c.arc = (x, y, R, ...z) => { rec.clip = { k: 'kreis', w: 2 * R, h: 2 * R, r: 0 }; a.call(c, x, y, R, ...z); }; c.roundRect = (x, y, w, h, q) => { rec.clip = { k: 'rund', w, h, r: typeof q === 'number' ? q : 0 }; if (rec.clip.r === 0) rec.clip.k = 'eck'; r.call(c, x, y, w, h, q); }; c.save(); path(); delete c.arc; delete c.roundRect; } else { c.save(); path(); }
  c.clip(); draw(); c.restore(); if (rec) rec.clip = was;
}
function photo(c, d, i, x, y, w, h, r = 0, empty = '#ffffff38', glyph = '#ffffffb0') {
  const p = d.photos[i]; if (rec && !p) { cover2(c, {}, x, y, w, h); return; }
  clipped(c, () => rr(c, x, y, w, h, r), () => { if (p) cover(c, p, x, y, w, h); else { c.fillStyle = empty; c.fillRect(x, y, w, h); camera(c, x + w / 2, y + h / 2, Math.min(w, h) * 0.34, glyph); } });
}
function camera(c, x, y, s, color) {
  c.save(); c.strokeStyle = color; c.lineWidth = s * 0.075; c.lineJoin = 'round';
  rr(c, x - s / 2, y - s * 0.3, s, s * 0.66, s * 0.09); c.stroke();
  c.beginPath(); c.moveTo(x - s * 0.2, y - s * 0.3); c.lineTo(x - s * 0.12, y - s * 0.43); c.lineTo(x + s * 0.12, y - s * 0.43); c.lineTo(x + s * 0.2, y - s * 0.3); c.stroke();
  c.beginPath(); c.arc(x, y + s * 0.03, s * 0.17, 0, 7); c.stroke(); c.restore();
}
const code = (c, img, x, y, s) => { if (rec) take(c, rec.W, x, y, s, s, () => ({ t: 'qr', k: img && img === rec.wifiQr ? 'wlan' : 'feier', bg: '' })); else c.drawImage(img, x, y, s, s); };
function qr(c, d, x, y, s, r = s * 0.07) { if (rec) { take(c, rec.W, x, y, s, s, (k) => ({ t: 'qr', k: d.qr === rec.wifiQr ? 'wlan' : 'feier', bg: '#ffffff', rad: Math.round(r * k) })); return; } c.fillStyle = '#fff'; rr(c, x, y, s, s, r); c.fill(); const m = s * 0.09; code(c, d.qr, x + m, y + m, s - 2 * m); }
const facts = (d) => [...d.date, d.place].filter(Boolean).join('\n');
function word(c, d, x, y, w, h, { bg = INK, fg = '#fff', align = 'left' } = {}) {
  if (!d.word) return;
  const t = `${d.wordLabel}: ${d.word}`; let s = h * 0.44; const f = () => { c.font = `700 normal ${s}px ${DISPLAY}`; }; f();
  while (c.measureText(t).width > w - h * 0.8 && s > 8) { s *= 0.95; f(); }
  const bw = c.measureText(t).width + h * 0.8, bx = align === 'center' ? x + (w - bw) / 2 : x;
  if (rec) { take(c, rec.W, bx, y, bw, h, (k) => ({ t: 'text', s: t, f: 'anybody', wt: 700, st: '', z: Math.round(h * 0.44 * k * 10) / 10, c: fg, bg, rad: Math.round(h * 0.24 * k), pad: Math.round(h * 0.2 * k), al: 'mitte', va: 'mitte', lh: 1.1 })); return; }
  c.fillStyle = bg; rr(c, bx, y, bw, h, h * 0.24); c.fill(); c.fillStyle = fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, bx + h * 0.4, y + h * 0.53);
}
const small = (c, d, x, y, w, h, o) => d.link && text(c, d.link, x, y, w, h, { max: h * 0.42, weight: 500, face: BODY, lh: 1.25, ...o });

/* ---------- Bausteine der Motto-Karten ---------- */
/** Zufall mit festem Start: Vorschau, Bild und Ausdruck streuen gleich */
const dice = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const fillAll = (c, W, H, color) => { c.fillStyle = color; c.fillRect(0, 0, W, H); };
const motif = (c, d, x, y, w) => { if (d.motif) c.drawImage(d.motif, x, y, w, w * 640 / 600); };
const spin = (c, x, y, a, draw) => { c.save(); c.translate(x, y); c.rotate(a); draw(); c.restore(); };
/** Termin, Ort, Text und Codewort links, QR-Code rechts. Liefert die Oberkante. */
function lower(c, W, H, d, { m = 0.07 * W, ink = INK, soft = ink, tag = INK, tagInk = '#fff', bottom = m, k = 0.37 * W, q = 0.29 * W, frame } = {}) {
  const u = W / 100, low = H - bottom, by = low - k - (d.link ? 6 * u : 0), tw = W - 2 * m - q - 5 * u, wh = d.word ? 8 * u : 0;
  if (frame) { c.fillStyle = frame; rr(c, W - m - q - 1.4 * u, by + k - q - 1.4 * u, q + 2.8 * u, q + 2.8 * u, 3 * u); c.fill(); }
  qr(c, d, W - m - q, by + k - q, q);
  const f = text(c, facts(d), m, by, tw, k * 0.45, { max: 4.9 * u, weight: 700, stretch: 'normal', color: ink, lh: 1.2 });
  text(c, d.text, m, f.bottom + 1.8 * u, tw, by + k - wh - f.bottom - 3.6 * u, { max: 3.4 * u, weight: 500, face: BODY, color: soft, lh: 1.3 });
  if (wh) word(c, d, m, by + k - wh, tw, wh, { bg: tag, fg: tagInk });
  small(c, d, m, low - 4 * u, W - 2 * m, 5.5 * u, { color: soft, align: 'right' });
  return by;
}
/** Durchhängende Schnur, ruft at(x, y, winkel, i) an n Stellen auf */
function cord(c, x0, y0, x1, y1, sag, n, color, lw, at) {
  const p = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
  c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = p(i / 40); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [x, y] = p(t), [a, b] = p(t + 0.01); at(x, y, Math.atan2(b - y, a - x), i); }
}
const PARTY = ['#ff5a4e', '#ffc72e', '#2b6df5', '#17a673', '#8b5cf6', '#ff8fb8'];
/** Blatt mit Spitze bei (0, 0), wächst nach oben */
const leaf = (c, l, w, color) => { c.fillStyle = color; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-w, -l * 0.55, 0, -l); c.quadraticCurveTo(w, -l * 0.55, 0, 0); c.fill(); };
const day = (d) => d.when && d.num;

export const LAYOUTS = {
  /* Die Karte ist die Kamera, das Foto sitzt im Objektiv */
  kamera: { name: 'Kamera', photos: 1, draw(c, W, H, d) {
    const u = W / 100, m = 7 * u, low = H - 7 * u;
    c.fillStyle = d.color; c.fillRect(0, 0, W, H);
    const flat = H / W < 1.6, th = flat ? H * 0.14 : H * 0.19;
    text(c, d.title, m, 6 * u, W - 2 * m, th, { max: 15 * u, stretch: 'extra-expanded', valign: 'middle' });
    const by = th + (flat ? 13 : 17) * u, bh = flat ? H * 0.335 : 58 * u, R = bh * 0.45, cy = by + bh / 2;
    c.fillStyle = INK; rr(c, m + 9 * u, by - 5 * u, 20 * u, 9 * u, 2 * u); c.fill(); rr(c, m, by, W - 2 * m, bh, 6 * u); c.fill();
    c.fillStyle = '#e5383f'; rr(c, W - m - 22 * u, by - 3 * u, 12 * u, 4 * u, 1.4 * u); c.fill();
    c.fillStyle = d.color; c.beginPath(); c.arc(W - m - 9 * u, by + 9 * u, 2.6 * u, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2, cy, R, 0, 7); c.fill();
    if (d.photos[0]) clipped(c, () => { c.beginPath(); c.arc(W / 2, cy, R * 0.9, 0, 7); }, () => cover(c, d.photos[0], W / 2 - R * 0.9, cy - R * 0.9, R * 1.8, R * 1.8));
    else { const s = R * 1.24; code(c, d.qr, W / 2 - s / 2, cy - s / 2, s); }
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
    const zone = H * (H / W < 1.6 ? 0.42 : 0.47), z = H / W < 1.6 ? Math.min(0.9, H / (163 * u)) : 1, spots = n === 1 ? [[50, 0.5, 58, -4]] : n === 2 ? [[31, 0.42, 45, -8], [68, 0.58, 45, 6]] : [[28, 0.33, 40, -9], [72, 0.36, 40, 7], [49, 0.69, 40, -3]];
    spots.forEach(([px, py, pw, a], i) => {
      const w = pw * u * z, h = w * 1.16; c.save(); c.translate(px * u, 4 * u + zone * py); c.rotate(a * Math.PI / 180);
      if (rec) { take(c, rec.W, -w / 2, -h / 2, w, h, (k) => ({ t: 'foto', k: 'eck', rad: 0, p: d.photos[i]?.ref ? { ref: d.photos[i].ref, x: d.photos[i].x, y: d.photos[i].y, z: d.photos[i].z || 1 } : null, bw: Math.round(w * 0.055 * k), bc: '#ffffff', pola: true, sh: true })); c.restore(); return; }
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
    code(c, d.qr, x, by, q); small(c, d, x, by + q + 1.6 * u, w, 7 * u);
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
    code(c, d.qr, x, qy, q);
    const s = text(c, d.scan, tx, qy, tw, q * 0.36, { max: 6 * u, stretch: 'normal' });
    if (d.word) word(c, d, tx, s.bottom + 1.6 * u, tw, 7 * u);
    small(c, d, tx, qy + q - 6.5 * u, tw, 6.5 * u, { valign: 'bottom' });
  } },
  /* Das Bild zum Anlass, 61 Motive */
  motiv: { name: 'Motiv zum Anlass', photos: 0, draw(c, W, H, d) {
    const u = W / 100, flat = H / W < 1.6, top = Math.min(84 * u, H - 73 * u), w = d.wide ? W : Math.min(W, top * 1.24);
    fillAll(c, W, H, d.wall || d.color); clipped(c, () => { c.beginPath(); c.rect(0, 0, W, top + 6 * u); }, () => motif(c, d, (W - w) / 2, d.wide ? 0 : 1.5 * u, w));
    c.fillStyle = '#fff'; rr(c, 0, top, W, H, [7 * u, 7 * u, 0, 0]); c.fill();
    const by = lower(c, W, H, d, { frame: d.color });
    text(c, d.title, 7 * u, top + 4.5 * u, 86 * u, by - top - 8 * u, { max: 12.5 * u, stretch: 'extra-expanded', valign: 'middle' });
  } },
  /* Buntes Konfetti rund um den Titel */
  konfetti: { name: 'Konfetti', photos: 1, draw(c, W, H, d) {
    const u = W / 100, R = dice(7), p = d.photos[0], end = H - (d.link ? 53 : 47) * u; fillAll(c, W, H, '#fff');
    for (let i = 0; i < 190; i++) {
      const x = R() * W, y = R() * end, s = (0.7 + R()) * u; c.fillStyle = c.strokeStyle = i % 4 ? PARTY[i % 6] : d.color;
      spin(c, x, y, R() * 6.3, () => { if (i % 5 === 0) { c.beginPath(); c.arc(0, 0, s * 0.8, 0, 7); c.fill(); } else if (i % 5 === 1) { c.lineWidth = 0.55 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(-2 * s, 0); c.bezierCurveTo(-s, -2 * s, s * 0.2, 2 * s, 2 * s, 0); c.stroke(); } else c.fillRect(-s * 1.3, -s * 0.45, s * 2.6, s * 0.9); });
    }
    const pr = (H / W < 1.6 ? 20 : 25) * u, py = 8 * u, by = lower(c, W, H, d, { tag: d.color, tagInk: INK, frame: d.color }), ty = p ? py + 2 * pr + 4 * u : 15 * u, th = by - ty - 7 * u;
    c.fillStyle = '#fff'; if (p) { c.beginPath(); c.arc(W / 2, py + pr, pr + 1.8 * u, 0, 7); c.fill(); clipped(c, () => { c.beginPath(); c.arc(W / 2, py + pr, pr, 0, 7); }, () => cover(c, p, W / 2 - pr, py, 2 * pr, 2 * pr)); }
    c.fillStyle = d.color; rr(c, 7 * u, ty, 86 * u, th, 6 * u); c.fill(); text(c, d.title, 12 * u, ty + 3 * u, 76 * u, th - 6 * u, { max: 14 * u, stretch: 'extra-expanded', align: 'center', valign: 'middle' });
  } },
  /* Lichterkette am Sommerabend */
  lichter: { name: 'Lichterkette', photos: 0, draw(c, W, H, d) {
    const u = W / 100, g = c.createLinearGradient(0, 0, 0, H), R = dice(3); g.addColorStop(0, '#14183a'); g.addColorStop(0.6, '#3a2f63'); g.addColorStop(1, '#8a4b6b'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + R() * 0.6})`; c.beginPath(); c.arc(R() * W, R() * H * 0.5, (0.12 + R() * 0.22) * u, 0, 7); c.fill(); }
    const bulb = (x, y, _a, i) => { const col = i % 3 ? '#ffd98a' : d.color, r = 2 * u, hy = y + 3.6 * u, l = c.createRadialGradient(x, hy, 0, x, hy, 7 * u); l.addColorStop(0, `${col}b0`); l.addColorStop(1, `${col}00`); c.fillStyle = l; c.fillRect(x - 7 * u, hy - 7 * u, 14 * u, 14 * u); c.fillStyle = '#0c0f28'; c.fillRect(x - 0.7 * u, y - 0.2 * u, 1.4 * u, 1.9 * u); c.fillStyle = col; c.beginPath(); c.ellipse(x, hy, r * 0.8, r, 0, 0, 7); c.fill(); };
    cord(c, -4 * u, 4 * u, W + 4 * u, 14 * u, 14 * u, 9, '#0c0f28', 0.5 * u, bulb); cord(c, -4 * u, 21 * u, W + 4 * u, 25 * u, 13 * u, 9, '#0c0f28', 0.5 * u, bulb);
    const by = lower(c, W, H, d, { ink: '#fff', soft: '#efe6f3', tag: d.color, tagInk: INK });
    text(c, d.title, 7 * u, 42 * u, 86 * u, by - 47 * u, { max: 15 * u, color: '#fff', stretch: 'extra-expanded', valign: 'middle' });
  } },
  /* Wimpelketten für Dorf, Verein und Straße */
  wimpel: { name: 'Wimpelkette', photos: 1, draw(c, W, H, d) {
    const u = W / 100, p = d.photos[0]; fillAll(c, W, H, d.color);
    const flag = (cols) => (x, y, a, i) => spin(c, x, y, a, () => { c.fillStyle = cols[i % cols.length]; c.beginPath(); c.moveTo(-5 * u, 0); c.lineTo(5 * u, 0); c.lineTo(0, 11 * u); c.fill(); });
    const by = lower(c, W, H, d, { q: 30 * u }), y0 = 31 * u, ph = p ? (by - y0) * 0.5 : 0;
    if (p) { c.fillStyle = '#fff'; rr(c, 7 * u, y0 - 4 * u, 86 * u, ph + 4 * u, 4 * u); c.fill(); photo(c, d, 0, 8.4 * u, y0 - 2.6 * u, 83.2 * u, ph + 1.2 * u, 3 * u); }
    cord(c, -3 * u, 13 * u, W + 3 * u, 2 * u, 9 * u, 9, INK, 0.45 * u, flag(['#ff5a4e', '#fff', '#2b6df5'])); cord(c, -3 * u, -2 * u, W + 3 * u, 5 * u, 7 * u, 10, INK, 0.45 * u, flag(['#fff', INK, '#ffc72e']));
    text(c, d.title, 7 * u, y0 + ph + 3 * u, 86 * u, by - y0 - ph - 8 * u, { max: 15 * u, stretch: 'extra-expanded', valign: 'middle' });
  } },
  /* Kranz aus Blättern, für Hochzeit, Taufe und Kommunion */
  kranz: { name: 'Blätterkranz', photos: 0, draw(c, W, H, d) {
    const u = W / 100, flat = H / W < 1.6, R = dice(11), r = flat ? Math.min(33 * u, (H - 66 * u) / 2) : 38 * u, cx = W / 2, cy = flat ? r + 7 * u : 50 * u, G = ['#2f6b4f', '#5d9474', '#8db79a', '#3f7f62']; fillAll(c, W, H, '#fdfefd');
    for (let i = 0; i < 118; i++) { const a = i / 118 * 6.2832, k = r + (R() - 0.5) * 5 * u; spin(c, cx + Math.cos(a) * k, cy + Math.sin(a) * k, a + Math.PI / 2 + (i % 2 ? 0.95 : 2.2) + (R() - 0.5) * 0.5, () => leaf(c, (6 + R() * 3.5) * u, (2.1 + R()) * u, G[i % 4])); }
    for (let i = 0; i < 22; i++) { const a = R() * 6.2832, k = r + (R() - 0.5) * 7 * u; c.fillStyle = i % 3 ? d.color : '#fff'; c.beginPath(); c.arc(cx + Math.cos(a) * k, cy + Math.sin(a) * k, (0.8 + R() * 0.8) * u, 0, 7); c.fill(); }
    const iw = r * 1.38; text(c, d.title, cx - iw / 2, cy - r * 0.5, iw, r, { max: 8.6 * u, weight: 300, stretch: 'extra-expanded', align: 'center', valign: 'middle', lh: 1.16 });
    if (flat) { lower(c, W, H, d, { tag: G[0], k: 38 * u, q: 30 * u }); return; }
    const low = H - 7 * u, q = 26 * u, by = low - q - (d.link ? 5 * u : 0), wh = d.word ? 7 * u : 0, y = cy + r + 9 * u, room = by - (wh ? wh + 4.5 * u : 3 * u) - y, mid = (yy, hh, t, o) => text(c, t, 12 * u, yy, 76 * u, hh, { align: 'center', ...o });
    const f = mid(y, room * 0.55, facts(d), { max: 4 * u, weight: 500, stretch: 'expanded', lh: 1.4 }); mid(f.bottom + 1.5 * u, y + room - f.bottom - 1.5 * u, d.text, { max: 3.1 * u, weight: 400, face: BODY, lh: 1.35 });
    if (wh) word(c, d, 12 * u, by - wh - 2.5 * u, 76 * u, wh, { bg: G[0], align: 'center' }); code(c, d.qr, (W - q) / 2, by, q); small(c, d, 12 * u, by + q + 1 * u, 76 * u, 5 * u, { align: 'center', max: 2.1 * u });
  } },
  /* Leuchtschrift für die Party */
  neon: { name: 'Neon', photos: 0, draw(c, W, H, d) {
    const u = W / 100, m = 7 * u, h0 = H * 0.36; fillAll(c, W, H, '#0d0a1c');
    const g = c.createRadialGradient(W / 2, h0, 0, W / 2, h0, 75 * u); g.addColorStop(0, `${d.color}55`); g.addColorStop(1, `${d.color}00`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const by = lower(c, W, H, d, { ink: '#fff', soft: '#d9d3f2', tag: d.color, tagInk: INK }), glow = (color, w, draw) => { c.save(); c.strokeStyle = color; c.lineWidth = w; c.shadowColor = color; for (const b of [7, 3]) { c.shadowBlur = b * u; draw(); } c.shadowBlur = 0; c.strokeStyle = '#ffffffd0'; c.lineWidth = w * 0.35; draw(); c.restore(); };
    const box = (o, r) => () => { rr(c, m + o, m + o, W - 2 * m - 2 * o, by - m - 6 * u - 2 * o, r); c.stroke(); }; glow(d.color, 1.1 * u, box(0, 6 * u)); glow('#4de1ff', 0.7 * u, box(3.4 * u, 3.6 * u));
    c.save(); c.shadowColor = d.color; c.shadowBlur = 6 * u; const at = [m + 8 * u, m + 8 * u, W - 2 * m - 16 * u, by - m - 22 * u, { max: 15 * u, color: d.color, stretch: 'extra-expanded', align: 'center', valign: 'middle' }]; text(c, d.title, ...at); c.shadowBlur = 1.6 * u; text(c, d.title, at[0], at[1], at[2], at[3], { ...at[4], color: '#fff' }); c.restore();
  } },
  /* Kreidetafel mit dem Motiv des Anlasses */
  tafel: { name: 'Kreidetafel', photos: 0, draw(c, W, H, d) {
    const u = W / 100, f = 4 * u, R = dice(5), chalk = '#f4f3ea'; fillAll(c, W, H, '#a9743f');
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(70,38,14,${0.05 + R() * 0.12})`; c.fillRect(0, R() * H, W, (0.1 + R() * 0.3) * u); }
    c.fillStyle = '#25382f'; rr(c, f, f, W - 2 * f, H - 2 * f, 1.4 * u); c.fill();
    for (let i = 0; i < 16; i++) { const x = R() * W, y = R() * H, r = (12 + R() * 18) * u, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#ffffff0d'); g.addColorStop(1, '#ffffff00'); clipped(c, () => { c.beginPath(); c.rect(f, f, W - 2 * f, H - 2 * f); }, () => { c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }); }
    const w = (H / W < 1.6 ? 46 : 62) * u, my = f + 3 * u, ty = my + w * (d.wide ? 0.8 : 0.84); clipped(c, () => rr(c, (W - w) / 2, my, w, w * 0.8, 3 * u), () => motif(c, d, (W - w) / 2, my, w));
    const by = lower(c, W, H, d, { m: 10 * u, bottom: 9 * u, k: 36 * u, q: 27 * u, ink: chalk, soft: '#dfe4d8', tag: chalk, tagInk: '#25382f' });
    const t = text(c, d.title, 10 * u, ty + 2 * u, 80 * u, by - ty - 9 * u, { max: 13 * u, weight: 500, stretch: 'extra-expanded', color: chalk, align: 'center', valign: 'middle' });
    c.strokeStyle = d.color; c.lineWidth = 0.9 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(34 * u, t.bottom + 1.6 * u); c.bezierCurveTo(44 * u, t.bottom + 0.2 * u, 54 * u, t.bottom + 3 * u, 66 * u, t.bottom + 1.2 * u); c.stroke();
  } },
  /* Postkarte mit Briefmarke, für Reisen und Ausflüge */
  postkarte: { name: 'Postkarte', photos: 1, draw(c, W, H, d) {
    const u = W / 100, b = 3.6 * u; fillAll(c, W, H, '#fff');
    for (const [x, y, w, h] of [[0, 0, W, b], [0, H - b, W, b], [0, 0, b, H], [W - b, 0, b, H]]) clipped(c, () => { c.beginPath(); c.rect(x, y, w, h); }, () => { for (let i = -20, n = 0; i * 7 * u < W + H; i++, n++) { c.fillStyle = ['#d8343f', '#fff', '#2459c4', '#fff'][n % 4]; c.beginPath(); c.moveTo(i * 7 * u, 0); c.lineTo((i + 1) * 7 * u, 0); c.lineTo((i + 1) * 7 * u - H, H); c.lineTo(i * 7 * u - H, H); c.fill(); } });
    const x = 8 * u, ph = H * (H / W < 1.6 ? 0.36 : 0.42); clipped(c, () => rr(c, x, x, W - 2 * x, ph, 2 * u), () => { if (d.photos[0]) cover(c, d.photos[0], x, x, W - 2 * x, ph); else { fillAll(c, W, H, d.wall || d.color); const w = Math.min(W - 2 * x, ph * 1.18); motif(c, d, d.wide ? x : (W - w) / 2, x, d.wide ? W - 2 * x : w); } });
    const sw = 22 * u, sh = 26 * u, sx = W - x - sw - 3 * u, sy = x + ph - 12 * u; c.save(); c.shadowColor = '#0005'; c.shadowBlur = 1.5 * u; c.fillStyle = '#fff'; c.fillRect(sx, sy, sw, sh); c.restore();
    c.fillStyle = '#fff'; for (let i = 0; i <= 11; i++) { for (const yy of [sy, sy + sh]) { c.beginPath(); c.arc(sx + i * sw / 11, yy, 0.75 * u, 0, 7); c.fill(); } } clipped(c, () => { c.beginPath(); c.rect(sx + 1.8 * u, sy + 1.8 * u, sw - 3.6 * u, sh - 3.6 * u); }, () => { fillAll(c, W, H, d.wall || d.color); motif(c, d, sx + 1.8 * u, sy + 1.8 * u, sw - 3.6 * u); });
    c.save(); c.globalAlpha = 0.6; c.strokeStyle = INK; c.lineWidth = 0.4 * u; const px = sx - 3 * u, py = sy + sh - 5 * u; for (const r of [8, 5.6]) { c.beginPath(); c.arc(px, py, r * u, 0, 7); c.stroke(); } for (let i = 0; i < 4; i++) { c.beginPath(); const yy = py - 3 * u + i * 2.2 * u; c.moveTo(px + 8 * u, yy); for (let k = 0; k < 4; k++) c.quadraticCurveTo(px + (10 + k * 4) * u, yy + (k % 2 ? 1.4 : -1.4) * u, px + (12 + k * 4) * u, yy); c.stroke(); } if (day(d)) text(c, `${d.num}\n${d.mon}`, px - 5 * u, py - 4 * u, 10 * u, 8 * u, { max: 3.6 * u, weight: 700, stretch: 'normal', align: 'center', valign: 'middle' }); c.restore();
    const by = lower(c, W, H, d, { m: 9 * u, bottom: 8 * u, q: 28 * u }), ty = x + ph + 5 * u; text(c, d.title, 9 * u, ty, 46 * u, by - ty - 5 * u, { max: 10.5 * u, stretch: 'expanded', valign: 'middle' });
  } },
  /* Verschneiter Hügel */
  schnee: { name: 'Winterabend', photos: 0, draw(c, W, H, d) {
    const u = W / 100, R = dice(21), g = c.createLinearGradient(0, 0, 0, H * 0.7), hy = H - (H / W < 1.6 ? 62 : 72) * u; g.addColorStop(0, '#0b2347'); g.addColorStop(1, '#4f82b5'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const s = (0.8 + R() * 2.6) * u; c.strokeStyle = `rgba(255,255,255,${0.12 + R() * 0.26})`; c.lineWidth = s * 0.16; c.lineCap = 'round'; spin(c, R() * W, R() * hy, R(), () => { for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s); c.moveTo(-s * 0.3, -s * 0.9); c.lineTo(0, -s * 0.6); c.lineTo(s * 0.3, -s * 0.9); c.stroke(); } }); }
    const tree = (x, y, s) => { for (const [w, yy] of [[5, 0], [4, -4], [3, -7.6]]) { c.fillStyle = '#1d5a46'; c.beginPath(); c.moveTo(x - w * s, y + yy * s); c.lineTo(x, y + (yy - 6.5) * s); c.lineTo(x + w * s, y + yy * s); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - w * 0.42 * s, y + (yy - 3.8) * s); c.lineTo(x, y + (yy - 6.5) * s); c.lineTo(x + w * 0.42 * s, y + (yy - 3.8) * s); c.quadraticCurveTo(x, y + (yy - 2.8) * s, x - w * 0.42 * s, y + (yy - 3.8) * s); c.fill(); } };
    c.fillStyle = '#dce9f5'; c.beginPath(); c.moveTo(0, hy + 2 * u); c.quadraticCurveTo(W * 0.3, hy - 12 * u, W, hy + 6 * u); c.lineTo(W, H); c.lineTo(0, H); c.fill(); for (const [x, y, s] of [[9, 3, 1.1], [20, 0.5, 0.8], [84, 5, 1.2], [93, 8, 0.85]]) tree(x * u, hy + y * u, s * u);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, hy + 9 * u); c.quadraticCurveTo(W * 0.65, hy - 1 * u, W, hy + 13 * u); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    lower(c, W, H, d, { tag: '#1d5a46' }); text(c, d.title, 7 * u, 7 * u, 86 * u, hy - 22 * u, { max: 15 * u, color: '#fff', stretch: 'extra-expanded', valign: 'middle' });
  } },
  /* Rautenmuster mit Schild */
  rauten: { name: 'Rauten', photos: 0, draw(c, W, H, d) {
    const u = W / 100, rw = 12.5 * u, rh = 18 * u; fillAll(c, W, H, '#fff'); c.fillStyle = d.color;
    for (let y = 0; y < H + rh; y += rh) for (let x = 0; x < W + rw; x += rw) { c.beginPath(); c.moveTo(x, y - rh / 2); c.lineTo(x + rw / 2, y); c.lineTo(x, y + rh / 2); c.lineTo(x - rw / 2, y); c.fill(); }
    const m = 9 * u, flat = H / W < 1.6, w = (flat ? 38 : 50) * u; c.save(); c.shadowColor = '#0004'; c.shadowBlur = 3 * u; c.fillStyle = '#fff'; rr(c, m, m, W - 2 * m, H - 2 * m, 5 * u); c.fill(); c.restore(); c.strokeStyle = d.color; c.lineWidth = 0.8 * u; rr(c, m + 2 * u, m + 2 * u, W - 2 * m - 4 * u, H - 2 * m - 4 * u, 3.6 * u); c.stroke();
    const my = m + 5 * u; clipped(c, () => { c.beginPath(); c.arc(W / 2, my + w / 2, w / 2, 0, 7); }, () => { fillAll(c, W, H, d.wall || d.color); motif(c, d, W / 2 - w * 0.56, my + w * 0.03, w * 1.12); });
    const by = lower(c, W, H, d, { m: 14.5 * u, bottom: 14 * u, k: 32 * u, q: 25 * u }), ty = my + w + 3 * u; text(c, d.title, 14 * u, ty, 72 * u, by - ty - 4 * u, { max: 12 * u, stretch: 'expanded', align: 'center', valign: 'middle' });
  } },
  /* Weihnachtskugeln am Zweig */
  weihnacht: { name: 'Weihnachtskugeln', photos: 0, draw(c, W, H, d) {
    const u = W / 100, R = dice(24); fillAll(c, W, H, '#123f30'); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.1 + R() * 0.4})`; c.beginPath(); c.arc(R() * W, R() * H, (0.2 + R() * 0.5) * u, 0, 7); c.fill(); }
    for (let i = 0; i < 150; i++) { const x = R() * W, y = (3 + R() * 7 + Math.sin(x / W * 3.1) * 5) * u; c.strokeStyle = ['#1d6b4c', '#2b8a62', '#175a40'][i % 3]; c.lineWidth = 0.55 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - 6 * u); c.lineTo(x + (R() - 0.5) * 12 * u, y + 2 * u); c.stroke(); }
    [[13, 27, 6.5, '#d8343f'], [31, 37, 8, d.color], [52, 29, 6, '#fff'], [70, 39, 8.5, '#d8343f'], [89, 28, 6.5, d.color]].forEach(([x, y, r, col]) => { x *= u; y *= u; r *= u; c.strokeStyle = '#e9d9a0'; c.lineWidth = 0.35 * u; c.beginPath(); c.moveTo(x, 6 * u); c.lineTo(x, y - r); c.stroke(); c.fillStyle = '#e9c65a'; c.fillRect(x - 1.3 * u, y - r - 1.4 * u, 2.6 * u, 2 * u); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); clipped(c, () => { c.beginPath(); c.arc(x, y, r, 0, 7); }, () => { c.fillStyle = '#0000001f'; c.fillRect(x - r, y - r * 0.22, 2 * r, r * 0.5); }); c.fillStyle = '#ffffff70'; c.beginPath(); c.ellipse(x - r * 0.38, y - r * 0.45, r * 0.16, r * 0.3, 0.7, 0, 7); c.fill(); });
    const by = lower(c, W, H, d, { ink: '#fff', soft: '#dcebe3', tag: d.color, tagInk: INK }), ty = (H / W < 1.6 ? 49 : 56) * u; text(c, d.title, 7 * u, ty, 86 * u, by - ty - 5 * u, { max: 14 * u, color: '#fff', stretch: 'extra-expanded', valign: 'middle' });
  } },
  /* Feuerwerk um Mitternacht */
  feuerwerk: { name: 'Feuerwerk', photos: 0, draw(c, W, H, d) {
    const u = W / 100, R = dice(31), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060a1f'); g.addColorStop(1, '#1d2a66'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    [[22, 24, 19, '#ffc72e'], [73, 19, 23, '#ff6fa3'], [50, 45, 15, '#5bd6ff'], [90, 47, 12, '#ffc72e'], [8, 50, 11, '#8be28b']].forEach(([x, y, r, col]) => { const n = 26; c.globalAlpha = y > 40 ? 0.4 : 1; for (let i = 0; i < n; i++) spin(c, x * u, y * u, i / n * 6.2832, () => { const l = r * u * (0.72 + R() * 0.28), s = c.createLinearGradient(0, 0, 0, -l); s.addColorStop(0, `${col}00`); s.addColorStop(1, col); c.strokeStyle = s; c.lineWidth = 0.5 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -l * 0.18); c.lineTo(0, -l); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -l, 0.42 * u, 0, 7); c.fill(); }); }); c.globalAlpha = 1;
    const by = lower(c, W, H, d, { ink: '#fff', soft: '#d5dcf6', tag: d.color, tagInk: INK }), ty = H / W < 1.6 ? 34 * u : 62 * u; c.save(); c.shadowColor = '#060a1f'; c.shadowBlur = 5 * u; for (let i = 0; i < 2; i++) text(c, d.title, 7 * u, ty, 86 * u, by - ty - 5 * u, { max: 15 * u, color: '#fff', stretch: 'extra-expanded', valign: 'middle', align: 'center' }); c.restore();
  } },
  /* ---- Nur für Urlaub und Ferien ---- */
  bordkarte: { name: 'Bordkarte', trip: true, photos: 0, draw(c, W, H, d) {
    const u = W / 100, m = 6 * u, w = W - 2 * m, flat = H / W < 1.6, cut = H - (flat ? 47 : 55) * u, n = 4 * u; fillAll(c, W, H, d.color); c.fillStyle = '#fff'; rr(c, m, m, w, H - 2 * m, 5 * u); c.fill();
    clipped(c, () => rr(c, m, m, w, H - 2 * m, 5 * u), () => { c.fillStyle = INK; c.fillRect(m, m, w, 15 * u); }); text(c, d.pass, m + 6 * u, m + 3 * u, 52 * u, 9 * u, { max: 6 * u, color: '#fff', stretch: 'extra-expanded', valign: 'middle' });
    c.strokeStyle = d.color; c.lineWidth = 0.7 * u; c.setLineDash([1.4 * u, 1.8 * u]); c.beginPath(); c.moveTo(m + 60 * u, m + 10.5 * u); c.quadraticCurveTo(m + 70 * u, m + 1 * u, m + 78 * u, m + 6.5 * u); c.stroke(); c.setLineDash([]);
    spin(c, m + 81 * u, m + 6.6 * u, 0.35, () => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(4.6 * u, 0); c.quadraticCurveTo(3.4 * u, -0.9 * u, 1.4 * u, -0.7 * u); c.lineTo(-1.2 * u, -4 * u); c.lineTo(-2.3 * u, -4 * u); c.lineTo(-1.1 * u, -0.6 * u); c.lineTo(-3 * u, -0.5 * u); c.lineTo(-4 * u, -1.7 * u); c.lineTo(-4.8 * u, -1.7 * u); c.lineTo(-4.2 * u, 0); c.lineTo(-4.8 * u, 1.7 * u); c.lineTo(-4 * u, 1.7 * u); c.lineTo(-3 * u, 0.5 * u); c.lineTo(-1.1 * u, 0.6 * u); c.lineTo(-2.3 * u, 4 * u); c.lineTo(-1.2 * u, 4 * u); c.lineTo(1.4 * u, 0.7 * u); c.quadraticCurveTo(3.4 * u, 0.9 * u, 4.6 * u, 0); c.fill(); });
    const x = m + 6 * u, iw = w - 12 * u, y0 = m + 20 * u, fh = 13 * u, F = d.fields.slice(0, 4), rows = Math.ceil(F.length / 2), fy = cut - rows * fh - 1 * u;
    text(c, d.title, x, y0, iw, fy - y0 - 4 * u, { max: 14 * u, stretch: 'extra-expanded', valign: 'middle' });
    F.forEach(([l, v], i) => { const fx = x + (i % 2) * iw / 2, yy = fy + Math.floor(i / 2) * fh; text(c, l, fx, yy, iw / 2 - 3 * u, 3.6 * u, { max: 2.9 * u, weight: 500, face: BODY, color: '#5b6080' }); text(c, v, fx, yy + 3.8 * u, iw / 2 - 3 * u, 7 * u, { max: 5 * u, weight: 700, stretch: 'normal' }); });
    c.fillStyle = d.color; for (const cx of [m, m + w]) { c.beginPath(); c.arc(cx, cut, n, 0, 7); c.fill(); } c.strokeStyle = INK; c.lineWidth = 0.4 * u; c.setLineDash([1.5 * u, 1.5 * u]); c.beginPath(); c.moveTo(m + n + 2 * u, cut); c.lineTo(m + w - n - 2 * u, cut); c.stroke(); c.setLineDash([]);
    const q = (flat ? 31 : 36) * u, qy = cut + (H - m - cut - q) / 2, tx = x + q + 5 * u, tw = m + w - 6 * u - tx; code(c, d.qr, x, qy, q); text(c, d.text, tx, qy, tw, q * 0.54, { max: 3.5 * u, weight: 500, face: BODY, lh: 1.3 });
    if (d.link) text(c, d.link, tx, qy + q * 0.6, tw, 6 * u, { max: 2.4 * u, weight: 500, face: BODY, lh: 1.25 }); const R = dice(9); for (let bx = tx; bx < tx + tw - 1.4 * u;) { const s = (0.3 + Math.floor(R() * 3) * 0.35) * u; c.fillStyle = INK; c.fillRect(bx, qy + q - 5 * u, s, 5 * u); bx += s + (0.4 + R() * 0.6) * u; }
  } },
  reiseroute: { name: 'Reiseroute', trip: true, photos: 0, draw(c, W, H, d) {
    const u = W / 100, top = H - (H / W < 1.6 ? 69 : 86) * u; fillAll(c, W, H, '#a9d8ec'); const R = dice(17);
    c.fillStyle = '#f3ead0'; for (const [x, y, rx, ry, a] of [[18, 16, 34, 20, 0.3], [70, 52, 44, 24, -0.25], [92, 10, 22, 16, 0.6], [6, 62, 22, 16, 0.2]]) { spin(c, x * u, y * u, a, () => { c.beginPath(); for (let i = 0; i <= 28; i++) { const t = i / 28 * 6.2832, k = 1 + 0.12 * Math.sin(t * 3 + x) + 0.07 * Math.sin(t * 7 + y); c.lineTo(Math.cos(t) * rx * u * k, Math.sin(t) * ry * u * k); } c.fill(); }); }
    c.strokeStyle = '#ffffff90'; c.lineWidth = 0.35 * u; for (let i = 0; i < 12; i++) { const x = R() * W, y = R() * top; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1.5 * u, y - 1.2 * u, x + 3 * u, y); c.quadraticCurveTo(x + 4.5 * u, y + 1.2 * u, x + 6 * u, y); c.stroke(); }
    c.fillStyle = '#7cae7a'; for (const [x, y] of [[10, 12], [14, 10], [80, 46], [84, 49], [88, 45], [62, 60]]) { c.beginPath(); c.moveTo((x - 2) * u, y * u); c.lineTo(x * u, (y - 5) * u); c.lineTo((x + 2) * u, y * u); c.fill(); }
    const stops = [[14, 24], [41, 14], [58, 37], [86, 27]].map(([x, y]) => [x * u, y * u * (H / W < 1.6 ? 1 : 1.3)]); c.strokeStyle = '#d8343f'; c.lineWidth = 0.9 * u; c.lineCap = 'round'; c.setLineDash([0.1 * u, 2.3 * u]); c.beginPath(); c.moveTo(...stops[0]); for (let i = 1; i < 4; i++) { const [a, b] = stops[i - 1], [x, y] = stops[i]; c.bezierCurveTo(a + (x - a) * 0.5, b, a + (x - a) * 0.5, y, x, y); } c.stroke(); c.setLineDash([]);
    stops.forEach(([x, y], i) => { const s = (i === 3 ? 1.5 : 0.9) * u; c.fillStyle = i === 3 ? '#d8343f' : '#fff'; c.strokeStyle = '#d8343f'; c.lineWidth = 0.7 * u; if (i < 3) { c.beginPath(); c.arc(x, y, 1.9 * u, 0, 7); c.fill(); c.stroke(); } else { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 4.6 * s, y - 5 * s, x - 3.4 * s, y - 9.4 * s, x, y - 9.4 * s); c.bezierCurveTo(x + 3.4 * s, y - 9.4 * s, x + 4.6 * s, y - 5 * s, x, y); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - 6.1 * s, 1.4 * s, 0, 7); c.fill(); } });
    c.save(); c.shadowColor = '#0003'; c.shadowBlur = 3 * u; c.fillStyle = '#fff'; rr(c, 0, top, W, H, [7 * u, 7 * u, 0, 0]); c.fill(); c.restore(); const by = lower(c, W, H, d, { frame: d.color }); text(c, d.title, 7 * u, top + 4 * u, 86 * u, by - top - 7 * u, { max: 12 * u, stretch: 'extra-expanded', valign: 'middle' });
  } },
  koffer: { name: 'Kofferanhänger', trip: true, photos: 0, draw(c, W, H, d) {
    const u = W / 100, m = 8 * u, k = 17 * u, y0 = 12 * u, flat = H / W < 1.6; fillAll(c, W, H, d.color); c.strokeStyle = INK; c.lineWidth = 1.1 * u; c.beginPath(); c.moveTo(W / 2, y0 + 8 * u); c.bezierCurveTo(W * 0.42, 0, W * 0.62, -2 * u, W * 0.7, -8 * u); c.stroke();
    c.save(); c.shadowColor = '#0004'; c.shadowBlur = 3 * u; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(m + k, y0); c.lineTo(W - m - k, y0); c.lineTo(W - m, y0 + k); c.arcTo(W - m, H - m, W / 2, H - m, 4 * u); c.arcTo(m, H - m, m, y0 + k, 4 * u); c.lineTo(m, y0 + k); c.closePath(); c.fill(); c.restore(); c.fillStyle = d.color; c.beginPath(); c.arc(W / 2, y0 + 8 * u, 3.2 * u, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.9 * u; c.stroke();
    const w = (flat ? 36 : 48) * u, my = y0 + 14 * u; clipped(c, () => { c.beginPath(); c.arc(W / 2, my + w / 2, w / 2, 0, 7); }, () => { fillAll(c, W, H, d.wall || d.color); motif(c, d, W / 2 - w / 2, my, w); });
    const by = lower(c, W, H, d, { m: 14 * u, bottom: 12 * u, k: 32 * u, q: 26 * u }), ty = my + w + 2 * u; text(c, d.title, 14 * u, ty, 72 * u, by - ty - 3 * u, { max: 11 * u, stretch: 'expanded', align: 'center', valign: 'middle' });
  } },
  /* Großes Datum, klare Schrift */
  plakat: { name: 'Plakat', photos: 1, draw(c, W, H, d) {
    const u = W / 100, m = 7 * u, p = d.photos[0], cut = H * 0.45; fillAll(c, W, H, INK); c.fillStyle = d.color; c.fillRect(0, 0, W, cut);
    if (p) { const pw = 40 * u; cover2(c, p, W - pw, 0, pw, cut); }
    const w = (p ? 48 : 86) * u; if (day(d)) { text(c, d.num, m, 3 * u, w, cut * 0.68, { max: 60 * u, stretch: 'extra-expanded', lh: 0.95, valign: 'middle' }); text(c, d.mon, m, cut * 0.72, w, cut * 0.2, { max: 11 * u, stretch: 'expanded', valign: 'middle' }); } else motif(c, d, m, 4 * u, Math.min(w, cut * 0.95));
    const by = lower(c, W, H, d, { ink: '#fff', soft: '#d5d9ee', tag: d.color, tagInk: INK }); text(c, d.title, m, cut + 5 * u, W - 2 * m, by - cut - 10 * u, { max: 13 * u, color: '#fff', stretch: 'extra-expanded', valign: 'middle' });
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
    code(c, d.qr, (W - q) / 2, by, q); small(c, d, 14 * u, by + q + 1.2 * u, 72 * u, 5 * u, { align: 'center', max: 2.1 * u });
  } },
};
const cover2 = (c, p, x, y, w, h) => clipped(c, () => { c.beginPath(); c.rect(x, y, w, h); }, () => cover(c, p, x, y, w, h));

/** Rückseite: So geht's in drei Schritten, auf Wunsch mit WLAN davor */
function back(c, W, H, d) {
  const u = W / 100, m = 8 * u, wifi = d.wifi && d.wifiQr; fillAll(c, W, H, d.color);
  const t = text(c, d.how, m, 7 * u, W - 2 * m, 18 * u, { max: 12 * u, stretch: 'extra-expanded', valign: 'middle' }), q = (wifi ? 40 : 58) * u, qy = t.bottom + 6 * u;
  if (wifi) { for (const [x, i, l] of [[m, d.wifiQr, d.wifiStep], [W - m - q, d.qr, d.scan]]) { qr(c, { qr: i }, x, qy, q); text(c, l, x, qy + q + 2 * u, q, 9 * u, { max: 4.2 * u, weight: 700, stretch: 'normal', align: 'center' }); } } else qr(c, d, (W - q) / 2, qy, q);
  let y = qy + q + (wifi ? 14 : 6) * u; const room = H - y - 17 * u, sh = Math.min(17 * u, room / 3);
  d.steps.forEach((s, i) => { const r = Math.min(5 * u, sh * 0.38), cy = y + sh * (i + 0.5); c.fillStyle = INK; c.beginPath(); c.arc(m + r, cy, r, 0, 7); c.fill(); text(c, String(i + 1), m, cy - r, 2 * r, 2 * r, { max: r * 1.2, color: '#fff', stretch: 'normal', align: 'center', valign: 'middle' }); text(c, s, m + 2 * r + 4 * u, cy - sh * 0.45, W - 2 * m - 2 * r - 4 * u, sh * 0.9, { max: 5.4 * u, weight: 700, stretch: 'normal', valign: 'middle', lh: 1.15 }); });
  y = H - 13 * u; if (d.word) word(c, d, m, y, W - 2 * m, 8 * u); else small(c, d, m, y, W - 2 * m, 7 * u);
}
/** Aushang: Hier wird fotografiert */
function notice(c, W, H, d) {
  const u = W / 100, m = 9 * u; fillAll(c, W, H, d.color); c.fillStyle = INK; rr(c, m, m, W - 2 * m, 44 * u, 7 * u); c.fill(); camera(c, W / 2, m + 23 * u, 34 * u, d.color);
  const t = text(c, d.sign.title, m, 58 * u, W - 2 * m, 22 * u, { max: 12 * u, stretch: 'extra-expanded', align: 'center', valign: 'middle' }), sh = (H - t.bottom - 13 * u) / 3;
  d.sign.points.forEach((s, i) => { const y = t.bottom + 5 * u + i * sh; c.fillStyle = '#fff'; rr(c, m, y, W - 2 * m, sh - 2.5 * u, 4 * u); c.fill(); text(c, s, m + 6 * u, y + 2 * u, W - 2 * m - 12 * u, sh - 6.5 * u, { max: 5.4 * u, weight: 500, face: BODY, valign: 'middle', lh: 1.25 }); });
}
/** Kärtchen im Format einer Visitenkarte */
function mini(c, W, H, d) {
  const u = H / 100, q = 68 * u, x = q + 15 * u, w = W - x - 7 * u; fillAll(c, W, H, d.color); qr(c, d, 8 * u, 16 * u, q);
  const t = text(c, d.title, x, 16 * u, w, 30 * u, { max: 13 * u, stretch: 'normal' }); text(c, d.scan, x, t.bottom + 3 * u, w, 18 * u, { max: 7.5 * u, weight: 500, face: BODY, lh: 1.25 });
  if (d.word) { text(c, d.wordLabel, x, 63 * u, w, 7 * u, { max: 6 * u, weight: 500, face: BODY }); text(c, d.word, x, 70.5 * u, w, 13.5 * u, { max: 11 * u, stretch: 'normal' }); } else if (d.link) text(c, d.link, x, 66 * u, w, 18 * u, { max: 6.6 * u, weight: 500, face: BODY, lh: 1.25, valign: 'bottom' });
}
/** side: vorn, rueck, mini oder hinweis. scale verkleinert für die Auswahl. */
export async function paintCard(canvas, layout, format, data, { side = 'vorn', scale = 1 } = {}) {
  await Promise.all(['300 extra-expanded', '500 expanded', '500 extra-expanded', '700 normal', '800 extra-expanded', '800 expanded', '800 normal'].map((f) => document.fonts.load(`${f} 40px Anybody`)));
  const [W, H] = SIZES[side === 'mini' ? 'mini' : format]; canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const c = canvas.getContext('2d'); c.imageSmoothingQuality = 'high'; c.scale(scale, scale);
  drawSide(c, W, H, layout, data, side);
}
function drawSide(c, W, H, layout, data, side) {
  if (side === 'mini') { mini(c, W, H, data); return; }
  if (side === 'hinweis') { notice(c, W, H, data); return; }
  // Der Foto-Hinweis bekommt einen eigenen Streifen, das Layout rückt darüber zusammen
  const u = W / 100, strip = data.hint ? (side === 'rueck' ? 15 : 12.5) * u : 0, room = H - strip;
  clipped(c, () => { c.beginPath(); c.rect(0, 0, W, room); }, () => { if (side === 'rueck') back(c, W, room, data); else (LAYOUTS[layout] || LAYOUTS.kamera).draw(c, W, room, data); });
  if (strip) { c.fillStyle = INK; c.fillRect(0, room, W, strip); camera(c, 8 * u, room + strip / 2 + 0.6 * u, 7 * u, '#fff'); text(c, data.hint, 14.5 * u, room + 1.6 * u, 80 * u, strip - 3.2 * u, { max: (side === 'rueck' ? 3.6 : 2.9) * u, weight: 500, face: BODY, color: '#fff', valign: 'middle', lh: 1.25 }); }
}

/* ---------- Für den Editor ---------- */
const blank = (img) => ({ img, x: 0.5, y: 0.5, z: 1 });
/** Vorlage in einen bearbeitbaren Entwurf zerlegen: Texte, Fotos und Codes werden Elemente, der Schmuck bleibt als Hintergrund */
export function explode(layout, data, side = 'vorn') {
  const [W, H] = SIZES[side === 'mini' ? 'mini' : 'karte'], c = document.createElement('canvas').getContext('2d'), n = data.photos.length;
  c.canvas.width = W; c.canvas.height = H; rec = { items: [], W, wifiQr: data.wifiQr, clip: null };
  try { drawSide(c, W, H, layout, data, side); return { items: rec.items, deko: { l: layout, side, n, title: data.title, hint: Boolean(data.hint), word: Boolean(data.word), link: Boolean(data.link), wifi: Boolean(data.wifi && data.wifiQr) } }; } finally { rec = null; }
}
/** Nur den Schmuck einer Vorlage zeichnen, in der aktuellen Farbe und mit dem aktuellen Motiv */
export function decorate(c, k, data, W, H) {
  const d = { ...data, title: k.title, photos: Array.from({ length: k.n }, () => blank(null)), hint: k.hint && 'x', word: k.word ? data.word || 'x' : '', link: k.link ? data.link || 'x\nx' : '', wifi: k.wifi ? 'x' : '', wifiQr: k.wifi ? data.qr : null };
  rec = { items: [], W, clip: null }; try { drawSide(c, W, H, k.l, d, k.side); } finally { rec = null; }
}

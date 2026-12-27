// Globus, der von einem Ort zum nächsten fliegt: heraus in die Welt, hinüber und wieder hinein.
// Der Browser zeichnet auf eine Leinwand, der Server für den Film auf SVG. Beide nutzen dieselbe Kamera.
import { feature, geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath, mesh } from './geo.js';

export const prepare = (w) => ({ countries: feature(w, w.objects.countries).features, land: feature(w, w.objects.land), borders: mesh(w, w.objects.countries, (a, b) => a !== b), grid: geoGraticule10() });
const step = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
export const km = (a, b) => geoDistance([a.lon, a.lat], [b.lon, b.lat]) * 6371;

/** Kamera zum Zeitpunkt t (0 bis 1). Ohne Startort beginnt der Flug mit dem Blick auf die ganze Erde. */
export function camera(from, to, t, h) {
  const near = h * 5, world = h * 0.41, b = [to.lon, to.lat];
  if (!from) { const z = step(0.25, 1, t); return { center: [b[0] - 70 * (1 - step(0, 0.75, t)), b[1] * (0.35 + 0.65 * step(0, 0.7, t))], scale: Math.exp(Math.log(world) + (Math.log(near) - Math.log(world)) * z), at: 0 }; }
  const a = [from.lon, from.lat], d = geoDistance(a, b), far = Math.min(near, Math.max(world, d * 6371 > 800 ? world : h * 0.4 / Math.sin(Math.max(d, 0.02))));
  const out = step(0, 0.36, t) * (1 - step(0.64, 1, t)), go = step(0.2, 0.8, t);
  return { center: geoInterpolate(a, b)(go), scale: Math.exp(Math.log(near) + (Math.log(far) - Math.log(near)) * out), at: go };
}
const SEA = '#17507f', DEEP = '#0c2c4c', LAND = '#f1e9cf', EDGE = '#b3a67d', SPACE = '#071322';
// Natural Earth kürzt einige Namen anders ab als der Browser
const SHORT = { US: 'United States of America', BA: 'Bosnia and Herz.', DO: 'Dominican Rep.', CD: 'Dem. Rep. Congo', CF: 'Central African Rep.', CZ: 'Czechia', MK: 'Macedonia', CI: "Côte d'Ivoire", GQ: 'Eq. Guinea', SZ: 'eSwatini', TR: 'Turkey', KY: 'Cayman Is.', FO: 'Faeroe Is.', MM: 'Myanmar', HK: 'Hong Kong', VA: 'Vatican' };
const english = new Intl.DisplayNames('en', { type: 'region' });
const contains = (cs, cc) => { const n = cc && (SHORT[cc] || english.of(cc)); return cs.find((c) => c.properties.name === n); };

/** Zeichenschritte für ein Bild: [Pfad, Füllung, Linie, Stärke] */
function scene(world, from, to, t, w, h, color, path) {
  const cam = camera(from, to, t, h), p = geoOrthographic().scale(cam.scale).translate([w / 2, h / 2]).rotate([-cam.center[0], -cam.center[1]]).clipExtent([[-40, -40], [w + 40, h + 40]]).precision(0.6);
  const g = path(p), line = from && { type: 'LineString', coordinates: Array.from({ length: 41 }, (_, i) => geoInterpolate([from.lon, from.lat], [to.lon, to.lat])(cam.at * i / 40)) };
  const u = h / 1080, dots = [from, to].filter(Boolean).map((o) => { const v = geoDistance([o.lon, o.lat], cam.center) < 1.45 && p([o.lon, o.lat]); return v && [v[0], v[1], o]; }).filter(Boolean);
  return { g, u, dots, cam, w, h, steps: [[{ type: 'Sphere' }, SEA], [world.grid, null, '#ffffff1f', 1.2 * u], [world.land, LAND], ...[...new Set([from, to].filter(Boolean).map((o) => contains(world.countries, o.cc)).filter(Boolean))].map((c) => [c, color]), [world.borders, null, EDGE, 1.4 * u], ...(line ? [[line, null, '#e0262d', 7 * u]] : [])] };
}
const label = (o, t, first) => (o ? (first ? 1 - step(0.05, 0.3, t) : step(0.72, 0.92, t)) : 0);

export function draw(ctx, world, from, to, t, color) {
  const { width: w, height: h } = ctx.canvas, s = scene(world, from, to, t, w, h, color, (p) => geoPath(p, ctx));
  const bg = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h); bg.addColorStop(0, DEEP); bg.addColorStop(1, SPACE);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [o, fill, stroke, lw] of s.steps) { ctx.beginPath(); s.g(o); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
  for (const [x, y, o] of s.dots) {
    const a = label(o, t, o === from), r = 13 * s.u;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#e0262d'; ctx.fill(); ctx.lineWidth = 5 * s.u; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (a > 0.02) {
      ctx.globalAlpha = a; const f = Math.max(17, 58 * s.u); ctx.font = `800 ${f}px -apple-system, system-ui, "Segoe UI", Roboto, sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = f * 0.2; ctx.strokeStyle = '#0c2c4c'; ctx.strokeText(o.name, x, y - r * 2.4, w * 0.94); ctx.fillStyle = '#fff'; ctx.fillText(o.name, x, y - r * 2.4, w * 0.94); ctx.globalAlpha = 1;
    }
  }
}
export function svg(world, from, to, t, color, w, h, font, esc) {
  const s = scene(world, from, to, t, w, h, color, (p) => geoPath(p).digits(1)), shapes = s.steps.map(([o, fill, stroke, lw]) => `<path d="${s.g(o) || ''}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke.length === 9 ? stroke.slice(0, 7) : stroke}"${stroke.length === 9 ? ' stroke-opacity=".12"' : ''} stroke-width="${lw}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`).join('');
  const dots = s.dots.map(([x, y, o]) => { const a = label(o, t, o === from), r = 13 * s.u; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#e0262d" stroke="#fff" stroke-width="${5 * s.u}"/>${a > 0.02 ? `<text x="${x.toFixed(1)}" y="${(y - r * 2.4).toFixed(1)}" text-anchor="middle" font-family="${font}" font-weight="800" font-size="${58 * s.u}" fill="#fff" stroke="#0c2c4c" stroke-width="${12 * s.u}" paint-order="stroke" stroke-linejoin="round" opacity="${a.toFixed(2)}">${esc(o.name)}</text>` : ''}`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><radialGradient id="b" r=".8"><stop offset=".2" stop-color="${DEEP}"/><stop offset="1" stop-color="${SPACE}"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#b)"/>${shapes}${dots}</svg>`;
}
let ready;
/** Weltkarte einmal laden */
export const world = () => (ready ??= fetch(new URL('./welt.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error('Karte fehlt'); return r.json(); }).then(prepare).catch((e) => { ready = null; throw e; }));
/** Spielt den Flug ab. Liefert ein Versprechen, das am Ende eingelöst wird. */
export async function fly(canvas, from, to, { secs = 4, color = '#ffcb1f', alive = () => true } = {}) {
  const w = await world(), ctx = canvas.getContext('2d');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(ctx, w, from, to, 1, color); return; }
  await new Promise((done) => { let t0; const f = (now) => { t0 ??= now; const t = Math.min(1, (now - t0) / secs / 1000); if (!alive()) return done(); draw(ctx, w, from, to, t, color); if (t < 1) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
}

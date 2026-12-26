// Reisen: Aufnahmeort, Ortsnamen, Kartenkacheln und Tagebuch
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { DATA, PUBLIC_URL } from './config.js';
import { ABOUT, MAPS } from './info.js';
import { all, get, run } from './db.js';
import { probe } from './media.js';

/* ---------- Aufnahmeort und Ortstag aus der Datei ---------- */
/** Liest Koordinaten und den Kalendertag vor Ort aus einem EXIF-Block */
export function exifGeo(b) {
  if (!b) return null;
  if (b.toString('latin1', 0, 6) === 'Exif\0\0') b = b.subarray(6);
  const le = b.toString('latin1', 0, 2) === 'II';
  if (!le && b.toString('latin1', 0, 2) !== 'MM') return null;
  const u16 = (o) => (le ? b.readUInt16LE(o) : b.readUInt16BE(o)), u32 = (o) => (le ? b.readUInt32LE(o) : b.readUInt32BE(o));
  const ifd = (o) => { const out = {}; const n = u16(o); for (let i = 0; i < n && i < 500; i++) { const e = o + 2 + i * 12; out[u16(e)] = { type: u16(e + 2), n: u32(e + 4), at: e + 8, v: u32(e + 8) }; } return out; };
  const text = (x) => { const o = x.n > 4 ? x.v : x.at; return b.toString('latin1', o, o + Math.min(x.n, 64)).replace(/\0.*$/s, '').trim(); };
  const out = {};
  try {
    const main = ifd(u32(4));
    try { const x = ifd(main[0x8769].v), d = /^(\d{4}):(\d\d):(\d\d) /.exec(text(x[0x9003] || x[0x9004])); if (d && +d[2] && +d[3]) out.day = `${d[1]}-${d[2]}-${d[3]}`; } catch { /* kein Datum */ }
    if (main[0x8825]) {
      const g = ifd(main[0x8825].v), grad = (x) => [0, 1, 2].reduce((s, i) => { const o = x.v + i * 8, d = u32(o + 4); return s + (d ? u32(o) / d : 0) / 60 ** i; }, 0);
      if (g[2]?.n === 3 && g[4]?.n === 3) {
        const lat = grad(g[2]) * (/^S/i.test(text(g[1])) ? -1 : 1), lon = grad(g[4]) * (/^W/i.test(text(g[3])) ? -1 : 1);
        if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon)) Object.assign(out, { lat, lon });
      }
    }
  } catch { /* beschädigter Block */ }
  return out.day || out.lat !== undefined ? out : null;
}
export async function locate(file, type, ext) {
  try {
    if (type === 'video') {
      const i = await probe(file, ext), tags = Object.assign({}, ...i.streams.map((s) => s.tags), i.format.tags);
      const p = /^([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)/.exec(tags['com.apple.quicktime.location.ISO6709'] || tags.location || ''), d = /^(\d{4}-\d\d-\d\d)T/.exec(tags['com.apple.quicktime.creationdate'] || '');
      return { ...(p && (+p[1] || +p[2]) ? { lat: +p[1], lon: +p[2] } : {}), ...(d ? { day: d[1] } : {}) };
    }
    if (ext !== 'heic') return exifGeo((await sharp(file, { failOn: 'none', limitInputPixels: false }).metadata()).exif) || {};
    const b = await fsp.readFile(file); let best = {};
    for (const head of ['MM\0*', 'II*\0']) for (let i = -1, n = 0; n < 200 && (i = b.indexOf(head, i + 1, 'latin1')) >= 0; n++) { const x = exifGeo(b.subarray(i, i + 65536)); if (x) best = { ...x, ...best }; if (best.lat !== undefined && best.day) return best; }
    return best;
  } catch { return {}; }
}
const TZ = process.env.TZ || 'Europe/Berlin', berlin = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ });
export const dayOf = (ts) => berlin.format(ts);

/* ---------- Ortsnamen ohne Internet ---------- */
let towns;
function load() {
  if (towns) return towns;
  const rows = gunzipSync(fs.readFileSync(new URL('./welt/orte.txt.gz', import.meta.url))).toString().split('\n').map((l) => { const [name, cc, lat, lon, pop] = l.split('\t'); return { name, cc, lat: +lat, lon: +lon, pop: +pop }; });
  const cells = new Map();
  for (const t of rows) { const k = `${Math.floor(t.lat)},${Math.floor(t.lon)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
  setTimeout(() => { towns = null; }, 30 * 60e3).unref(); // Speicher wieder freigeben
  return (towns = { rows, cells });
}
const rad = Math.PI / 180;
export function km(a, b) {
  const x = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(x)));
}
/** Nächster Ort. Große Städte reichen weiter, damit nicht jeder Stadtteil einzeln auftaucht. */
export function nearest(p) {
  const { cells } = load(); let best = null, top = Infinity;
  for (let r = 1; r <= 4 && !best; r += 3) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) for (const t of cells.get(`${Math.floor(p.lat) + y},${((Math.floor(p.lon) + x + 540) % 360) - 180}`) || []) {
    const d = Math.max(0, km(p, t) - Math.sqrt(t.pop) * 0.012) - Math.log10(t.pop + 1) * 0.05;
    if (d < top) { top = d; best = t; }
  }
  return best && top < 150 ? best : null;
}
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
export function findTown(q) {
  const w = plain(q.trim()); if (w.length < 2) return [];
  const { rows } = load(), a = [], b = [];
  for (const t of rows) { const n = plain(t.name); if (n === w) a.unshift(t); else if (n.startsWith(w)) b.push(t); if (b.length > 40 && a.length > 5) break; }
  return [...a.sort((x, y) => y.pop - x.pop), ...b].slice(0, 8);
}

/* ---------- Kartenkacheln: der Server holt sie einmal beim Kartendienst und hebt sie auf ---------- */
const TILES = path.join(DATA, 'karte'), MONTH = 30 * 86400e3, jobs = new Map(); let running = 0; const line = [];
const slot = () => new Promise((ok) => { if (running < 2) { running++; ok(); } else line.push(ok); }), free = () => { const n = line.shift(); if (n) n(); else running--; };
export function tile(z, x, y) {
  const f = path.join(TILES, String(z), String(x), `${y}.png`), age = fs.existsSync(f) ? Date.now() - fs.statSync(f).mtimeMs : Infinity;
  if (age < MONTH) return Promise.resolve(f);
  if (jobs.has(f)) return jobs.get(f);
  const p = (async () => {
    await slot();
    try {
      const r = await fetch(MAPS.replace('{z}', z).replace('{x}', x).replace('{y}', y), { headers: { 'User-Agent': `Knipsrunde/${ABOUT.version} (selbst gehostete Foto-App mit Zwischenspeicher${ABOUT.source ? `; +${ABOUT.source}` : ''})`, ...(PUBLIC_URL ? { Referer: `${PUBLIC_URL}/` } : {}) }, signal: AbortSignal.timeout(12000) });
      if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) throw new Error(`Kachel ${r.status}`);
      await fsp.mkdir(path.dirname(f), { recursive: true }); await fsp.writeFile(`${f}.neu`, Buffer.from(await r.arrayBuffer())); await fsp.rename(`${f}.neu`, f);
      return f;
    } catch (e) { if (age < Infinity) return f; throw e; } finally { free(); jobs.delete(f); }
  })();
  jobs.set(f, p); return p;
}

/* ---------- Tagebuch ---------- */
export const notes = (evId) => all('SELECT n.day, n.text, n.guest_id g, g.name FROM notes n JOIN guests g ON g.id = n.guest_id WHERE n.event_id = ? ORDER BY n.day, n.created', evId);
export const dayPlaces = (evId) => all('SELECT day, name, cc, lat, lon FROM dayplaces WHERE event_id = ?', evId);
/** Ort eines Bildes: aus der Datei, sonst der für den Tag eingetragene */
export function place(m, days) {
  if (m.lat !== null && m.lat !== undefined) return { lat: m.lat, lon: m.lon, name: m.town, cc: m.cc };
  const d = days.get(m.day); return d ? { lat: d.lat, lon: d.lon, name: d.name, cc: d.cc } : null;
}
export const setGeo = (id, g, taken) => {
  const t = g.lat !== undefined ? nearest(g) : null;
  run('UPDATE media SET lat = ?, lon = ?, town = ?, cc = ?, day = ? WHERE id = ?', g.lat ?? null, g.lon ?? null, t?.name ?? null, t?.cc ?? null, g.day || dayOf(taken), id);
};
export async function backfillGeo(fileOf) {
  for (const { id } of all("SELECT id FROM media WHERE day IS NULL AND status = 'ready'")) { const m = get('SELECT * FROM media WHERE id = ?', id); if (m) setGeo(id, await locate(fileOf(m, 'orig'), m.type, m.ext), m.taken); }
}

// Wann wurde aufgenommen? Zuerst zählt, was die Kamera in die Datei geschrieben hat, erst danach das Dateidatum.
import fsp from 'node:fs/promises';
import sharp from 'sharp';
import { probe } from './media.js';

const TZ = process.env.TZ || 'Europe/Berlin';
/** Ortszeit ohne Zeitzone in einen Zeitpunkt umrechnen, Sommerzeit eingeschlossen */
function local(y, mo, d, h, mi, s) {
  const want = Date.UTC(y, mo - 1, d, h, mi, s);
  const f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const shown = (t) => { const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, Number(x.value)])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); };
  let t = want - (shown(want) - want);
  t -= shown(t) - want;
  return t;
}
function parse(date, offset, sub) {
  const m = /^(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d):(\d\d):(\d\d)/.exec(date || '');
  if (!m) return null;
  const n = m.slice(1).map(Number), z = /^([+-])(\d\d):?(\d\d)/.exec(offset || '');
  if (!n[1] || !n[2]) return null;
  const t = z ? Date.UTC(n[0], n[1] - 1, ...n.slice(2)) - (z[1] === '-' ? -1 : 1) * (Number(z[2]) * 60 + Number(z[3])) * 60e3 : local(...n);
  // Bruchteile halten Serienbilder derselben Sekunde in der richtigen Reihenfolge
  return t + (/^\d+/.test(sub || '') ? Math.floor(Number(`0.${/^\d+/.exec(sub)[0]}`) * 1000) : 0);
}
/** Liest die Aufnahmezeit aus einem EXIF-Block (TIFF-Aufbau) */
export function exifDate(b) {
  if (!b) return null;
  if (b.toString('latin1', 0, 6) === 'Exif\0\0') b = b.subarray(6);
  const le = b.toString('latin1', 0, 2) === 'II';
  if (!le && b.toString('latin1', 0, 2) !== 'MM') return null;
  const u16 = (o) => (le ? b.readUInt16LE(o) : b.readUInt16BE(o)), u32 = (o) => (le ? b.readUInt32LE(o) : b.readUInt32BE(o));
  const ifd = (o) => { const out = {}; const n = u16(o); for (let i = 0; i < n && i < 500; i++) { const e = o + 2 + i * 12, type = u16(e + 2), count = u32(e + 4); out[u16(e)] = type === 2 ? b.toString('latin1', count > 4 ? u32(e + 8) : e + 8, (count > 4 ? u32(e + 8) : e + 8) + Math.min(count, 64)).replace(/\0.*$/s, '').trim() : u32(e + 8); } return out; };
  try {
    const x = ifd(ifd(u32(4))[0x8769]);
    return parse(x[0x9003], x[0x9011] || x[0x9010], x[0x9291]) ?? parse(x[0x9004], x[0x9012] || x[0x9010], x[0x9292]);
  } catch { return null; }
}
async function photo(file, ext) {
  if (ext !== 'heic') { const d = exifDate((await sharp(file, { failOn: 'none', limitInputPixels: false }).metadata()).exif); if (d) return d; }
  // HEIC: Der EXIF-Block steht lesbar in der Datei
  if (ext === 'heic') {
    const b = await fsp.readFile(file);
    for (const head of ['MM\0*', 'II*\0']) for (let i = -1, n = 0; n < 200 && (i = b.indexOf(head, i + 1, 'latin1')) >= 0; n++) { const d = exifDate(b.subarray(i, i + 65536)); if (d) return d; }
  }
  return null;
}
async function video(file, ext, fileDate) {
  const i = await probe(file, ext), tags = Object.assign({}, ...i.streams.map((s) => s.tags), i.format.tags);
  const apple = tags['com.apple.quicktime.creationdate'];
  if (apple) { const d = parse(apple, /([+-]\d\d:?\d\d|Z)$/.exec(apple)?.[1].replace('Z', '+00:00')); if (d) return d; }
  // Diese Angabe ist UTC. Beim Umwandeln schreiben manche Geräte hier die Umwandlungszeit hinein, dann ist das Dateidatum früher.
  const d = Date.parse(tags.creation_time || '');
  return d > Date.UTC(2000) ? (fileDate > Date.UTC(2000) ? Math.min(d, fileDate) : d) : null;
}
/** fileDate: vom Gerät gemeldetes Dateidatum, latest: Zeitpunkt des Hochladens */
export async function takenAt(file, type, ext, fileDate, latest) {
  const ok = (t) => Number.isFinite(t) && t > Date.UTC(1990) && t < latest + 5 * 60e3; // eine Kamerauhr in der Zukunft zählt nicht
  const d = await (type === 'photo' ? photo(file, ext) : video(file, ext, fileDate)).catch(() => null);
  return ok(d) ? Math.min(d, latest) : ok(fileDate) ? fileDate : latest;
}

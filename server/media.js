import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { internDir, originalOf } from './archive.js';
import { all, get, run } from './db.js';
import { assign, twin } from './aehnlich.js';
import { blurriness, signature } from './bildwerte.js';
import { note, timed } from './protokoll.js';
import { BLURRY, check, levelOf, setFlag } from './filter.js';

sharp.cache(false);
sharp.concurrency(1);

export function fileOf(m, kind) {
  if (kind === 'orig') return originalOf(m);
  const d = internDir(m.event_id);
  if (kind === 'thumb') return path.join(d, 'klein', `${m.id}.jpg`);
  if (kind === 'poster') return path.join(d, 'ansicht', `${m.id}.jpg`);
  return path.join(d, 'ansicht', `${m.id}.${m.type === 'video' ? 'mp4' : 'jpg'}`);
}
export async function removeFiles(m) {
  for (const k of ['orig', 'thumb', 'poster', 'web']) await fsp.rm(fileOf(m, k), { force: true });
}

/** Dateityp am Inhalt erkennen, nicht an der Endung. */
export async function sniff(file) {
  const f = await fsp.open(file);
  const b = Buffer.alloc(32);
  try { await f.read(b, 0, 32, 0); } finally { await f.close(); }
  const s = b.toString('latin1');
  if (b[0] === 0xff && b[1] === 0xd8) return { type: 'photo', ext: 'jpg' };
  if (s.startsWith('\x89PNG')) return { type: 'photo', ext: 'png' };
  if (s.startsWith('GIF8')) return { type: 'photo', ext: 'gif' };
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return { type: 'photo', ext: 'webp' };
  if (s.slice(4, 8) === 'ftyp') {
    const brand = s.slice(8, 12);
    if (/^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/.test(brand)) return { type: 'photo', ext: 'heic' };
    if (/^avi[fs]$/.test(brand)) return { type: 'photo', ext: 'avif' };
    return { type: 'video', ext: brand === 'qt  ' ? 'mov' : 'mp4' };
  }
  if (/^(moov|mdat|wide|free)$/.test(s.slice(4, 8))) return { type: 'video', ext: 'mov' };
  if (b.readUInt32BE(0) === 0x1a45dfa3) return { type: 'video', ext: 'webm' };
  return null;
}

export function exec(cmd, args, { onLine, timeout = 3 * 3600e3 } = {}) {
  return new Promise((ok, fail) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], timeout, killSignal: 'SIGKILL' });
    let out = '', err = '';
    p.stdout.on('data', (d) => { if (onLine) String(d).split('\n').forEach(onLine); else out += d; });
    p.stderr.on('data', (d) => { err = (err + d).slice(-3000); });
    p.on('error', fail);
    p.on('close', (c) => (c === 0 ? ok(out) : fail(new Error(`${cmd} (${c}): ${err.trim().slice(-600)}`))));
  });
}
export const ffmpeg = (args, o) => exec('nice', ['-n', '10', 'ffmpeg', '-hide_banner', '-loglevel', 'error', '-nostdin', '-y', ...args], o);

// Format fest vorgeben: So kann eine präparierte Datei ffmpeg keine fremden Quellen öffnen lassen.
const input = (file, ext) => ['-protocol_whitelist', 'file', '-f', ext === 'webm' ? 'matroska' : 'mov', '-i', file];

/** Öffnet ein Foto in richtiger Drehung und übergibt es an `use`. */
async function withPhoto(src, ext, tmpBase, use) {
  let tmp = null, pipe;
  if (ext === 'heic') {
    tmp = `${tmpBase}.tmp.jpg`;
    const args = ['-q', '95', src, tmp];
    // je nach Version heißt das Werkzeug heif-dec oder heif-convert
    await exec('heif-dec', args, { timeout: 120e3 }).catch((e) => { if (e.code !== 'ENOENT') throw e; return exec('heif-convert', args, { timeout: 120e3 }); });
    pipe = sharp(tmp, { failOn: 'none' }); // ist bereits gedreht
  } else pipe = sharp(src, { failOn: 'none', limitInputPixels: 250e6 }).rotate();
  try { return await use(pipe.flatten({ background: '#fff' })); } finally { if (tmp) await fsp.rm(tmp, { force: true }); }
}
/** Bild zum Drucken: JPEG in voller Größe, richtig gedreht, sRGB, mit Aufnahmedatum, ohne Standort und Gerätedaten */
export const printPhoto = (src, ext, tmp, at) => withPhoto(src, ext, tmp, (p) => p.resize(6000, 6000, { fit: 'inside', withoutEnlargement: true }).withIccProfile('srgb').withExif({ IFD2: { DateTimeOriginal: at.replace('_', ' ').replaceAll('-', ':') } }).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer());
/** Bild für die Einladung: verkleinert und als JPEG */
export const framePhoto = async (buf, w, h, out) => { const s = sharp(buf, { limitInputPixels: 1e7 }), m = await s.metadata(); if (m.format !== 'png') throw new Error('kein PNG'); await s.resize(w, h, { fit: 'fill' }).png({ compressionLevel: 8 }).toFile(`${out}.neu`); await fsp.rename(`${out}.neu`, out); };
export const invitePhoto = (src, ext, out) => withPhoto(src, ext, out, (p) => p.resize(2000, 2000, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88 }).toFile(out));

function processPhoto(m) {
  return withPhoto(fileOf(m, 'orig'), m.ext, path.join(internDir(m.event_id), m.id), async (pipe) => {
    const { data, info } = await pipe.resize(2560, 2560, { fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
    const raw = { raw: { width: info.width, height: info.height, channels: info.channels } };
    await sharp(data, raw).jpeg({ quality: 84 }).toFile(fileOf(m, 'web'));
    await sharp(data, raw).resize(480, 480, { fit: 'outside', withoutEnlargement: true }).jpeg({ quality: 78 }).toFile(fileOf(m, 'thumb'));
    const img = sharp(data, raw);
    return { w: info.width, h: info.height, dur: 0, pix: createHash('sha256').update(`${info.width}x${info.height}`).update(data).digest('hex'), sig: await signature(img), blur: await blurriness(img) };
  });
}

export async function probe(file, ext) {
  const args = ['-v', 'error', '-protocol_whitelist', 'file', '-f', ext === 'webm' ? 'matroska' : 'mov', '-show_streams', '-show_format', '-of', 'json', file];
  return JSON.parse(await exec('ffprobe', args, { timeout: 60e3 }));
}

async function processVideo(m) {
  const src = fileOf(m, 'orig'), out = fileOf(m, 'web');
  const tmp = `${out}.tmp`;
  const info = await probe(src, m.ext);
  const v = info.streams.find((s) => s.codec_type === 'video');
  if (!v) throw new Error('Kein Videobild enthalten');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  const long = Math.max(v.width, v.height), short = Math.min(v.width, v.height);
  const rate = Number(info.format.bit_rate) || 99e6;
  const plain = v.codec_name === 'h264' && v.pix_fmt === 'yuv420p' && long <= 1920 && short <= 1088 && rate < 14e6 && (!a || a.codec_name === 'aac');
  const maps = ['-map', '0:v:0', '-map', '0:a:0?', '-sn', '-dn', '-map_metadata', '-1', '-map_chapters', '-1', '-movflags', '+faststart', '-f', 'mp4'];
  if (plain) await ffmpeg([...input(src, m.ext), ...maps, '-c', 'copy', tmp]);
  else {
    // lange Kante höchstens 1920; ffmpeg dreht Hochkantvideos vorher automatisch
    const scale = "scale=w='if(gte(iw,ih),min(1920,iw),-2)':h='if(gte(iw,ih),-2,min(1920,ih))'";
    const even = 'scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1,format=yuv420p';
    const hdr = /arib-std-b67|smpte2084/.test(v.color_transfer || '');
    const tone = 'zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv';
    const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-maxrate', '10M', '-bufsize', '20M', '-fpsmax', '30', '-c:a', 'aac', '-b:a', '160k', '-ac', '2'];
    const go = (vf) => ffmpeg([...input(src, m.ext), ...maps, '-vf', vf, ...enc, tmp]);
    try { await go(hdr ? `${scale},${tone},${even}` : `${scale},${even}`); } catch (e) {
      if (!hdr) throw e;
      await go(`${scale},${even}`);
    }
  }
  await fsp.rename(tmp, out);
  const res = await probe(out, 'mp4');
  const dur = Number(res.format.duration) || 0;
  await ffmpeg(['-ss', String(Math.min(1, dur / 3)), '-i', out, '-frames:v', '1', '-q:v', '3', '-f', 'image2', '-update', '1', fileOf(m, 'poster')]);
  const p = await sharp(fileOf(m, 'poster')).metadata();
  await sharp(fileOf(m, 'poster')).resize(480, 480, { fit: 'outside', withoutEnlargement: true }).jpeg({ quality: 78 }).toFile(fileOf(m, 'thumb'));
  return { w: p.width, h: p.height, dur };
}

// Fotos und Videos haben getrennte Warteschlangen, damit ein langes Video keine Fotos aufhält.
const queues = { photo: [], video: [] };
const busy = { photo: false, video: false };
let onDone = () => {}, onIdle = () => {}, onTwin = async () => {};
const partnerOf = new Map();
export const setOnTwin = (fn) => { onTwin = fn; };
export const setOnIdle = (fn) => { onIdle = fn; };
export const setOnDone = (fn) => { onDone = fn; };

/** Solange verarbeitet wird, dürfen Dateien nicht umbenannt werden. */
export const waitingFor = () => ({ fotos: queues.photo.length + (busy.photo ? 1 : 0), videos: queues.video.length + (busy.video ? 1 : 0) });
export const working = () => busy.photo || busy.video;
export function enqueue(m) { queues[m.type].push(m.id); pump(m.type); }
async function pump(type) {
  if (busy[type]) return;
  busy[type] = true;
  while (queues[type].length) {
    const id = queues[type].shift();
    const m = get('SELECT * FROM media WHERE id = ?', id);
    if (!m) continue;
    try {
      const t0 = performance.now(), r = await timed(type === 'photo' ? 'Foto vorbereiten' : 'Video umwandeln', () => (type === 'photo' ? processPhoto(m) : processVideo(m))), t1 = performance.now();
      // Erst prüfen, dann zeigen: Ein auffälliges Bild war so nie für andere sichtbar
      if (r.pix) {
        const same = twin(m.event_id, 'pix', r.pix, id);
        if (same) { await onTwin(m, same); continue; }
        run('UPDATE media SET pix = ?, sig = ?, blur = ? WHERE id = ?', r.pix, r.sig, r.blur, id);
      }
      let flag = await timed('Bilderfilter', () => check(m, levelOf(m.event_id), r.dur));
      note('bild', { typ: type, format: m.ext, mb: Math.round(m.size / 1e5) / 10, w: r.w, h: r.h, sek: Math.round(r.dur) || undefined, ms: Math.round(t1 - t0), filterMs: Math.round(performance.now() - t1), wartet: queues[type].length || undefined });
      const ev = get('SELECT blurry, box FROM events WHERE id = ?', m.event_id), booth = ev?.box && JSON.parse(ev.box).guest === m.guest_id;
      if (flag < 2 && ev?.blurry && !booth && r.blur >= BLURRY) flag = 5;
      if (flag) setFlag(id, flag);
      // In der Fotobox ist der Hintergrund immer gleich, dort zählt nur wirklich dasselbe Bild
      const partner = r.sig && assign(get('SELECT * FROM media WHERE id = ?', id), !booth);
      if (partner) partnerOf.set(id, partner);
      run("UPDATE media SET w = ?, h = ?, dur = ?, status = 'ready' WHERE id = ?", r.w, r.h, r.dur, id);
    } catch (e) {
      console.error(`Verarbeitung ${type} ${id}:`, e.message);
      run("UPDATE media SET status = 'failed' WHERE id = ?", id);
    }
    if (partnerOf.has(id)) { onDone(partnerOf.get(id)); partnerOf.delete(id); }
    if (get('SELECT 1 x FROM media WHERE id = ?', id)) onDone(id);
    else await removeFiles(m); // während der Verarbeitung gelöscht
  }
  busy[type] = false;
  onIdle();
}
export function resume() { for (const m of all("SELECT * FROM media WHERE status = 'processing' ORDER BY created")) enqueue(m); }

/** Trägt die Kennwerte für Bilder nach, die vor Version 2.0 hochgeladen wurden. Zurückgehalten oder gelöscht wird dabei nichts. */
export async function backfill(changed) {
  for (const { id } of all("SELECT id FROM media WHERE status = 'ready' AND hash IS NULL ORDER BY taken")) {
    const m = get('SELECT * FROM media WHERE id = ?', id); if (!m) continue;
    try {
      const hash = await hashFile(fileOf(m, 'orig'));
      if (m.type === 'photo') { const img = sharp(fileOf(m, 'web')); run('UPDATE media SET sig = ?, blur = ? WHERE id = ?', await signature(img), await blurriness(img), id); }
      run('UPDATE media SET hash = ? WHERE id = ?', hash, id);
      const partner = m.type === 'photo' && assign(get('SELECT * FROM media WHERE id = ?', id));
      if (partner) changed(partner);
      if (get('SELECT grp FROM media WHERE id = ?', id)?.grp) changed(id);
    } catch (e) { console.error(`Nachrechnen ${id}:`, e.message); run("UPDATE media SET hash = '' WHERE id = ?", id); }
  }
}
export function hashFile(file) {
  return new Promise((ok, fail) => { const x = createHash('sha256'); createReadStream(file).on('data', (d) => x.update(d)).on('error', fail).on('end', () => ok(x.digest('hex'))); });
}

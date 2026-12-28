// Slideshow als Videostrom (HLS): AirPlay-Fernseher und Apple TV holen ihn selbst ab, das Handy muss nichts spiegeln.
// Jedes Bild wird nur einmal zu einer kurzen Szene gerechnet. Danach kostet das Abspielen fast keine Leistung.
import { spawn } from 'node:child_process';
import fsp from 'node:fs/promises';
import path from 'node:path';
import QRCode from 'qrcode';
import sharp from 'sharp';
import { TMP } from './config.js';
import { backdrop, caption, esc, FONT } from './film.js';
import { ffmpeg, fileOf, probe } from './media.js';
import { note, timed } from './protokoll.js';

const W = 1920, H = 1080, FPS = 25, STEP = 2, AHEAD = 14, LEAD = 8, WINDOW = 14, REST = 60e3;
const enc = ['-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-crf', '21', '-maxrate', '8M', '-bufsize', '12M', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-g', String(FPS * STEP), '-keyint_min', String(FPS * STEP), '-sc_threshold', '0', '-bf', '0', '-video_track_timescale', '90000',
  '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-map_metadata', '-1', '-f', 'mp4'];
const even = (n) => Math.max(4, Math.round(n / STEP) * STEP), wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const senders = new Map();
/** So viele Veranstaltungen kann der Server zugleich selbst auf Fernseher senden */
export const MOST = 2, running = () => senders.size;
export const DIR = path.join(TMP, 'strom');
await fsp.rm(DIR, { recursive: true, force: true }).catch(() => {}); // Reste vom letzten Lauf

async function still(jpg, secs, out, blend = true) {
  await ffmpeg(['-loop', '1', '-framerate', String(FPS), '-t', String(secs), '-i', jpg, '-f', 'lavfi', '-t', String(secs), '-i', 'anullsrc=r=48000:cl=stereo', '-vf', `${blend ? `fade=t=in:d=0.4,fade=t=out:st=${secs - 0.4}:d=0.4,` : ''}format=yuv420p`, '-map', '0:v', '-map', '1:a', '-preset', 'superfast', '-tune', 'stillimage', ...enc, `${out}.neu`]);
  await fsp.rename(`${out}.neu`, out); return secs;
}
async function photo(m, o, out) {
  const src = fileOf(m, 'web'), fg = await sharp(src).resize(W, H, { fit: 'inside' }).toBuffer(), text = caption([o.names && m.name, o.captions && m.caption].filter(Boolean).join(': ')), layers = [{ input: fg, gravity: 'centre' }];
  if (text) layers.push({ input: text, gravity: 'south' });
  await sharp(await backdrop(src)).composite(layers).jpeg({ quality: 92 }).toFile(`${out}.jpg`);
  try { return await still(`${out}.jpg`, even(o.duration), out); } finally { await fsp.rm(`${out}.jpg`, { force: true }); }
}
async function video(m, o, out) {
  const src = fileOf(m, 'web'), len = Math.max(STEP, Math.floor(Math.min(m.dur, o.videoMax) / STEP) * STEP), bg = `${out}.png`;
  await sharp(await backdrop(fileOf(m, 'poster'))).png({ compressionLevel: 1 }).toFile(bg);
  const sound = o.sound && (await probe(src, 'mp4')).streams.some((s) => s.codec_type === 'audio');
  const inp = ['-loop', '1', '-framerate', String(FPS), '-t', String(len), '-i', bg, '-t', String(len), '-i', src, '-f', 'lavfi', '-t', String(len), '-i', 'anullsrc=r=48000:cl=stereo'];
  const g = `[1:v]scale=${W}:${H}:force_original_aspect_ratio=decrease,setsar=1,fps=${FPS},tpad=stop_mode=clone:stop_duration=${STEP}[v];[0:v][v]overlay=(W-w)/2:(H-h)/2,fade=t=in:d=0.4,fade=t=out:st=${len - 0.4}:d=0.4,format=yuv420p[z];${sound ? `[1:a]aresample=48000,apad,atrim=0:${len}[s]` : '[2:a]anull[s]'}`;
  try { await ffmpeg([...inp, '-filter_complex', g, '-map', '[z]', '-map', '[s]', '-t', String(len), '-preset', 'veryfast', ...enc, `${out}.neu`]); await fsp.rename(`${out}.neu`, out); return len; } finally { await fsp.rm(bg, { force: true }); }
}
/** Textkarte in der Farbe der Feier: Überschrift, Zeilen, auf Wunsch ein QR-Code */
async function card(c, color, out) {
  const wrap = (t, n) => { const l = ['']; for (const w of String(t).split(/\s+/)) { if ((l.at(-1) + w).length > n && l.at(-1)) l.push(''); l[l.length - 1] += `${w} `; } return l.map((x) => x.trim()).slice(0, 3); };
  const head = wrap(c.title, c.qr ? 20 : 30), rows = c.rows || [], y0 = (H - head.length * 120 - rows.length * 78) / 2 + 80;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${color}"/>${c.small ? `<text x="140" y="${y0 - 120}" font-family="${FONT}" font-size="46" font-weight="600" fill="#1b1f3bcc">${esc(c.small)}</text>` : ''}
    ${head.map((l, i) => `<text x="140" y="${y0 + i * 120}" font-family="${FONT}" font-size="104" font-weight="800" fill="#1b1f3b">${esc(l)}</text>`).join('')}
    ${rows.map((r, i) => `<text x="144" y="${y0 + head.length * 120 + i * 78}" font-family="${FONT}" font-size="50" font-weight="500" fill="#1b1f3b">${esc(r)}</text>`).join('')}</svg>`;
  const layers = c.qr ? [{ input: await sharp(await QRCode.toBuffer(c.qr, { width: 560, margin: 2 })).toBuffer(), left: W - 700, top: (H - 560) / 2 }] : [];
  await sharp(Buffer.from(svg)).composite(layers).jpeg({ quality: 94 }).toFile(`${out}.jpg`);
  try { return await still(`${out}.jpg`, c.secs || 6, out); } finally { await fsp.rm(`${out}.jpg`, { force: true }); }
}

class Sender {
  constructor(id, source) { this.id = id; this.source = source; this.dir = path.join(DIR, String(id)); this.parts = []; this.n = 0; this.end = 0; this.seq = 0; this.what = new Map(); this.shown = new Map(); this.ready = new Map(); this.busy = new Set(); this.since = Date.now(); this.last = Date.now(); this.count = 0; this.run().catch((e) => { console.error('Videostrom:', e.message); }).finally(() => this.stop()); }
  async stop() { if (this.over) return; this.over = true; if (senders.get(this.id) === this) senders.delete(this.id); note('strom', { szenen: this.count, minuten: Math.round((Date.now() - this.since) / 6e4) }); await wait(1500); if (!senders.has(this.id)) await fsp.rm(this.dir, { recursive: true, force: true }).catch(() => {}); }
  key(m, o) { return path.join(this.dir, `${m.id}-${m.type === 'photo' ? even(o.duration) : `${o.videoMax}${o.sound ? 't' : ''}`}-${o.names ? 1 : 0}${o.captions ? 1 : 0}-${m.caption.length}.mp4`); }
  /** Videos rechnet er im Hintergrund vor. Bis sie fertig sind, laufen Fotos weiter. */
  prepare(m, o) { const f = this.key(m, o); if (this.ready.has(f) || this.busy.size) return; this.busy.add(f); timed('AirPlay-Video', () => video(m, o, f)).then((s) => this.ready.set(f, s), (e) => { console.error(`Videostrom, ${m.id}:`, e.message); this.ready.set(f, 0); }).finally(() => this.busy.delete(f)); }
  choose(list, o) {
    const can = list.filter((m) => { if (m.type === 'photo') return this.ready.get(this.key(m, o)) !== 0; const s = this.ready.get(this.key(m, o)); if (s === undefined) this.prepare(m, o); return s > 0; }); if (!can.length) return null;
    const times = (m) => this.shown.get(m.id) || 0, fresh = can.filter((m) => m.created > this.since && !times(m)).at(0); if (fresh) return fresh;
    const low = Math.min(...can.map(times)), row = can.filter((m) => times(m) === low); return o.order === 'mix' ? row[Math.floor(Math.random() * row.length)] : o.order === 'new' ? row.at(-1) : row[0];
  }
  /** Bis hierher ist der Strom schon veröffentlicht. Was danach kommt, lässt sich noch austauschen. */
  edge() { return this.t0 ? Math.min(this.n, Math.max(3, Math.ceil(((Date.now() - this.t0) / 1000 + LEAD) / STEP))) : this.n; }
  trim() {
    const e = this.edge(); if (e >= this.n) return; this.parts = this.parts.filter((x) => x < e); this.n = e; this.end = e * STEP; this.log = this.log.filter((x) => x.from < e); this.cc = new Map(this.what.get(e - 1)?.cc);
  }
  /** Fernbedienung: wirkt, sobald die veröffentlichten Sekunden abgespielt sind */
  async order({ cmd, id }) {
    if (cmd !== 'prev') this.pos = null; if (cmd === 'pause') { if (this.held) return; const jpg = path.join(this.dir, 'halt.jpg'); await ffmpeg(['-i', path.join(this.dir, `${this.n - 1}.ts`), '-ss', '1', '-frames:v', '1', '-q:v', '2', jpg]); const f = path.join(this.dir, 'halt.mp4'); this.held = { f, secs: await still(jpg, 4, f, false) }; return; }
    this.held = null; if (cmd === 'prev') { this.pos = Math.max(0, (this.pos ?? this.log.length - (this.what.get(this.n - 1)?.m ? 1 : 0)) - 1); if (this.log[this.pos]) this.wish = { m: this.log[this.pos].m, again: true }; } else if (cmd === 'show') this.wish = { m: id }; else if (['ranking', 'challenges', 'score'].includes(cmd)) this.wish = { board: cmd, id };
  }
  log = []; // gezeigte Bilder mit dem Stück, ab dem sie laufen
  async scene() {
    if (this.held) return this.held;
    const s = this.source(), o = s.opt, w = this.wish; this.wish = null;
    if (w?.board) { const b = s.board(w.board, w.id); if (b) { const f = path.join(this.dir, 'karte.mp4'); return { f, secs: await card({ ...b, secs: 10 }, s.color, f) }; } }
    const want = w?.m && s.media.find((x) => x.id === w.m); if (want && (want.type === 'photo' || this.ready.get(this.key(want, o)) > 0)) return this.show(want, o, w.again);
    let c = s.now && this.count % 2 === 0 ? s.now : null;
    if (!c && !s.now && o.every && this.count % (o.every + 1) === o.every) c = s.cards[this.turn = ((this.turn ?? -1) + 1) % Math.max(1, s.cards.length)];
    const m = !c && this.choose(s.now?.media?.length ? s.now.media : s.media, o); this.count++;
    if (m) return this.show(m, o);
    const f = path.join(this.dir, 'karte.mp4'); return { f, secs: await card(c || s.empty, s.color, f) };
  }
  async show(m, o, again) {
    const f = this.key(m, o); this.shown.set(m.id, (this.shown.get(m.id) || 0) + 1);
    if (!this.ready.has(f)) { try { this.ready.set(f, await timed('AirPlay-Szene', () => photo(m, o, f))); } catch (e) { console.error(`Videostrom, ${m.id}:`, e.message); this.ready.set(f, 0); return null; } }
    return { f, secs: this.ready.get(f), m: m.id, again };
  }
  async run() {
    await fsp.mkdir(this.dir, { recursive: true }); let fails = 0;
    while (Date.now() - this.last < REST) {
      if (this.cmd) { const c = this.cmd; this.cmd = null; this.trim(); await this.order(c).catch((e) => console.error('Videostrom:', e.message)); }
      if (this.t0 && this.end - (Date.now() - this.t0) / 1000 > AHEAD) { await wait(150); continue; }
      const x = await this.scene(); if (!x?.secs) { if (++fails > 20) throw new Error('Keine Szene lässt sich erstellen'); continue; } fails = 0; if (this.cmd) continue; // inzwischen überholt
      // Zeitstempel laufen ohne Lücke weiter, dadurch braucht der Fernseher zwischen zwei Bildern nicht neu anzusetzen
      const from = this.n; await ffmpeg(['-i', x.f, '-map', '0', '-c', 'copy', '-bsf:v', 'h264_mp4toannexb', '-f', 'segment', '-segment_time', String(STEP), '-segment_time_delta', '0.05', '-segment_format', 'mpegts', '-initial_offset', String(this.end + 10), '-segment_start_number', String(from), path.join(this.dir, '%d.ts')]);
      const made = Math.round(x.secs / STEP); for (let i = 0; i < made; i++) { await this.count4(path.join(this.dir, `${from + i}.ts`)); this.parts.push(from + i); this.what.set(from + i, { m: x.m, cc: new Map(this.cc) }); this.what.delete(from + i - 40); }
      if (x.m && !x.again) this.log = [...this.log, { m: x.m, from }].slice(-30); this.n += made; this.end += x.secs; if (!this.t0 && this.n >= 3) this.t0 = Date.now();
      while (this.parts.length > WINDOW + Math.ceil(AHEAD / STEP)) { const old = this.parts.shift(); this.seq = old + 1; fsp.rm(path.join(this.dir, `${old - 20}.ts`), { force: true }).catch(() => {}); }
    }
  }
  /** Jedes Stück entsteht für sich. Die Paketzähler (0 bis 15 je Spur) müssen trotzdem durchlaufen, sonst vermutet der Fernseher Übertragungsfehler. */
  async count4(file) {
    const b = await fsp.readFile(file), at = (this.cc ??= new Map());
    for (let i = 0; i + 188 <= b.length; i += 188) { const pid = ((b[i + 1] & 31) << 8) | b[i + 2]; let n = at.get(pid) ?? 15; if (b[i + 3] & 16) n = (n + 1) & 15; at.set(pid, n); b[i + 3] = (b[i + 3] & 0xf0) | n; }
    await fsp.writeFile(file, b);
  }
  playlist() { const e = this.edge(), l = this.parts.filter((x) => x < e); return `#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-INDEPENDENT-SEGMENTS\n#EXT-X-TARGETDURATION:${STEP}\n#EXT-X-MEDIA-SEQUENCE:${l[0]}\n${l.map((n) => `#EXTINF:${STEP}.000,\n${n}.ts`).join('\n')}\n`; }
}
export const MASTER = `#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-INDEPENDENT-SEGMENTS\n#EXT-X-STREAM-INF:BANDWIDTH=8500000,AVERAGE-BANDWIDTH=2500000,CODECS="avc1.640028,mp4a.40.2",RESOLUTION=${W}x${H},FRAME-RATE=${FPS}.000\nbild.m3u8\n`;
/** Startet den Strom bei Bedarf und wartet, bis die ersten Sekunden da sind */
export async function playlist(id, source) {
  let s = senders.get(id); if (!s || s.over) { if (senders.size >= MOST) throw new Error('voll'); s = new Sender(id, source); senders.set(id, s); note('strom', { start: true }); }
  s.last = Date.now(); for (let i = 0; i < 100 && s.n < 3 && !s.over; i++) await wait(200); if (s.n < 3) throw new Error('nicht bereit'); return s.playlist();
}
export function piece(id, n) { const s = senders.get(id); if (!s) return null; s.last = Date.now(); return path.join(s.dir, `${n}.ts`); }
export const streaming = (id) => senders.has(id);
/** Befehl der Fernbedienung für alle Geräte, an die der Server selbst sendet */
export const steer = (id, cmd, target) => { const s = senders.get(id); if (s) s.cmd = { cmd, id: target }; const r = [...reels.values()].filter((x) => x.ev === id); for (const x of r) x.command(cmd, target); return Boolean(s || r.length); };

/* ---------- Fertige Filme: für Fernseher, die nur eine abgeschlossene Datei abspielen ---------- */
const reels = new Map();
class Reel extends Sender {
  constructor(dev, ev, source) { super(`film-${dev}`, source); this.ev = ev; this.no = 0; this.kick = false; this.queue = Promise.resolve(); }
  async run() { await fsp.mkdir(this.dir, { recursive: true }); while (!this.done) await wait(500); }
  close() { this.done = true; }
  /** Rechnet den nächsten Film. Nach limit Millisekunden genügt ihm auch ein kürzerer. */
  make(secs, limit) { const r = this.queue.then(() => this.build(secs, limit)); this.queue = r.catch(() => {}); return r; }
  async build(secs, limit) {
    await fsp.mkdir(this.dir, { recursive: true }); const no = ++this.no, t = Date.now(), marks = [], own = []; let len = 0, fails = 0;
    while (len < secs && !this.done && !(len >= 40 && Date.now() - t > limit)) {
      const x = await this.scene(); if (!x?.secs) { if (++fails > 20) throw new Error('Keine Szene lässt sich erstellen'); continue; }
      let f = x.f; if (/(karte|halt)\.mp4$/.test(f)) { f = path.join(this.dir, `eigen-${no}-${marks.length}.mp4`); await fsp.copyFile(x.f, f); own.push(f); }
      marks.push({ at: len, f, m: x.m }); len += x.secs;
    }
    const list = path.join(this.dir, 'liste.txt'), name = `film-${no}.mp4`; await fsp.writeFile(list, marks.map((x) => `file '${x.f}'`).join('\n'));
    await ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', '-f', 'mp4', path.join(this.dir, name)]);
    for (const f of own) await fsp.rm(f, { force: true }); fsp.rm(path.join(this.dir, `film-${no - 2}.mp4`), { force: true }).catch(() => {});
    return { name, len, marks };
  }
  playing(film) { this.film = film; this.began = Date.now(); }
  async command(cmd, id) {
    const at = (Date.now() - (this.began || Date.now())) / 1000, i = this.film ? this.film.marks.findLastIndex((x) => x.at <= at) : -1;
    if (cmd === 'pause') { const x = this.film?.marks[i]; if (!x || this.held) return; try { const jpg = path.join(this.dir, 'halt.jpg'), f = path.join(this.dir, 'halt.mp4'); await ffmpeg(['-ss', String(Math.min(x.at + 1, this.film.len - 0.5)), '-i', path.join(this.dir, this.film.name), '-frames:v', '1', '-q:v', '2', jpg]); this.held = { f, secs: await still(jpg, 20, f, false) }; } catch (e) { return console.error('Videostrom:', e.message); } } else if (cmd === 'prev') { this.held = null; const m = this.film?.marks.slice(0, Math.max(0, i)).findLast((x) => x.m)?.m; if (m) this.wish = { m }; } else await this.order({ cmd, id });
    this.kick = true;
  }
}
export function reel(dev, ev, source) { reels.get(dev)?.close(); const r = new Reel(dev, ev, source); reels.set(dev, r); return { r, close: () => { r.close(); if (reels.get(dev) === r) reels.delete(dev); } }; }
export const reelFile = (dev, name) => { const r = reels.get(dev); return r ? path.join(r.dir, name) : null; };

const SIZE = 8e9, HOURS = 6, boxes = (b, from = 0, to = b.length) => { const l = []; for (let i = from; i + 8 <= to;) { const n = b.readUInt32BE(i); if (n < 8) break; l.push({ t: b.toString('latin1', i + 4, i + 8), i, end: i + n }); i += n; } return l; };
const moovEnd = (b) => { const x = boxes(b).find((y) => y.t === 'moov'); return x && x.end <= b.length ? x.end : 0; };
/** Trägt die angenommene Dauer in den Kopf des Films ein */
function longer(b) {
  const go = (from, to) => { for (const x of boxes(b, from, to)) { if (['moov', 'trak', 'mdia'].includes(x.t)) go(x.i + 8, x.end); else if (['mvhd', 'mdhd'].includes(x.t) && !b[x.i + 8]) b.writeUInt32BE(b.readUInt32BE(x.i + 20) * HOURS * 3600, x.i + 24); else if (x.t === 'tkhd' && !b[x.i + 8]) b.writeUInt32BE(HOURS * 36e5, x.i + 28); } }; go(0, b.length);
}
/** Derselbe Strom als ein Film ohne Ende, für Fernseher, die mit Stücken nichts anfangen können */
export async function endless(id, source, req, res, onData = () => {}) {
  await playlist(id, source); const own = senders.get(id), p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-probesize', '500000', '-f', 'mpegts', '-i', 'pipe:0', '-map', '0', '-c', 'copy', '-bsf:a', 'aac_adtstoasc', '-movflags', 'frag_keyframe+empty_moov+default_base_moof', '-f', 'mp4', 'pipe:1'], { stdio: ['pipe', 'pipe', 'ignore'] });
  let off = false; const end = () => { if (off) return; off = true; p.kill('SIGKILL'); res.destroy(); };
  res.on('close', end); res.on('error', end); p.on('error', end); p.on('close', end); p.stdin.on('error', end); p.stdout.on('data', onData);
  // Manche Fernseher verlangen Länge und Dauer. Beides ist beim laufenden Programm offen, deshalb steht dort ein hoher Wert (sechs Stunden).
  const range = req.get('range'), part = /^bytes=0-(\d*)$/.exec(range || ''); if (range && !part) { res.status(416).set('Content-Range', `bytes */${SIZE}`).end(); off = true; return p.kill('SIGKILL'); }
  res.status(part ? 206 : 200).set({ 'Content-Type': 'video/mp4', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes', 'Content-Length': String(SIZE), ...(part ? { 'Content-Range': `bytes 0-${SIZE - 1}/${SIZE}` } : {}) }); if (req.method === 'HEAD') { off = true; p.kill('SIGKILL'); return res.end(); }
  let head = Buffer.alloc(0); const first = (d) => { head = Buffer.concat([head, d]); const n = moovEnd(head); if (!n) return; p.stdout.off('data', first); p.stdout.pause(); longer(head.subarray(0, n)); res.write(head); p.stdout.pipe(res); }; p.stdout.on('data', first);
  // Drei Stücke Vorlauf genügen, sonst hinkt der Fernseher unnötig hinterher
  let next = own.parts.filter((x) => x < own.edge()).at(-3) ?? own.parts[0];
  while (!off && !own.over) {
    own.last = Date.now(); if (next >= own.edge()) { await wait(200); continue; }
    const b = await fsp.readFile(path.join(own.dir, `${next}.ts`)).catch(() => null); if (!b) { next = Math.max(next + 1, own.parts[0] ?? next + 1); continue; } // zu langsam, Stück ist schon weg
    next++; if (!p.stdin.write(b)) await new Promise((ok) => { p.stdin.once('drain', ok); p.once('close', ok); });
  }
  end();
}

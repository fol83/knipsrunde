import fsp from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { internDir } from './archive.js';
import { prepare, svg } from '../public/karte/globus.js';
import { ffmpeg, fileOf, probe } from './media.js';

const W = 1920, H = 1080;
export const esc = (s) => String(s).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b-\u001f]/g, '');
export const FONT = "Inter, 'Helvetica Neue', Arial, 'DejaVu Sans', sans-serif";
const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30', '-video_track_timescale', '15360',
  '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', '-map_metadata', '-1', '-f', 'mp4'];

async function still(jpg, secs, out) {
  await ffmpeg(['-loop', '1', '-framerate', '30', '-t', String(secs), '-i', jpg, '-f', 'lavfi', '-t', String(secs), '-i', 'anullsrc=r=48000:cl=stereo',
    '-vf', 'format=yuv420p', '-map', '0:v', '-map', '1:a', ...enc, '-shortest', out]);
}
/** Übergang als eigene kurze Szene zwischen letztem und erstem Standbild. So bleibt der Speicherbedarf klein, egal wie lang der Film wird. */
const BLEND = 0.8, XFADE = { fade: 'fade', zoom: 'fade', blur: 'hblur', near: 'zoomin', slide: 'smoothleft', up: 'smoothup', wipe: 'wipeleft', diagonal: 'diagtl', circle: 'circleopen', blinds: 'hlslice', flip: 'horzopen', black: 'fadeblack' };
const MIX = ['fade', 'hblur', 'zoomin', 'smoothleft', 'smoothright', 'smoothup', 'wipeleft', 'diagtl', 'circleopen', 'circleclose', 'hlslice', 'horzopen', 'radial'];
async function blend(from, to, how, out) {
  const one = (f) => ['-loop', '1', '-framerate', '30', '-t', String(BLEND), '-i', f];
  await ffmpeg([...one(from), ...one(to), '-f', 'lavfi', '-t', String(BLEND), '-i', 'anullsrc=r=48000:cl=stereo', '-filter_complex', `[0:v]format=yuv420p,setsar=1[a];[1:v]format=yuv420p,setsar=1[b];[a][b]xfade=transition=${how}:duration=${BLEND}:offset=0[v]`, '-map', '[v]', '-map', '2:a', '-t', String(BLEND), ...enc, out]);
}
/** Erstes und letztes Bild einer fertigen Szene */
async function ends(file, secs, stem) {
  await ffmpeg(['-i', file, '-frames:v', '1', '-q:v', '2', `${stem}-a.jpg`]); await ffmpeg(['-ss', Math.max(0, secs - 0.1).toFixed(2), '-i', file, '-frames:v', '1', '-q:v', '2', '-update', '1', `${stem}-z.jpg`]);
  return [`${stem}-a.jpg`, `${stem}-z.jpg`];
}
export function caption(text) {
  if (!text) return null;
  const t = text.length > 70 ? `${text.slice(0, 69)}…` : text;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="150"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-opacity="0"/><stop offset="1" stop-opacity=".7"/></linearGradient></defs><rect width="${W}" height="150" fill="url(#g)"/><text x="70" y="105" font-family="${FONT}" font-size="38" font-weight="600" fill="#fff">${esc(t)}</text></svg>`);
}
export async function backdrop(file) {
  const small = await sharp(file).resize(240, 135, { fit: 'cover' }).blur(7).modulate({ brightness: 0.5 }).toBuffer();
  return sharp(small).resize(W, H, { kernel: 'cubic' }).toBuffer();
}

/** Flug über den Globus von einem Ort zum nächsten, bei einer Reise der Übergang zwischen zwei Orten */
let world;
async function flight(dir, [from, to], color, out) {
  world ??= prepare(JSON.parse(readFileSync(new URL('../public/karte/welt.json', import.meta.url))));
  const n = 105;
  for (let i = 0; i < n; i++) await sharp(Buffer.from(svg(world, from, to, i / (n - 1), color, W, H, FONT, esc))).jpeg({ quality: 90 }).toFile(path.join(dir, `flug-${String(i).padStart(3, '0')}.jpg`));
  const s = (n + 15) / 30;
  await ffmpeg(['-framerate', '30', '-i', path.join(dir, 'flug-%03d.jpg'), '-f', 'lavfi', '-t', String(s), '-i', 'anullsrc=r=48000:cl=stereo', '-vf', `tpad=stop_mode=clone:stop_duration=0.5,format=yuv420p`, '-map', '0:v', '-map', '1:a', ...enc, '-shortest', out]); return s;
}

/** Baut aus Fotos und Videos einen 1080p-Film. Jede Szene wird gleich kodiert und dann verlustfrei aneinandergehängt. */
export async function renderFilm(ev, items, opt, color, file, progress) {
  const dir = path.join(internDir(ev.id), 'film-tmp');
  await fsp.rm(dir, { recursive: true, force: true });
  await fsp.mkdir(dir, { recursive: true });
  const parts = []; let count = 0, last = null, mixed; const cut = opt.blend === 'none';
  const file0 = () => path.join(dir, `${String(count++).padStart(5, '0')}.mp4`);
  /** Szene anhängen, mit Übergang vom Ende der vorigen */
  const add = async (f, first, end) => {
    if (last && !cut) { mixed = opt.blend === 'zufall' ? MIX.filter((x) => x !== mixed)[Math.floor(Math.random() * (MIX.length - 1))] : XFADE[opt.blend] || 'fade'; const b = file0(); try { await blend(last, first, mixed, b); parts.push(b); } catch (e) { console.error('Film, Übergang:', e.message); } }
    parts.push(f); await fsp.copyFile(end, path.join(dir, 'ende.jpg')); last = path.join(dir, 'ende.jpg');
  };
  try {
    const date = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: process.env.TZ || 'Europe/Berlin' }).formatRange(ev.starts, ev.trip ? ev.ends : ev.starts);
    const words = ev.name.split(/\s+/), lines = [''];
    for (const w of words) { if ((lines.at(-1) + w).length > 24 && lines.at(-1)) lines.push(''); lines[lines.length - 1] += `${w} `; }
    const top = 520 - (Math.min(lines.length, 4) - 1) * 65;
    const title = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${color}"/>
      ${lines.slice(0, 4).map((l, i) => `<text x="140" y="${top + i * 130}" font-family="${FONT}" font-size="116" font-weight="800" fill="#1b1f3b">${esc(l.trim())}</text>`).join('')}
      <text x="144" y="${top + Math.min(lines.length, 4) * 130 - 25}" font-family="${FONT}" font-size="46" font-weight="500" fill="#1b1f3b">${esc([date, ev.place].filter(Boolean).join(', '))}</text></svg>`;
    const card = path.join(dir, 'titel.jpg');
    await sharp(Buffer.from(title)).jpeg({ quality: 95 }).toFile(card);
    const intro = file0(); await still(card, 4, intro); await add(intro, card, card);

    let n = 0, flights = 0;
    for (const m of items) {
      const label = caption(opt.names ? [m.name, m.caption].filter(Boolean).join(': ') : m.caption);
      if (m.flight && flights++ < 20) { try { const f = file0(), secs = await flight(dir, m.flight, color, f); await add(f, ...await ends(f, secs, path.join(dir, 'flug'))); } catch (e) { console.error('Film, Flug:', e.message); } }
      try {
        if (m.type === 'photo') {
          const src = fileOf(m, 'web'), jpg = path.join(dir, 'szene.jpg');
          const fg = await sharp(src).resize(W, H, { fit: 'inside' }).toBuffer();
          const layers = [{ input: fg, gravity: 'centre' }];
          if (label) layers.push({ input: label, gravity: 'south' });
          await sharp(await backdrop(src)).composite(layers).jpeg({ quality: 93 }).toFile(jpg);
          const f = file0(); await still(jpg, cut ? opt.secs : Math.max(1, opt.secs - BLEND), f); await add(f, jpg, jpg);
        } else {
          const src = fileOf(m, 'web');
          const len = Math.min(m.dur, opt.videoMax);
          if (len < 0.8) continue;
          const bg = path.join(dir, 'bg.png');
          await sharp(await backdrop(fileOf(m, 'poster'))).png({ compressionLevel: 1 }).toFile(bg);
          const audio = (await probe(src, 'mp4')).streams.some((s) => s.codec_type === 'audio');
          const inp = ['-loop', '1', '-framerate', '30', '-t', String(len), '-i', bg, '-t', String(len), '-i', src, '-f', 'lavfi', '-t', String(len), '-i', 'anullsrc=r=48000:cl=stereo'];
          let top = 'o', g = `[1:v]scale=${W}:${H}:force_original_aspect_ratio=decrease,setsar=1,fps=30[v];[0:v][v]overlay=(W-w)/2:(H-h)/2[o]`;
          if (label) {
            const png = path.join(dir, 'text.png');
            await sharp(label).png().toFile(png);
            inp.push('-i', png);
            g += ';[o][3:v]overlay=0:H-h[p]'; top = 'p';
          }
          g += `;[${top}]format=yuv420p[z]`;
          g += audio ? `;[1:a]aresample=48000,apad,atrim=0:${len},afade=t=in:d=0.3,afade=t=out:st=${(len - 0.3).toFixed(2)}:d=0.3[s]` : ';[2:a]anull[s]';
          const f = file0(); await ffmpeg([...inp, '-filter_complex', g, '-map', '[z]', '-map', '[s]', '-t', String(len), ...enc, f]); await add(f, ...await ends(f, len, path.join(dir, 'video')));
        }
      } catch (e) { console.error(`Film: ${m.id} übersprungen:`, e.message); }
      progress(Math.round((++n / items.length) * 95));
    }
    const dark = path.join(dir, 'schwarz.jpg'); await sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).jpeg().toFile(dark); const outro = file0(); await blend(last, dark, 'fade', outro); parts.push(outro);
    const list = path.join(dir, 'liste.txt');
    await fsp.writeFile(list, parts.map((p) => `file '${path.basename(p)}'`).join('\n'));
    await ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', '-f', 'mp4', `${file}.tmp`]);
    await fsp.rename(`${file}.tmp`, file);
    return Number((await probe(file, 'mp4')).format.duration) || 0;
  } finally { await fsp.rm(dir, { recursive: true, force: true }); await fsp.rm(`${file}.tmp`, { force: true }); }
}

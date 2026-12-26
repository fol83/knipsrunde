// Filter für anstößige Bilder. Die Erkennung läuft auf dem eigenen Gerät, kein Bild verlässt es.
// media.flag: 0 nicht geprüft, 1 unauffällig, 2 auffällig, 3 Prüfung nicht möglich, 4 vom Admin freigegeben, 5 unscharf
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { get, run } from './db.js';
import { ffmpeg, fileOf } from './media.js';

export const LEVELS = ['aus', 'normal', 'streng'];
const HOLD = [2, 3, 5];
/** Ab diesem Wert gilt ein Foto als unscharf oder verwackelt, siehe bildwerte.js */
export const BLURRY = 0.52;
/** Noch nicht freigegeben, weil auffällig oder nicht prüfbar */
export const held = (m) => !m.approved && HOLD.includes(m.flag);

const NUDE = ['FEMALE_BREAST_EXPOSED', 'FEMALE_GENITALIA_EXPOSED', 'MALE_GENITALIA_EXPOSED', 'ANUS_EXPOSED', 'BUTTOCKS_EXPOSED'];
// Der grobe Durchgang ist verlässlich. Der feine findet auch kleine Personen, irrt sich aber öfter und braucht deshalb einen höheren Wert.
const LIMIT = { normal: { grob: 0.35, fein: 0.6 }, streng: { grob: 0.22, fein: 0.35, brust: 0.45 } };

let worker, idle, last = 0;
const open = new Map();
function start() {
  worker = new Worker(new URL('./erkennung/arbeiter.js', import.meta.url));
  const w = worker, end = (e) => { if (worker === w) worker = null; for (const [id, p] of open) if (p.w === w) { open.delete(id); clearTimeout(p.t); p.fail(e); } };
  w.on('message', ({ id, res, error }) => { const p = open.get(id); if (!p) return; open.delete(id); clearTimeout(p.t); if (error) p.fail(new Error(error)); else p.ok(res); });
  w.on('error', end); w.on('exit', () => end(new Error('Bilderkennung beendet')));
}
/** Höchste Werte je Körperstelle in einem Bild */
function scan(file, size) {
  clearTimeout(idle); if (!worker) start();
  // Nach drei Minuten Pause gibt die Erkennung ihren Arbeitsspeicher wieder frei
  idle = setTimeout(() => { if (!open.size) worker?.terminate(); }, 180e3); idle.unref();
  const w = worker, id = ++last;
  return new Promise((ok, fail) => {
    open.set(id, { ok, fail, w, t: setTimeout(() => { if (open.delete(id)) { fail(new Error('Bilderkennung antwortet nicht')); w.terminate(); } }, 60e3) });
    w.postMessage({ id, file, sizes: [size] });
  });
}
async function suspicious(file, level, fine) {
  const l = LIMIT[level], a = await scan(file, 320), max = (r) => Math.max(...NUDE.map((n) => r[n] || 0));
  if (max(a) >= l.grob || (l.brust && a.MALE_BREAST_EXPOSED >= l.brust)) return true;
  return fine ? max(await scan(file, 640)) >= l.fein : false;
}
/** Bis zu 16 Standbilder, gleichmäßig über das Video verteilt */
async function frames(m, dur, use) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pruefung-'));
  try {
    const n = Math.max(1, Math.min(16, Math.ceil(dur)));
    for (let i = 0; i < n; i++) {
      const out = path.join(dir, `${i}.jpg`);
      await ffmpeg(['-ss', String(Math.max(0, dur * (i + 0.5) / n)), '-i', fileOf(m, 'web'), '-frames:v', '1', '-vf', 'scale=640:640:force_original_aspect_ratio=decrease', '-q:v', '3', '-f', 'image2', '-update', '1', out], { timeout: 60e3 });
      if (await fs.stat(out).then((s) => s.size > 0, () => false) && await use(out)) return true;
    }
    return false;
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
}
/** Prüft ein fertig vorbereitetes Bild oder Video und liefert den Wert für media.flag */
export async function check(m, level, dur = m.dur) {
  if (!LIMIT[level]) return 0;
  try {
    const bad = m.type === 'video' ? await suspicious(fileOf(m, 'poster'), level, true) || await frames(m, dur, (f) => suspicious(f, level, false)) : await suspicious(fileOf(m, 'web'), level, true);
    return bad ? 2 : 1;
  } catch (e) { console.error(`Filter ${m.id}:`, e.message); return 3; } // lieber einmal zu viel nachfragen
}
export const levelOf = (eventId) => get('SELECT filter FROM events WHERE id = ?', eventId)?.filter || 'aus';
/** Hält auffällige Bilder zurück. War nur die Prüfung ausgefallen und ist jetzt alles gut, erscheint das Bild wieder. */
export function setFlag(id, flag) {
  const m = get('SELECT m.flag, m.approved, e.moderation FROM media m JOIN events e ON e.id = m.event_id WHERE m.id = ?', id);
  if (!m || m.flag === 4) return;
  run('UPDATE media SET flag = ?, approved = ? WHERE id = ?', flag, HOLD.includes(flag) ? 0 : m.flag === 3 && !m.moderation ? 1 : m.approved, id);
}

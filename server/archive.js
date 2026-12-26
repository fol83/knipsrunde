// Lesbares Archiv auf dem Server:
//   archiv/2026/2026-12-24_Sommerfest-am-See/Fotos/2026-12-24_18-30-05_Sommerfest-am-See_Mia_a1b2.jpg
import fs from 'node:fs';
import path from 'node:path';
import { ARCHIVE, DATA, INTERN } from './config.js';
import { all, get, run } from './db.js';

const stamp = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeStyle: 'medium', timeZone: process.env.TZ || 'Europe/Berlin' });
export const when = (t) => stamp.format(t).replace(/:/g, '-').replace(' ', '_');
export const slug = (s, max = 40) => String(s).normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, max).replace(/^-+|-+$/g, '') || 'ohne-Namen';
export const prefix = (ev) => `${when(ev.starts).slice(0, 10)}_${slug(ev.name)}`;
export const niceName = (ev, m, name, ext) => `${when(m.taken)}_${slug(ev.name)}_${slug(name, 24)}_${m.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 5)}.${ext}`;
export const archiveDir = (ev) => path.join(ARCHIVE, ...ev.folder.split('/'));
export const internDir = (id) => path.join(INTERN, String(id));
export const filmFile = (ev) => path.join(archiveDir(ev), `${prefix(ev)}_Erinnerungsfilm.mp4`);
const SUB = { photo: 'Fotos', video: 'Videos' };

export function originalOf(m) {
  const ev = get('SELECT * FROM events WHERE id = ?', m.event_id);
  return path.join(archiveDir(ev), SUB[m.type], m.file);
}
export function ensureDirs(ev) {
  for (const s of ['ansicht', 'klein']) fs.mkdirSync(path.join(internDir(ev.id), s), { recursive: true });
  for (const s of Object.values(SUB)) fs.mkdirSync(path.join(archiveDir(ev), s), { recursive: true });
}
const rmEmpty = (d) => { try { fs.rmdirSync(d); } catch { /* nicht leer: eigene Dateien des Nutzers bleiben liegen */ } };
export function dropArchive(ev) {
  fs.rmSync(filmFile(ev), { force: true });
  for (const s of Object.values(SUB)) rmEmpty(path.join(archiveDir(ev), s));
  rmEmpty(archiveDir(ev));
  rmEmpty(path.dirname(archiveDir(ev)));
}

function freeFolder(ev) {
  const base = `${when(ev.starts).slice(0, 4)}/${prefix(ev)}`;
  if (ev.folder && (ev.folder === base || (ev.folder.startsWith(`${base}_`) && /^\d+$/.test(ev.folder.slice(base.length + 1))))) return ev.folder;
  for (let i = 1; ; i++) {
    const f = i === 1 ? base : `${base}_${i}`;
    if (!get('SELECT 1 x FROM events WHERE folder = ? AND id != ?', f, ev.id) && !fs.existsSync(path.join(ARCHIVE, ...f.split('/')))) return f;
  }
}
/** Bringt Ordner und Dateinamen auf den Stand der Datenbank. Darf beliebig oft laufen und macht nach einem Abbruch weiter. */
export function tidy(id) {
  let ev = get('SELECT * FROM events WHERE id = ?', id);
  if (!ev) return;
  const folder = freeFolder(ev);
  if (folder !== ev.folder) {
    const to = path.join(ARCHIVE, ...folder.split('/'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (ev.folder && fs.existsSync(archiveDir(ev))) {
      const from = archiveDir(ev);
      fs.renameSync(from, to);
      rmEmpty(path.dirname(from));
    }
    run('UPDATE events SET folder = ? WHERE id = ?', folder, id);
    ev = { ...ev, folder };
  }
  ensureDirs(ev);
  for (const m of all('SELECT m.*, g.name FROM media m JOIN guests g ON g.id = m.guest_id WHERE m.event_id = ?', id)) {
    const want = niceName(ev, m, m.name, m.ext);
    if (m.file === want) continue;
    const dir = path.join(archiveDir(ev), SUB[m.type]);
    const from = m.file ? path.join(dir, m.file) : path.join(DATA, 'events', String(id), 'original', `${m.id}.${m.ext}`);
    if (fs.existsSync(from)) fs.renameSync(from, path.join(dir, want));
    else if (!fs.existsSync(path.join(dir, want))) console.error(`Archiv: Original fehlt: ${from}`);
    run('UPDATE media SET file = ? WHERE id = ?', want, m.id);
  }
  // Der Film heißt wie die Veranstaltung
  const film = filmFile(ev);
  if (!fs.existsSync(film)) {
    const old = fs.readdirSync(archiveDir(ev)).find((f) => f.endsWith('_Erinnerungsfilm.mp4'));
    if (old) fs.renameSync(path.join(archiveDir(ev), old), film);
  }
}
/** Einmaliger Umzug der Ablage aus Version 1.0 und 1.1 */
export function migrate(backup) {
  const old = path.join(DATA, 'events');
  const evs = all('SELECT * FROM events');
  if (fs.existsSync(old) && evs.some((e) => !e.folder)) backup();
  for (const ev of evs) {
    tidy(ev.id);
    const from = path.join(old, String(ev.id));
    if (!fs.existsSync(from)) continue;
    for (const s of ['ansicht', 'klein']) {
      const d = path.join(from, s);
      if (!fs.existsSync(d)) continue;
      for (const f of fs.readdirSync(d)) fs.renameSync(path.join(d, f), path.join(internDir(ev.id), s, f));
    }
    const film = path.join(from, 'film.mp4');
    if (fs.existsSync(film)) fs.renameSync(film, filmFile(get('SELECT * FROM events WHERE id = ?', ev.id)));
    for (const s of ['original', 'ansicht', 'klein', '.']) rmEmpty(path.join(from, s));
  }
  rmEmpty(old);
}

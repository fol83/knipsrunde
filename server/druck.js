// Druckwarteschlange: ein Bild nach dem anderen, übersteht Neustarts und leeres Papier
import sharp from 'sharp';
import { all, get, run } from './db.js';
import { jobState, paper, printJpeg, probePrinter, trouble } from './ipp.js';
import { held } from './filter.js';
import { fileOf } from './media.js';

const kv = (k) => get('SELECT v FROM kv WHERE k = ?', k)?.v;
export const printerConfig = () => JSON.parse(kv('drucker') || 'null');
export const savePrinter = (c) => (c ? run('INSERT INTO kv VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', 'drucker', JSON.stringify(c)) : run("DELETE FROM kv WHERE k = 'drucker'"));

let notify = () => {}, hint = null, busy = false, again;
export const setOnPrint = (fn) => { notify = fn; };
/** Aktuelles Problem des Druckers, sonst null */
export const printerHint = () => hint;
// Ein einzelner Aussetzer im WLAN ist noch keine Störung
let misses = 0;
const lost = (e) => { if (e.ipp) return; // meldet sich, ist nur beschäftigt
  console.error('Drucker:', e.code || e.message); if (++misses >= 2) tell('Der Drucker ist nicht erreichbar.'); };
const tell = (text) => { if (hint !== text) { hint = text; notify(); } };
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

// Nach einem Neustart ist unklar, ob der laufende Druck fertig wurde. Lieber nachfragen als doppelt drucken.
run("UPDATE prints SET status = 'error', error = 'Beim Drucken unterbrochen. Prüfe, ob das Bild herausgekommen ist.' WHERE status = 'printing'");

export function enqueuePrint(eventId, mediaId, copies = 1) {
  for (let i = 0; i < copies; i++) run("INSERT INTO prints (event_id, media_id, status, created) VALUES (?, ?, 'wait', ?)", eventId, mediaId, Date.now());
  notify(); work();
}
/** Zählt auch wartende Drucke, damit das Limit nicht überlaufen werden kann */
export const printed = (eventId) => get("SELECT COUNT(*) n FROM prints WHERE event_id = ? AND status IN ('wait', 'printing', 'done')", eventId).n;
export const printList = (eventId) => all('SELECT id, media_id m, status, error, created FROM prints WHERE event_id = ? ORDER BY id DESC LIMIT 60', eventId);

/** Bild auf Papiergröße bringen: hochkant gedreht, 300 dpi, randlos oder ganz mit weißem Rand */
async function sheet(file, media, fit) {
  const p = paper(media) || { x: 100, y: 148 }, px = (mm) => Math.round(mm / 25.4 * 300), w = px(Math.min(p.x, p.y)), h = px(Math.max(p.x, p.y));
  const m = await sharp(file).metadata();
  let img = sharp(file); if (m.width > m.height) img = img.rotate(90);
  return img.resize(w, h, { fit: fit === 'ganz' ? 'contain' : 'cover', background: '#fff' }).jpeg({ quality: 93, chromaSubsampling: '4:4:4' }).withMetadata({ density: 300 }).toBuffer();
}
export async function printBuffer(jpegOrFile, title) {
  const c = printerConfig(), p = await probePrinter(c.address), media = p.media.includes(c.media) ? c.media : p.auto;
  if (!p.jpeg) throw new Error('Der Drucker nimmt keine JPEG-Bilder an.');
  return { p, id: await printJpeg(p, media, title, await sheet(jpegOrFile, media, c.fit)) };
}
async function one(j) {
  const m = get("SELECT * FROM media WHERE id = ?", j.media_id);
  if (!m || m.status === 'failed') { run("UPDATE prints SET status = 'error', error = 'Das Bild gibt es nicht mehr.' WHERE id = ?", j.id); return; }
  if (m.status !== 'ready') return 'later'; // wird noch vorbereitet
  if (held(m)) return; // wartet auf die Freigabe
  let job;
  const c = printerConfig();
  try {
    const p = await probePrinter(c.address), bad = trouble(p.reasons, p.state);
    misses = 0; tell(bad);
    if (bad) return 'later';
    if (!p.jpeg) throw Object.assign(new Error('Der Drucker nimmt keine JPEG-Bilder an.'), { final: true });
    const media = p.media.includes(c.media) ? c.media : p.auto, data = await sheet(fileOf(m, m.type === 'video' ? 'poster' : 'web'), media, c.fit);
    if (!get("SELECT 1 x FROM prints WHERE id = ? AND status = 'wait'", j.id)) return; // inzwischen abgebrochen
    run("UPDATE prints SET status = 'printing' WHERE id = ?", j.id); notify();
    job = { uri: p.uri, id: await printJpeg(p, media, `Knipsrunde ${j.id}`, data) };
  } catch (e) {
    if (e.final || (e.ipp && e.ipp < 0x0500)) { run("UPDATE prints SET status = 'error', error = ? WHERE id = ?", e.final ? e.message : 'Der Drucker hat das Bild abgelehnt.', j.id); console.error('Druck:', e.message); return; }
    const sent = get('SELECT status FROM prints WHERE id = ?', j.id)?.status === 'printing';
    if (sent && !['ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'ENOTFOUND'].includes(e.code) && !e.ipp) { run("UPDATE prints SET status = 'error', error = 'Verbindung beim Senden abgebrochen. Prüfe, ob das Bild herausgekommen ist.' WHERE id = ?", j.id); return; }
    run("UPDATE prints SET status = 'wait' WHERE id = ?", j.id);
    lost(e);
    return 'later';
  }
  // Warten, bis das Blatt wirklich fertig ist
  const from = Date.now();
  while (job.id && Date.now() - from < 45 * 60e3) {
    await sleep(2000);
    try {
      const s = await jobState(job.uri, job.id);
      if (s === 9) break;
      if (s === 7 || s === 8) { run("UPDATE prints SET status = 'error', error = 'Der Drucker hat den Auftrag abgebrochen.' WHERE id = ?", j.id); return; }
      const p = await probePrinter(job.uri); misses = 0; tell(trouble(p.reasons, p.state));
    } catch (e) { lost(e); }
  }
  tell(null);
  run("UPDATE prints SET status = 'done' WHERE id = ?", j.id);
}
export async function work() {
  clearTimeout(again);
  if (busy) return;
  busy = true;
  try {
    let waiting = false;
    while (printerConfig()) {
      const j = get("SELECT p.* FROM prints p JOIN media m ON m.id = p.media_id WHERE p.status = 'wait' AND NOT (m.flag IN (2, 3, 5) AND m.approved = 0) ORDER BY p.id LIMIT 1");
      if (!j) break;
      const r = await one(j).catch((e) => { console.error('Druck:', e); run("UPDATE prints SET status = 'error', error = 'Unerwarteter Fehler beim Drucken.' WHERE id = ?", j.id); });
      notify();
      if (r === 'later') { waiting = true; break; }
    }
    if (waiting) again = setTimeout(work, 5000);
  } finally { busy = false; }
}

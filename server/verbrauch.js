// Wie Gäste verbunden sind und wie viel sie übertragen. Gespeichert werden nur Summen je Gast, keine IP-Adressen.
import { all, db, run } from './db.js';
db.exec('CREATE TABLE IF NOT EXISTS usage (guest_id INTEGER PRIMARY KEY REFERENCES guests(id) ON DELETE CASCADE, up INTEGER NOT NULL DEFAULT 0, down INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL DEFAULT 0, way TEXT NOT NULL DEFAULT \'\')');
const pend = new Map();
/** Zählt, was über die Leitung ging, sobald die Antwort fertig ist */
export function meter(way) {
  return (req, res, next) => {
    const s = req.socket, how = way(req), r0 = s.bytesRead, w0 = s.bytesWritten, len = Number(req.get('content-length')) || 0; let done = false;
    const end = () => { if (done) return; done = true; const id = req.guest?.id; if (!id) return; const p = pend.get(id) || { up: 0, down: 0 }; p.up += Math.max(s.bytesRead - r0, req.complete ? len : 0); p.down += Math.max(0, s.bytesWritten - w0); p.seen = Date.now(); p.way = how; pend.set(id, p); };
    res.on('finish', end); res.on('close', end); next();
  };
}
export function flushUsage() { for (const [id, p] of pend) { try { run('INSERT INTO usage (guest_id, up, down, seen, way) SELECT id, ?, ?, ?, ? FROM guests WHERE id = ? ON CONFLICT (guest_id) DO UPDATE SET up = up + excluded.up, down = down + excluded.down, seen = excluded.seen, way = excluded.way', p.up, p.down, p.seen, p.way, id); } catch (e) { console.error('Verbrauch:', e.message); } } pend.clear(); }
setInterval(flushUsage, 30e3).unref();
export const usageOf = (ev) => { flushUsage(); return all('SELECT u.guest_id id, u.up, u.down, u.seen, u.way FROM usage u JOIN guests g ON g.id = u.guest_id WHERE g.event_id = ?', ev); };

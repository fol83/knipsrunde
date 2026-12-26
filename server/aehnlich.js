// Doppelte und ähnliche Fotos. media.grp verbindet Serienbilder, „-“ heißt: vom Admin herausgelöst.
import { all, get, run } from './db.js';
import { likeness } from './bildwerte.js';

/** Gleiches Bild in derselben Veranstaltung, an der Datei oder an den Bildpunkten erkannt */
export const twin = (eventId, col, value, notId = '') => get(`SELECT * FROM media WHERE event_id = ? AND ${col === 'pix' ? 'pix' : 'hash'} = ? AND id != ? AND status != 'failed' ORDER BY created LIMIT 1`, eventId, value, notId);

/**
 * Ordnet ein Foto einer Gruppe zu. Kurz nacheinander darf das Motiv etwas verrutscht sein,
 * sonst muss es praktisch dasselbe Bild sein, etwa eine Kopie aus dem Messenger.
 * Liefert die Kennung eines Bildes, das dadurch neu in einer Gruppe steckt.
 */
export function assign(m, loose = true) {
  if (!m.sig || m.grp) return null;
  let best = null, top = 0;
  for (const o of all("SELECT id, sig, taken, grp FROM media WHERE event_id = ? AND id != ? AND type = 'photo' AND sig IS NOT NULL AND (grp IS NULL OR grp != '-')", m.event_id, m.id)) {
    const gap = Math.abs(o.taken - m.taken), near = loose && gap < 600e3;
    const v = likeness(m.sig, o.sig, near), need = !near ? 0.975 : gap < 60e3 ? 0.87 : 0.92;
    if (v >= need && v > top) { best = o; top = v; }
  }
  if (!best) return null;
  run('UPDATE media SET grp = ? WHERE id = ?', best.grp || best.id, m.id);
  if (best.grp) return null;
  run('UPDATE media SET grp = ? WHERE id = ?', best.id, best.id);
  return best.id;
}
/** Reihenfolge in einer Gruppe: Favorit, Herzen, Schärfe, dann das neuere */
const better = (a, b) => (b.fav - a.fav) || (b.hearts - a.hearts) || ((a.blur ?? 1) - (b.blur ?? 1)) || (b.taken - a.taken);
/** Aus jeder Gruppe nur das beste Bild */
export function bestOf(list) {
  const top = new Map();
  for (const m of list) if (m.grp && m.grp !== '-' && (!top.has(m.grp) || better(m, top.get(m.grp)) < 0)) top.set(m.grp, m);
  return list.filter((m) => !m.grp || m.grp === '-' || top.get(m.grp) === m);
}

// Anmeldung über Home Assistant: Die Verwaltung läuft in der Seitenleiste von Home Assistant, dessen Admins sind Hauptverwaltung.
// Home Assistant meldet jeden Aufruf mit Benutzer und Gruppen. Solche Aufrufe zählen nur an einem eigenen Eingang
// und nur vom Supervisor, über den normalen Port wird keine dieser Angaben beachtet.
import http from 'node:http';
import { PUBLIC_URL } from './config.js';

const TOKEN = process.env.SUPERVISOR_TOKEN || '';
export const HA = Boolean(TOKEN);
const PORT = Number(process.env.HA_PORT || 8098), GATE = process.env.HA_ABSENDER || '172.30.32.2';
let lanPort = 8430, host = '', save = () => {};
/** Ältere Fassungen von Home Assistant nennen die Gruppen nicht. Dann bleibt es bei der Anmeldung mit Passwort. */
let old = false;
export const setupByHa = () => HA && !old;
export const viaHa = (req) => HA && req.socket.localPort === PORT;

/** Prüft einen Aufruf aus Home Assistant. Liefert den Fehlertext oder nichts. */
export function enter(req) {
  if (String(req.socket.remoteAddress).replace(/^::ffff:/, '') !== GATE) return 'Nicht erlaubt';
  const groups = req.get('x-remote-user-groups'), name = req.get('x-remote-user-display-name') || req.get('x-remote-user-name') || '', from = req.get('x-ingress-path') || '';
  delete req.headers.cookie; // Cookies von Home Assistant gehen die App nichts an
  if (!req.get('x-remote-user-id') || !/^\/api\/hassio_ingress\/[\w-]+$/.test(from)) return 'Nicht erlaubt';
  if (groups === undefined) { old = true; return 'Bitte aktualisiere Home Assistant. Diese Fassung meldet der App nicht, wer Admin ist.'; }
  old = false;
  if (!groups.split(',').map((g) => g.trim()).includes('system-admin')) return 'Die Verwaltung ist nur für Admins von Home Assistant.';
  let user = name; try { user = Buffer.from(name, 'latin1').toString('utf8').includes('\ufffd') ? name : Buffer.from(name, 'latin1').toString('utf8'); } catch { /* bleibt */ }
  req.ha = { id: req.get('x-remote-user-id').slice(0, 64), name: user.slice(0, 40), path: from };
  // Unter welchem Namen steht Home Assistant im Heimnetz? Darunter ist auch die App für Gäste zu erreichen.
  const h = String(req.get('x-forwarded-host') || req.get('host') || '').replace(/:\d+$/, '').toLowerCase();
  if (h !== host && (/^(10|192\.168|172\.(1[6-9]|2\d|3[01]))(\.\d{1,3})+$/.test(h) || /^[a-z0-9-]+\.local$/.test(h))) { host = h; save(h); }
}
/** Adresse der App außerhalb von Home Assistant, für Gäste, Fernseher und Fotobox */
export const direct = () => PUBLIC_URL || `http://${host || 'homeassistant.local'}:${lanPort}`;

/** Heimadresse, auch wenn es eine öffentliche gibt */
export const home = () => (HA && host ? `http://${host}:${lanPort}` : '');

export async function init(o) {
  if (!HA) return null;
  host = o.host || ''; save = o.save;
  // Der Port lässt sich in Home Assistant ändern
  try { const r = await fetch(`${process.env.HA_API || 'http://supervisor'}/addons/self/info`, { headers: { Authorization: `Bearer ${TOKEN}` }, signal: AbortSignal.timeout(5000) }); lanPort = (await r.json()).data?.network?.['8080/tcp'] || lanPort; } catch (e) { console.error('Home Assistant:', e.message); }
  const s = http.createServer(o.app); s.requestTimeout = 0;
  s.on('error', (e) => console.error('Eingang für Home Assistant:', e.message));
  s.listen(PORT);
  return s;
}

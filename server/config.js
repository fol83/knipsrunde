import path from 'node:path';
import fs from 'node:fs';

const env = process.env;
// Als Home-Assistant-App kommen die Einstellungen aus der Oberfläche von Home Assistant
if (env.SUPERVISOR_TOKEN && fs.existsSync(env.HA_OPTIONS || '/data/options.json')) {
  const o = JSON.parse(fs.readFileSync(env.HA_OPTIONS || '/data/options.json', 'utf8')), put = (k, v) => { if (v !== undefined && v !== null && v !== '') env[k] = String(v); };
  put('PUBLIC_URL', o.adresse); put('MAX_UPLOAD_MB', o.max_upload_mb); put('MIN_FREE_GB', o.min_frei_gb); put('KARTEN_URL', o.karten_url); put('KARTEN_HINWEIS', o.karten_hinweis);
}
export const DATA = path.resolve(env.DATA_DIR || './data');
export const PORT = Number(env.PORT || 8080);
// Öffentliche Adresse: aus der Compose-Datei oder aus data/adresse.txt (dann genügt ein Neustart)
const readAddress = () => { try { return fs.readFileSync(path.join(DATA, 'adresse.txt'), 'utf8'); } catch { return ''; } };
export let PUBLIC_URL = (() => {
  const raw = (env.PUBLIC_URL || readAddress()).replace(/^\uFEFF/, '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  try { const u = new URL(raw); if (/^https?:$/.test(u.protocol)) return u.origin; } catch { /* unten gemeldet */ }
  console.error(`Die öffentliche Adresse „${raw}“ ist ungültig und wird ignoriert. Beispiel: https://knipsrunde.example.org`);
  return '';
})();
/** Eigene Adresse eingetragen? Dann bleibt der Zugang über Tailscale aus. */
export let FIXED_URL = Boolean(PUBLIC_URL);
/** Steht sie in der Compose-Datei oder in Home Assistant, lässt sie sich nur dort ändern */
export const LOCKED_URL = Boolean(PUBLIC_URL && (env.PUBLIC_URL || '').trim());
const listeners = [];
/** Meldet jede Änderung der öffentlichen Adresse, auch den Wert zum Start */
export const onPublicUrl = (fn) => { listeners.push(fn); fn(PUBLIC_URL); };
export const setPublicUrl = (u) => { PUBLIC_URL = u; for (const fn of listeners) fn(u); };
/** Eigene Adresse aus der Verwaltung, gilt sofort und nach jedem Neustart */
export function saveOwnUrl(u) {
  const f = path.join(DATA, 'adresse.txt');
  if (u) fs.writeFileSync(f, `${u}\n`); else fs.rmSync(f, { force: true });
  FIXED_URL = Boolean(u); setPublicUrl(u);
}
export const ADMIN_PASSWORD = env.ADMIN_PASSWORD || '';
export const MAX_UPLOAD = Number(env.MAX_UPLOAD_MB || 2000) * 1024 * 1024;
export const MIN_FREE = Number(env.MIN_FREE_GB || 5) * 1024 ** 3;

export const TMP = path.join(DATA, 'tmp');
export const ARCHIVE = path.join(DATA, 'archiv');   // Originale, zum Stöbern sortiert
export const INTERN = path.join(DATA, 'intern');    // Vorschauen, von der App verwaltet
for (const d of [DATA, TMP, ARCHIVE, INTERN]) fs.mkdirSync(d, { recursive: true });

// Der Container startet als root, gibt den Datenordner frei und legt die Rechte dann ab.
if (process.getuid?.() === 0 && env.PUID) {
  const uid = Number(env.PUID), gid = Number(env.PGID || env.PUID);
  for (const d of [DATA, TMP, ARCHIVE, INTERN]) { try { fs.chownSync(d, uid, gid); } catch { /* Netzlaufwerk */ } }
  process.setgroups([gid]);
  process.setgid(gid);
  process.setuid(uid);
  env.HOME = '/tmp';
}
try { fs.accessSync(DATA, fs.constants.W_OK); } catch {
  console.error(`Der Ordner ${DATA} ist nicht beschreibbar. PUID/PGID in der Compose-Datei prüfen.`);
  process.exit(1);
}

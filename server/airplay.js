// AirPlay vom Server aus: startet den kleinen Python-Helfer airplay/airplay.py, der mit Apple TV und AirPlay-Fernsehern spricht
import { spawn, spawnSync } from 'node:child_process';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const HELPER = fileURLToPath(new URL('./airplay/airplay.py', import.meta.url)), PY = process.env.AIRPLAY_PYTHON || 'python3', LIB = process.env.AIRPLAY_LIB || '/opt/airplay';
let can; /** Fehlt der Helfer, zum Beispiel in einer älteren Installation, bleibt AirPlay über Safari */
export const airplayReady = () => (can ??= spawnSync(PY, ['-c', 'import pyatv.protocols.raop.protocols.airplayv2 as a; a.RCS_CLIENT_TYPE_UUID'], { env: env(), timeout: 20e3, stdio: 'ignore' }).status === 0);
const env = (more) => ({ PATH: process.env.PATH, HOME: '/tmp', PYTHONPATH: LIB, PYTHONDONTWRITEBYTECODE: '1', LANG: 'C.UTF-8', ...more });
/** Ein laufender Auftrag. onLine bekommt jede Antwort, onClose das Ende. */
export function job(task, { onLine = () => {}, onClose = () => {}, address } = {}) {
  const p = spawn(PY, [HELPER], { env: env(address ? { AIRPLAY_ADRESSE: address } : {}), stdio: ['pipe', 'pipe', 'pipe'] }); let err = '', over = false;
  p.stderr.on('data', (d) => { err = (err + d).slice(-2000); }); p.stdin.on('error', () => {});
  readline.createInterface({ input: p.stdout }).on('line', (l) => { let d; try { d = JSON.parse(l); } catch { return; } onLine(d); });
  const done = (e) => { if (over) return; over = true; if (err) console.error('AirPlay:', err.trim().split('\n').at(-1).slice(0, 300)); onClose(e); };
  p.on('error', done); p.on('close', () => done());
  p.stdin.write(`${JSON.stringify(task)}\n`);
  return { say: (s) => p.stdin.write(`${s}\n`), stop: () => { p.stdin.end(); const t = setTimeout(() => p.kill('SIGKILL'), 5000); p.on('close', () => clearTimeout(t)); }, get over() { return over; } };
}
/** Fragt Geräte nach Name und Modell. hosts: [{ ip, port }] */
export const airplayInfo = (hosts) => new Promise((ok) => { if (!hosts.length) return ok([]); let r = []; const j = job({ do: 'suche', hosts }, { onLine: (d) => { r = d.found || []; }, onClose: () => ok(r) }); setTimeout(() => j.stop(), 15e3).unref(); });

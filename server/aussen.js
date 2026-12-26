// Zugang von außen über Tailscale Funnel: https-Adresse ohne eigene Domain und ohne Portfreigabe.
// Tailscale läuft ohne Sonderrechte neben der App. Besucher von außen kommen über einen eigenen Eingang (OUT_PORT),
// der nur im Container selbst erreichbar ist. Daran erkennt die App sie sicher, egal was im Aufruf steht.
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DATA, FIXED_URL, setPublicUrl } from './config.js';

export const PROOF = crypto.randomBytes(9).toString('base64url');
export const OUT_PORT = Number(process.env.AUSSEN_PORT || 8099);
const BIN = process.env.TAILSCALE_BIN || '/usr/local/bin', CLI = path.join(BIN, 'tailscale'), DAEMON = path.join(BIN, 'tailscaled');
const STATE = path.join(DATA, 'tailscale');
export const available = fs.existsSync(CLI) && fs.existsSync(DAEMON);

/* Schritte: aus, start, anmelden, warten (Admin des Tailscale-Netzes muss zustimmen), freigeben, pruefen, an, fehler */
const s = { step: 'aus', url: '', link: '', error: '', expiry: null };
let on = false, daemon = null, login = null, funnel = null, door = null, timer = null, sock = '', busy = false, fails = 0, since = 0, app = null, save = () => {}, changed = () => {};
export const state = () => ({ available: available && !FIXED_URL, fixed: FIXED_URL, on, ...s, since, known: fs.existsSync(STATE) });
/** Unter diesem Namen dürfen Aufrufe am äußeren Eingang ankommen */
export const outHost = () => (s.url ? new URL(s.url).host : '');
export const active = () => on;

const set = (step, more = {}) => { if (s.step !== step) since = Date.now(); Object.assign(s, { link: '', error: '' }, more, { step }); };
const good = (u) => (/^https:\/\/login\.tailscale\.com\/[\w./?=&%-]+$/.test(u || '') ? u : '');
const run = (args, ms = 15000) => new Promise((ok) => { execFile(CLI, [`--socket=${sock}`, ...args], { timeout: ms, maxBuffer: 4e6 }, (e, out, err) => ok({ ok: !e, out: String(out), err: String(err || e?.message || '') })); });
const json = async (args) => { const r = await run(args); try { return JSON.parse(r.out); } catch { return null; } };
const later = (ms) => { clearTimeout(timer); if (on) timer = setTimeout(tick, ms); };

function startDaemon() {
  fs.mkdirSync(STATE, { recursive: true, mode: 0o700 }); fs.chmodSync(STATE, 0o700);
  if (!sock) sock = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kr-')), 'ts.sock');
  const p = spawn(DAEMON, ['--tun=userspace-networking', `--statedir=${STATE}`, `--socket=${sock}`, '--port=0', '--no-logs-no-support'], { stdio: 'ignore' });
  daemon = p;
  p.on('error', (e) => console.error('Tailscale:', e.message));
  p.on('exit', () => { if (daemon === p) { daemon = null; login = funnel = null; if (on) { set('start'); later(5000); } } });
}
function openDoor() {
  if (door) return;
  door = http.createServer(app); door.requestTimeout = 0;
  door.on('error', (e) => { console.error('Eingang von außen:', e.message); door = null; set('fehler', { error: 'intern' }); });
  door.listen(OUT_PORT, '127.0.0.1');
}
/** Fragt an der öffentlichen Adresse nach, ob wirklich diese App antwortet */
async function reachable(url) {
  try { const r = await fetch(`${url}/api/health`, { redirect: 'error', signal: AbortSignal.timeout(10000) }); return r.ok && (await r.json()).i === PROOF; } catch { return false; }
}

async function tick() {
  if (!on || busy) return;
  busy = true;
  try {
    if (!daemon) { set('start'); startDaemon(); return later(1500); }
    const st = await json(['status', '--json', '--peers=false']);
    if (!on) return;
    if (!st) { if (Date.now() - since > 60e3) set('fehler', { error: 'start' }); return later(2000); }
    if (st.BackendState === 'NeedsMachineAuth') { set('warten', { link: 'https://login.tailscale.com/admin/machines' }); return later(4000); }
    if (st.BackendState !== 'Running') {
      if (!login) {
        const p = spawn(CLI, [`--socket=${sock}`, 'up', '--hostname=knipsrunde', '--accept-dns=false', '--accept-routes=false', '--reset'], { stdio: 'ignore' });
        login = p; p.on('error', () => {}); p.on('exit', () => { if (login === p) login = null; });
      }
      const link = good(st.AuthURL);
      set(link ? 'anmelden' : 'start', { link });
      return later(2000);
    }
    // Angemeldet: Adresse merken und den Eingang freigeben
    const name = String(st.Self?.DNSName || '').replace(/\.$/, '').toLowerCase();
    s.expiry = st.Self?.KeyExpiry ? Date.parse(st.Self.KeyExpiry) : null;
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net$/.test(name)) { set('start'); return later(3000); }
    const url = `https://${name}`, serve = await json(['serve', 'status', '--json']);
    if (!on) return;
    const target = serve?.Web?.[`${name}:443`]?.Handlers?.['/']?.Proxy;
    if (!serve?.AllowFunnel?.[`${name}:443`] || target !== `http://127.0.0.1:${OUT_PORT}`) {
      if (!funnel) {
        const p = spawn(CLI, [`--socket=${sock}`, 'funnel', '--bg', '--yes', '--https=443', `http://127.0.0.1:${OUT_PORT}`], { stdio: ['ignore', 'pipe', 'pipe'] });
        funnel = p; let text = '';
        for (const o of [p.stdout, p.stderr]) o.on('data', (d) => { text = (text + d).slice(-8000); const l = good(text.match(/https:\/\/login\.tailscale\.com\/\S+/)?.[0]); if (l && on && funnel === p) set('freigeben', { link: l }); });
        p.on('error', () => {}); p.on('exit', () => { if (funnel === p) funnel = null; });
      }
      if (s.step !== 'freigeben') set('start');
      return later(s.link ? 4000 : 2000);
    }
    const known = s.url === url && s.step === 'an';
    s.url = url; openDoor();
    if (await reachable(url)) { fails = 0; if (!on) return; set('an'); if (!known) { setPublicUrl(url); save(url); changed(); console.log(`Von außen erreichbar: ${url}`); } return later(5 * 60e3); }
    // Eine bekannte Adresse nicht wegen einer kurzen Störung verwerfen
    if (known && ++fails < 3) return later(20e3);
    set('pruefen'); return later(8000);
  } catch (e) { console.error('Zugang von außen:', e); later(10e3); } finally { busy = false; }
}

/** Beim Start der App: gespeicherten Zustand wieder aufnehmen */
export function init(o) {
  ({ app, save, changed } = o);
  if (!o.on || !available || FIXED_URL) return;
  if (/^https:\/\/[a-z0-9.-]+\.ts\.net$/.test(o.url || '')) { s.url = o.url; setPublicUrl(o.url); changed(); openDoor(); }
  on = true; set('start'); tick();
}
export function start() { if (on || !available || FIXED_URL) return; on = true; fails = 0; set('start'); tick(); }
/** Ausschalten. Mit forget wird auch die Anmeldung bei Tailscale gelöscht. */
export async function stop(forget = false) {
  on = false; clearTimeout(timer);
  login?.kill(); funnel?.kill(); login = funnel = null;
  if (forget && !daemon && fs.existsSync(STATE)) { startDaemon(); await new Promise((r) => { setTimeout(r, 1500); }); }
  if (daemon) { await run(['funnel', 'reset']); if (forget) await run(['logout']); }
  quit();
  if (forget) fs.rmSync(STATE, { recursive: true, force: true });
  set('aus', { url: '', expiry: null }); setPublicUrl(''); save(''); changed();
}
/** Beim Beenden der App: Tailscale mitnehmen, die Freigabe bleibt gespeichert */
export function quit() { const p = daemon; daemon = null; p?.kill(); door?.closeAllConnections(); door?.close(); door = null; }

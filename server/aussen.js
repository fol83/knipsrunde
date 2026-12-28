// Zugang von außen über Tailscale Funnel: https-Adresse ohne eigene Domain und ohne Portfreigabe.
// Tailscale läuft ohne Sonderrechte neben der App. Besucher von außen kommen über einen eigenen Eingang (OUT_PORT),
// der nur im Container selbst erreichbar ist. Daran erkennt die App sie sicher, egal was im Aufruf steht.
import { execFile, execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import { Resolver } from 'node:dns/promises';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { rootsPem, whoAnswers } from './wurzeln.js';
import { DATA, FIXED_URL, LOCKED_URL, setPublicUrl } from './config.js';

export const PROOF = crypto.randomBytes(9).toString('base64url');
export const OUT_PORT = Number(process.env.AUSSEN_PORT || 8099);
// Im fertigen Image liegt Tailscale bei. Fehlt es, holt die App es beim Einschalten von Tailscale selbst.
const OWN = path.join(DATA, 'tailscale-programm'), SHOP = process.env.TAILSCALE_QUELLE || 'https://pkgs.tailscale.com/stable/', ARCH = { x64: 'amd64', arm64: 'arm64' }[process.arch];
const has = (d) => ['tailscale', 'tailscaled'].every((f) => fs.existsSync(path.join(d, f)));
let BIN = [process.env.TAILSCALE_BIN || '/usr/local/bin', OWN].find(has) || '', CLI = '', DAEMON = '';
const use = (d) => { BIN = d; CLI = path.join(d, 'tailscale'); DAEMON = path.join(d, 'tailscaled'); };
if (BIN) use(BIN);
const STATE = path.join(DATA, 'tailscale');
export const available = Boolean(BIN || (process.platform === 'linux' && ARCH));

/* Schritte: aus, start, anmelden, warten (Admin des Tailscale-Netzes muss zustimmen), freigeben, pruefen, an, fehler */
const s = { step: 'aus', url: '', link: '', error: '', expiry: null, listed: false, reason: '' };
let began = 0, namedAt = 0, listedAt = 0, certFrom = 0, certAt = 0, certUntil = 0, doneAt = 0; // für die Uhr bei der Ersteinrichtung
let on = false, daemon = null, login = null, funnel = null, door = null, timer = null, sock = '', busy = false, fails = 0, since = 0, app = null, save = () => {}, changed = () => {}, cert = null, certTries = 0, certNext = 0, proven = '';
export const state = () => ({ available: available && !FIXED_URL, fixed: FIXED_URL, locked: LOCKED_URL, on, ...s, since, known: fs.existsSync(STATE), setup: began ? { began, namedAt, listedAt, certFrom, certAt, certUntil, certNext: cert ? 0 : certNext, doneAt } : null });
/** Unter diesem Namen dürfen Aufrufe am äußeren Eingang ankommen */
export const outHost = () => (s.url ? new URL(s.url).host : '');
export const active = () => on;

const set = (step, more = {}) => { if (s.step !== step) since = Date.now(); Object.assign(s, { link: '', error: '' }, more, { step }); };
const good = (u) => (/^https:\/\/login\.tailscale\.com\/[\w./?=&%-]+$/.test(u || '') ? u : '');
const run = (args, ms = 15000) => new Promise((ok) => { execFile(CLI, [`--socket=${sock}`, ...args], { timeout: ms, maxBuffer: 4e6 }, (e, out, err) => ok({ ok: !e, out: String(out), err: String(err || e?.message || '') })); });
const json = async (args) => { const r = await run(args); try { return JSON.parse(r.out); } catch { return null; } };
const later = (ms) => { clearTimeout(timer); if (on) timer = setTimeout(tick, ms); };

/** Lädt das aktuelle Programmpaket über https und vergleicht die Prüfsumme, bevor es ausgepackt wird */
async function fetchProgram() {
  const load = async (n, ms) => { const r = await fetch(SHOP + n, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(`${n}: ${r.status}`); return r; };
  const name = (await (await load('?mode=json', 20e3)).json()).Tarballs?.[ARCH];
  if (!/^tailscale_[\d.]+_(amd64|arm64)\.tgz$/.test(name || '')) throw new Error('Unbekanntes Paket');
  const want = (await (await load(`${name}.sha256`, 20e3)).text()).trim().slice(0, 64), data = Buffer.from(await (await load(name, 300e3)).arrayBuffer());
  if (crypto.createHash('sha256').update(data).digest('hex') !== want) throw new Error('Die Prüfsumme stimmt nicht');
  const tmp = `${OWN}-neu`; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(tmp, 'paket.tgz'), data);
  execFileSync('tar', ['xzf', 'paket.tgz', '--strip-components=1', '--no-same-owner'], { cwd: tmp }); fs.rmSync(path.join(tmp, 'paket.tgz'));
  if (!has(tmp)) throw new Error('Das Paket ist unvollständig');
  fs.rmSync(OWN, { recursive: true, force: true }); fs.renameSync(tmp, OWN); use(OWN);
  console.log(`Tailscale geladen: ${name}`);
}
/** Prüft eine eigene Adresse: Antwortet dort wirklich diese App? */
export async function probe(url) {
  try {
    const r = await fetch(`${url}/api/health`, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
    if (!r.ok) return r.status >= 300 && r.status < 500 ? 'anders' : 'nicht';
    return (await r.json().catch(() => ({}))).i === PROOF ? 'gut' : 'anders';
  } catch { return 'nicht'; }
}

/** Schlanke Images bringen keine Liste vertrauenswürdiger Zertifikatsstellen mit. Tailscale braucht sie für Let's Encrypt, also bekommt es die von Node. */
function roots() {
  if (process.env.SSL_CERT_FILE) return process.env.SSL_CERT_FILE;
  const f = path.join(path.dirname(sock), 'ca.pem'); fs.writeFileSync(f, rootsPem()); return f;
}
function startDaemon() {
  fs.mkdirSync(STATE, { recursive: true, mode: 0o700 }); fs.chmodSync(STATE, 0o700);
  if (!sock) sock = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kr-')), 'ts.sock');
  const p = spawn(DAEMON, ['--tun=userspace-networking', `--statedir=${STATE}`, `--socket=${sock}`, '--port=0', '--no-logs-no-support'], { stdio: 'ignore', env: { ...process.env, SSL_CERT_FILE: roots() } });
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
/** Steht der neue Name schon im Internet? Erst danach wird er normal abgefragt, sonst merkt sich der Router „gibt es nicht“. */
export async function listed(host) {
  const r = new Resolver({ timeout: 4000, tries: 1 }); r.setServers((process.env.DNS_PRUEFUNG || '1.1.1.1,8.8.8.8').split(','));
  try { return (await r.resolve4(host)).length > 0; } catch (e) { return !['ENOTFOUND', 'ENODATA'].includes(e.code); }
}
/** Holt das Zertifikat gezielt und selten. Zu viele Fehlversuche sperrt die Zertifikatsstelle für Stunden. */
async function certificate(name) {
  if (cert === name) return true;
  if (cert === 'läuft' || Date.now() < certNext) return false;
  cert = 'läuft'; certFrom ||= Date.now();
  run(['cert', '--cert-file=-', name], 180e3).then((r) => {
    if (r.ok) { cert = name; certTries = 0; s.reason = ''; certAt = Date.now(); try { certUntil = Date.parse(new crypto.X509Certificate(r.out).validTo) || 0; } catch { certUntil = 0; } console.log('Zertifikat ist da.'); return; }
    cert = null; certNext = Date.now() + [2, 5, 15, 60][Math.min(certTries++, 3)] * 60e3;
    s.reason = r.err.replace(/^Command failed:.*\n/, '').trim().split('\n').pop().slice(0, 300); console.error('Zertifikat:', r.err.trim());
    if (/x509|certificate/.test(s.reason)) whoAnswers('acme-v02.api.letsencrypt.org').then((w) => { console.error('Gegenstelle:', w); s.reason += ` | ${w.error || `${w.chain}, ${w.address}${w.trusted ? '' : ', nicht vertrauenswürdig'}`}`; });
  });
  return false;
}
/** Fragt an der öffentlichen Adresse nach, ob wirklich diese App antwortet */
async function reachable(url) {
  try { const r = await fetch(`${url}/api/health`, { redirect: 'error', signal: AbortSignal.timeout(10000) }); return r.ok && (await r.json()).i === PROOF; } catch { return false; }
}

async function tick() {
  if (!on || busy) return;
  busy = true;
  try {
    if (!BIN) { set('laden'); try { await fetchProgram(); } catch (e) { console.error('Tailscale laden:', e.message); if (on) set('fehler', { error: 'laden' }); return later(60e3); } if (!on) return; }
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
    if (!known && proven !== url) { namedAt ||= Date.now(); s.listed = await listed(name); if (!on) return; if (s.listed) listedAt ||= Date.now(); if (!s.listed) { set('pruefen'); return later(8000); }
      // Ohne die Freigabe „HTTPS Certificates“ stellt Tailscale kein Zertifikat aus
      if (Array.isArray(st.CertDomains) && !st.CertDomains.includes(name)) { set('zertifikat', { link: 'https://login.tailscale.com/admin/dns' }); return later(5000); }
      if (!(await certificate(name))) { set('pruefen'); return later(5000); }
    }
    if (await reachable(url)) { fails = 0; if (!on) return; proven = url; if (began) doneAt ||= Date.now(); set('an'); if (!known) { setPublicUrl(url); save(url); changed(); console.log(`Von außen erreichbar: ${url}`); } return later(5 * 60e3); }
    // Eine bekannte Adresse nicht wegen einer kurzen Störung verwerfen
    if (known && ++fails < 3) return later(20e3);
    set('pruefen'); return later(8000);
  } catch (e) { console.error('Zugang von außen:', e); later(10e3); } finally { busy = false; }
}

/** Beim Start der App: gespeicherten Zustand wieder aufnehmen */
export function init(o) {
  ({ app, save, changed } = o);
  if (!o.on || !available || FIXED_URL) return;
  if (/^https:\/\/[a-z0-9.-]+\.ts\.net$/.test(o.url || '')) { proven = s.url = o.url; setPublicUrl(o.url); changed(); if (!o.closed) openDoor(); }
  if (o.closed) { set('pause'); return; }
  on = true; if (!proven) fresh(); set('start'); tick();
}
const fresh = () => { began = Date.now(); namedAt = listedAt = certFrom = certAt = certUntil = doneAt = 0; };
export function start() { if (on || !available || FIXED_URL) return; on = true; fresh(); fails = 0; set('start'); tick(); }
/** Ausschalten. Mit forget wird auch die Anmeldung bei Tailscale gelöscht. */
export async function stop(forget = false) {
  on = false; clearTimeout(timer);
  login?.kill(); funnel?.kill(); login = funnel = null;
  if (forget && BIN && !daemon && fs.existsSync(STATE)) { startDaemon(); await new Promise((r) => { setTimeout(r, 1500); }); }
  if (daemon) { await run(['funnel', 'reset']); if (forget) await run(['logout']); }
  quit();
  if (forget) { fs.rmSync(STATE, { recursive: true, force: true }); if (BIN === OWN) { fs.rmSync(OWN, { recursive: true, force: true }); BIN = ''; } }
  cert = null; proven = ''; certTries = certNext = began = 0;
  set('aus', { url: '', expiry: null, listed: false, reason: '' }); setPublicUrl(''); save(''); changed();
}
/** Zeitweise zumachen: Tailscale läuft dann gar nicht, Anmeldung und Adresse bleiben für das nächste Mal */
export function pause() { if (!on && s.step === 'pause') return; on = false; clearTimeout(timer); login?.kill(); funnel?.kill(); login = funnel = null; quit(); set('pause'); }
export function resume() { if (on || !available || FIXED_URL) return; on = true; fails = 0; set('start'); tick(); }
/** Beim Beenden der App: Tailscale mitnehmen, die Freigabe bleibt gespeichert */
export function quit() { const p = daemon; daemon = null; p?.kill(); door?.closeAllConnections(); door?.close(); door = null; }

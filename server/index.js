import { digest, flush, measure, note, clean, report as diagnose, setExtra, timed, watch, jam } from './protokoll.js';
import { MOST, endless, MASTER, piece, playlist, reel, reelFile, steer, streaming, running } from './strom.js';
import * as schirm from './bildschirme.js';
import { airplayReady } from './airplay.js';
import { ready, shrink, small } from './kompakt.js';
import { report as partyReport, table } from './bericht.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import express from 'express';
import QRCode from 'qrcode';
import { ZipArchive } from 'archiver';
import { strength } from '../public/staerke.js';
import { ADMIN_PASSWORD, DATA, FIXED_URL, INTERN, LOCKED_URL, MAX_UPLOAD, MIN_FREE, PORT, PUBLIC_URL, TMP, onPublicUrl, saveOwnUrl } from './config.js';
import os from 'node:os';
import * as ha from './ha.js';
import * as aussen from './aussen.js';
import { all, db, durable, get, patch, run } from './db.js';
import { answer, boxCount, clientById, clients, countAll, kick, nowPlaying, online, plain, report, send, setExtraScreens, setOnMove, subscribe, tell, tvCount } from './live.js';
import { dropArchive, ensureDirs, filmFile, internDir, migrate, niceName, prefix, slug, tidy, when } from './archive.js';
import { bestOf, twin } from './aehnlich.js';
import { backfill, enqueue, fileOf, hashFile, framePhoto, invitePhoto, printPhoto, removeFiles, resume, setOnDone, setOnIdle, setOnTwin, sniff, waitingFor, working } from './media.js';
import { LEVELS, check, held, setFlag } from './filter.js';
import { renderFilm } from './film.js';
import { flushUsage, meter, usageOf } from './verbrauch.js';
import { initPush, notify, pushKey, subscribePush, unsubscribePush } from './push.js';
import * as weg from './umschalten.js';
import { cleanRules, openFor, RULES, verdict } from './zugang.js';
import { cleanDesign, KINDS, usedIn } from './entwurf.js';
import { enqueuePrint, printBuffer, printed, printerConfig, printerHint, printList, savePrinter, setOnPrint, work } from './druck.js';
import { probePrinter, trouble } from './ipp.js';
import { takenAt } from './taken.js';
import { backfillGeo, dayOf, dayPlaces, findTown, km, locate, notes, place, setGeo, tile } from './reise.js';
import { ABOUT, CREDIT, MAPS } from './info.js';
import { checkTls } from './wurzeln.js';
import { RP, challenge, register, verify } from './passkey.js';

const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public');
export const COLORS = { gelb: '#FFCB1F', koralle: '#FF8A73', minze: '#5BDDB0', himmel: '#7CC4FF', flieder: '#C4AEFF', rose: '#FFABCB' };
// Jeder Anlass hat ein Motiv in public/motiv, der Dateiname ist sein Schlüssel
export const LOOKS = fs.readdirSync(path.join(PUB, 'motiv')).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));
const DAY = 86400e3;
const SLIDES = {
  duration: 7, transition: 'fade', order: 'mix', layout: 'auto', names: true, captions: true, qr: true,
  videos: true, videoMax: 20, sound: false, onlyFav: false, challenges: true, ranking: true, every: 8,
  // Challenge mit Countdown: füllt den Bildschirm, kündigt sich an (Sekunden) und zeigt danach das Ergebnis (Sekunden)
  takeover: true, lead: 30, score: 60,
};
const BLENDEN = ['zufall', 'fade', 'zoom', 'blur', 'near', 'slide', 'up', 'wipe', 'diagonal', 'circle', 'blinds', 'flip', 'black', 'none'];
const ENUMS = { transition: BLENDEN, order: ['mix', 'new', 'time'], layout: ['auto', 'single', 'wall'] };

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const token = () => crypto.randomBytes(18).toString('base64url');
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// Kurzlebige Unterschrift für Adressen, die ohne Cookie auskommen müssen: AirPlay, Download aus der installierten App, QR-Code der Fotobox
let signKey; const mac = (id, day) => crypto.createHmac('sha256', (signKey ??= kv('sign') || (setKv('sign', crypto.randomBytes(32).toString('hex')), kv('sign')))).update(`${id}.${day}`).digest('base64url').slice(0, 22);
const sign = (id, days = 2) => { const d = Math.floor(Date.now() / 86400e3) + days; return `${d.toString(36)}.${mac(id, d)}`; };
const signed = (id, s) => { const [d, m] = String(s || '').split('.'), day = parseInt(d, 36); return Boolean(m && day >= Math.floor(Date.now() / 86400e3) && crypto.timingSafeEqual(Buffer.from(sha(m)), Buffer.from(sha(mac(id, day))))); };
const code = (n) => Array.from({ length: n }, () => ABC[crypto.randomInt(ABC.length)]).join('');
const str = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, max);
const clamp = (v, lo, hi, def) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, Number(v))) : def);
class Err extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; } }

let SECURE = null;
onPublicUrl((url) => { SECURE = url.startsWith('https://') ? new URL(url) : null; });
/** Kommt der Aufruf durch den Eingang für Besucher von außen? Der ist nur für Tailscale erreichbar. */
const outside = (req) => req.socket.localPort === aussen.OUT_PORT;
/** Absender für die Bremse bei Fehlversuchen. Am äußeren Eingang setzt Tailscale die Adresse selbst. */
const ipOf = (req) => (outside(req) ? req.get('x-forwarded-for') : req.get('cf-connecting-ip')) || req.socket.remoteAddress;
const app = express();
app.disable('x-powered-by');
app.use(watch, shrink);
app.use((req, _res, next) => {
  if (!outside(req)) return next();
  // Angaben, die nur ein anderer Tunnel setzen dürfte, zählen hier nicht. Und nur die eigene Adresse wird bedient.
  delete req.headers['cf-connecting-ip']; delete req.headers.forwarded; req.headers['x-forwarded-proto'] = 'https';
  next(req.get('host') === aussen.outHost() ? undefined : new Err(421, 'Nicht gefunden'));
});
app.use((req, _res, next) => {
  if (!ha.viaHa(req)) return next();
  const no = ha.enter(req);
  if (req.url === '/' || req.url === '') req.url = '/admin';
  next(no ? new Err(403, no) : undefined);
});
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
    'Content-Security-Policy': `default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors ${req.ha || /^\/e\/[^/]+\/?$/.test(req.path) ? "'self'" : "'none'"}; base-uri 'none'; form-action 'self'; connect-src 'self'${SECURE ? ` ${SECURE.origin}` : ''}`,
  });
  if (SECURE && req.get('host') === SECURE.host) res.set('Strict-Transport-Security', 'max-age=15552000');
  // Schreibzugriffe nur von der eigenen Seite
  if (!['GET', 'HEAD'].includes(req.method) && ['cross-site', 'same-site'].includes(req.get('sec-fetch-site'))) return next(new Err(403, 'Nicht erlaubt'));
  next();
});
const small200 = express.json({ limit: '200kb' });
app.use((req, res, next) => (/^\/api\/admin\/events\/\d+\/entwurf\//.test(req.path) ? next() : small200(req, res, next)));

/* ---------- Zugang von außen nur, wenn nötig ---------- */
let rules = null; const rulesNow = () => (rules ??= cleanRules(JSON.parse(kv('zugang') || '{}'))), needs = () => all('SELECT name, starts, ends, gallery_until FROM events'), lage = () => verdict(needs(), rulesNow());
/** Kommt der Aufruf aus dem Internet? Über Tailscale, einen Tunnel oder Proxy, oder direkt von einer öffentlichen Adresse. */
const HOME = /^(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$|^f[cd]|^fe80/i;
const foreign = (req) => {
  if (req.ha) return false; if (outside(req) || req.get('cf-connecting-ip') || req.get('forwarded')) return true;
  // Den letzten Eintrag hat der nächste Proxy selbst angefügt, alles davor könnte erfunden sein
  const via = req.get('x-forwarded-for')?.split(',').pop().trim(); return !HOME.test(via || req.socket.remoteAddress || '');
};
/** Adresse des Besuchers, so wie sie der nächste Proxy sieht */
const clientIp = (req) => (outside(req) ? req.get('x-forwarded-for') : req.get('cf-connecting-ip') || req.get('x-forwarded-for')?.split(',').pop()) || req.socket.remoteAddress;
/* Heimadresse merken: unter der jemand im eigenen Netz die App schon geöffnet hat */
let homeAddr = null; const homeNow = () => (homeAddr ??= kv('heimadresse') || '');
app.use((req, _res, next) => { const x = req.get('host') || ''; if (!req.ha && !foreign(req) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)[\d.]+(:\d+)?$/.test(x) && homeNow() !== `http://${x}`) { homeAddr = `http://${x}`; setKv('heimadresse', homeAddr); } next(); });
setTimeout(() => weg.check(PUBLIC_URL, aussen.PROOF), 5000).unref(); setInterval(() => weg.check(PUBLIC_URL, aussen.PROOF), 120e3).unref();
/** Hinweise für das Handy, welcher Weg gerade der beste ist */
const wayOf = (req) => { if (req.ha) return null; if (!foreign(req)) return SECURE && openFor(req.ev, rulesNow()) ? { public: SECURE.origin } : null; return homeNow() && weg.sameNet(clientIp(req)) ? { home: homeNow(), direkt: rulesNow().wlan, known: weg.direct.has(req.guest.id) } : weg.knows() && !weg.sameNet(clientIp(req)) ? { mobil: true } : null; };
const wayName = (req) => (!foreign(req) ? 'wlan' : weg.sameNet(clientIp(req)) ? 'nah' : outside(req) ? 'tailscale' : req.get('cf-connecting-ip') ? 'tunnel' : 'netz');
/** Weg und Gerät einer Verbindung, ohne IP-Adresse */
const from = (req) => ({ way: wayName(req), dev: device(req.get('user-agent')) });
app.use(['/api/e', '/m'], meter(wayName));
const ADMINWAY = /^\/(admin(\/|$|\.)|api\/admin(\/|$))/, STATIC = /^\/(?!api\/|e\/|g\/|tv|box|strom|m\/|film\/|print|kachel)/;
app.use((req, res, next) => {
  if (!foreign(req) || req.path === '/api/health') return next();
  const r = rulesNow(), way = ADMINWAY.test(req.path);
  if (way && !r.admin) return next(new Err(403, 'Die Verwaltung ist von unterwegs gesperrt. Öffne sie im eigenen Netz.'));
  if (way || STATIC.test(req.path)) return next();
  const code = /^\/(?:api\/)?(?:e|box|g)\/([^/]+)/.exec(req.path)?.[1], mid = /^\/m\/([^/]+)/.exec(req.path)?.[1];
  const ev = code ? get('SELECT * FROM events WHERE code = ?', code.toUpperCase().replace(/[^A-Z0-9]/g, '')) : mid && get('SELECT e.* FROM events e JOIN media m ON m.event_id = e.id WHERE m.id = ?', mid);
  if (ev ? openFor(ev, r) : lage().open) return next();
  // Wer im eigenen Netz ist oder verwaltet, kommt weiter an alles heran
  if (r.admin && isAdmin(req)) return next();
  if (req.path.startsWith('/api/')) return next(new Err(403, 'Diese Knipsrunde ist von unterwegs gerade geschlossen.'));
  res.status(403).set('Cache-Control', 'no-store').type('html').send(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Knipsrunde</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/ios.css"><main class="empty" style="min-height:90dvh;display:grid;place-content:center;text-align:center"><h1>${/^de\b/i.test(req.get('accept-language') || 'de') ? 'Gerade geschlossen' : 'Currently closed'}</h1><p class="soft">${/^de\b/i.test(req.get('accept-language') || 'de') ? 'Diese Knipsrunde ist von unterwegs nur offen, solange eine Feier läuft. Frag die Gastgeber, wenn du noch Bilder ansehen möchtest.' : 'This Knipsrunde is only open from outside while a party needs it. Ask your hosts if you still want to see pictures.'}</p></main></html>`);
});
/** Tailscale passend zur Lage starten, anhalten oder abmelden. Läuft jede Minute und nach jeder Änderung. */
let watching = Promise.resolve();
const watchAccess = () => { watching = watching.then(async () => {
  if (kv('tunnel') !== '1') return; const l = lage(), a = aussen.state();
  if (l.open) { if (!a.on && a.step === 'pause') { console.log('Zugang von außen: auf'); aussen.resume(); } return; }
  // Noch nie eingerichtet: Die erste Anmeldung bei Tailscale nicht unterbrechen
  if (a.on && !a.url) return;
  if (rulesNow().forget && l.why !== 'bald') { console.log('Zugang von außen: zu, Anmeldung bei Tailscale gelöscht'); setKv('tunnel', null); await aussen.stop(true); setKv('tailscale_rest', '1'); return; }
  if (a.on) { console.log('Zugang von außen: zu'); aussen.pause(); }
}).catch((e) => console.error('Zugang:', e.message)); return watching; };
setInterval(watchAccess, 60e3).unref();

/* ---------- Cookies und Anmeldung ---------- */
const cookies = (req) => (req.cookieJar ??= Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; })));
const setCookie = (req, res, name, value, days) => res.append('Set-Cookie', `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.round(days * 86400)}${req.get('x-forwarded-proto') === 'https' ? '; Secure' : ''}`);
const HOUR = 3600e3, STAY = 60 * DAY;
const session = (req) => {
  if (req.sess !== undefined) return req.sess;
  if (req.ha) return (req.sess = { hash: 'home-assistant', id: 0, admin: 0, fresh: Date.now() });
  const t = cookies(req).kr_admin, s = t ? get('SELECT rowid id, * FROM sessions WHERE hash = ? AND expires > ?', sha(t), Date.now()) : null;
  // Wer die Verwaltung nutzt, bleibt angemeldet
  if (s && s.seen < Date.now() - HOUR) run('UPDATE sessions SET seen = ?, expires = ? WHERE hash = ?', Date.now(), Date.now() + STAY, s.hash);
  return (req.sess = s || null);
};
const isAdmin = (req) => Boolean(session(req));
const admin = (req, _res, next) => next(isAdmin(req) ? undefined : new Err(401, 'Bitte anmelden'));
/* Zwei Ebenen: Die Hauptverwaltung (Nummer 0) darf alles. Ein Veranstaltungs-Admin sieht nur seine Veranstaltungen. */
const adminId = (req) => session(req)?.admin ?? null;
const isBoss = (req) => adminId(req) === 0;
const boss = (req, _res, next) => next(isBoss(req) ? undefined : new Err(403, 'Das darf nur die Hauptverwaltung.'));
const mayEvent = (req, evId) => isBoss(req) || Boolean(adminId(req) && get('SELECT 1 x FROM event_admins WHERE event_id = ? AND admin_id = ?', evId, adminId(req)));

const kv = (k) => get('SELECT v FROM kv WHERE k = ?', k)?.v;
const setKv = (k, v) => (v ? run('INSERT INTO kv VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, v) : run('DELETE FROM kv WHERE k = ?', k));
initPush({ load: () => get('SELECT v FROM kv WHERE k = ?', 'push')?.v, save: (v) => setKv('push', v), subject: () => (PUBLIC_URL.startsWith('https://') ? PUBLIC_URL : 'https://github.com/fol83/knipsrunde') });
const storedPw = () => kv('admin');
const hashPw = (pw, salt = crypto.randomBytes(16).toString('hex')) => `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const matches = (pw, stored) => same(hashPw(pw, stored.split(':')[0]), stored);
const checkPw = (pw) => (ADMIN_PASSWORD ? same(pw, ADMIN_PASSWORD) : storedPw() ? same(hashPw(pw, storedPw().split(':')[0]), storedPw()) : false);
// Der Benutzername steht aus alter Gewohnheit in der Spalte email. Früher war es eine Adresse, die gilt als Name weiter.
const plainUser = (x) => str(x, 200).toLowerCase();
const goodPw = (x, ...own) => { const pw = String(x || ''); if (pw.length < 8) throw new Err(400, 'Mindestens 8 Zeichen, bitte.'); if (pw.length > 200) throw new Err(400, 'Höchstens 200 Zeichen, bitte.'); if (!strength(pw, own).level) throw new Err(400, 'Dieses Passwort ist zu leicht zu erraten. Nimm lieber drei oder vier Wörter, die nichts miteinander zu tun haben.'); return pw; };
const passkeys = (id) => get('SELECT COUNT(*) n FROM passkeys WHERE admin = ?', id).n;
const anyPasskey = () => Boolean(get('SELECT 1 x FROM passkeys LIMIT 1')), anyAdmin = () => Boolean(get('SELECT 1 x FROM admins LIMIT 1'));
/** Passwort vergessen: Wer an den Ordner data kommt, legt dort neues-passwort.txt mit dem neuen Passwort ab. */
function rescue() {
  const f = path.join(DATA, 'neues-passwort.txt');
  let pw; try { pw = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').trim(); } catch { return; }
  if (!pw) return;
  if (pw.length < 8) { console.error('neues-passwort.txt: Das Passwort braucht mindestens 8 Zeichen.'); return; }
  try { fs.writeFileSync(f, ''); fs.rmSync(f); } catch (e) { console.error('neues-passwort.txt lässt sich nicht löschen und wird deshalb nicht verwendet:', e.message); return; }
  setKv('admin', hashPw(pw)); setKv('email', null); setKv('only_passkey', null);
  run('DELETE FROM sessions WHERE admin = 0');
  console.log('Das Passwort der Verwaltung wurde über neues-passwort.txt zurückgesetzt.');
}
// Ersteinrichtung nur direkt aus dem Heimnetz, nie über einen Tunnel oder Reverse Proxy
const isLocal = (req) => !outside(req) && !(aussen.active() && /^(::ffff:)?127\.|^::1$/.test(req.socket.remoteAddress || '')) && !req.get('x-forwarded-for') && !req.get('cf-connecting-ip') && !req.get('forwarded')
  && /^(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$|^f[cd]|^fe80/i.test(req.socket.remoteAddress || '');

const tries = new Map();
function limit(key, max, ms) {
  const now = Date.now(), t = (tries.get(key) || []).filter((x) => x > now - ms);
  if (t.length >= max) throw new Err(429, 'Zu viele Versuche. Bitte kurz warten.');
  t.push(now); tries.set(key, t);
}
// Zählt nur Fehlversuche, denn im selben WLAN teilen sich alle Gäste eine Adresse
function failing(key, max, ms, wrong) {
  if ((tries.get(key) || []).filter((x) => x > Date.now() - ms).length >= max) throw new Err(429, 'Zu viele Versuche. Bitte warte ein paar Minuten.');
  if (wrong) limit(key, max, ms);
}
const plainWord = (s) => String(s ?? '').normalize('NFKC').toLocaleLowerCase('de').replace(/\s+/g, '');
setInterval(() => tries.clear(), 3600e3).unref();
/** Kurzer Gerätename aus der Browserkennung, z. B. „Safari, iPhone“ */
function device(ua = '') {
  const b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Browser';
  const o = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux|CrOS/.test(ua) ? 'Linux' : '';
  return [b, o].filter(Boolean).join(', ');
}
function login(req, res, who) {
  if (!Number.isInteger(who)) throw new Error('Anmeldung ohne Konto');
  const t = token(), now = Date.now();
  run('DELETE FROM sessions WHERE expires < ?', now);
  if (cookies(req).kr_admin) run('DELETE FROM sessions WHERE hash = ?', sha(cookies(req).kr_admin));
  run('INSERT INTO sessions (hash, expires, created, seen, fresh, agent, admin) VALUES (?, ?, ?, ?, ?, ?, ?)', sha(t), now + STAY, now, now, now, device(req.get('user-agent')), who);
  setCookie(req, res, 'kr_admin', t, 60);
  res.json({ ok: true });
}
const atHome = (req) => Boolean(RP && req.get('host') === RP.host); // Passkeys gehen nur unter der öffentlichen Adresse
const guardTries = (req) => {
  limit(`login:${ipOf(req)}`, 10, 5 * 60e3);
  limit('login', 100, 5 * 60e3);
};
function passwordOk(req) {
  rescue();
  const pw = String(req.body?.password || '').slice(0, 1000), given = plainUser(req.body?.user), user = kv('email');
  const a = given && given !== user ? get('SELECT id, pw FROM admins WHERE email = ?', given) : null;
  // Immer genau eine Prüfung, damit die Antwortzeit nicht verrät, welchen Namen es gibt
  const ok = a ? matches(pw, a.pw) : checkPw(pw);
  if (a && ok) return a.id;
  if (kv('only_passkey') && !isLocal(req)) throw new Err(403, 'Über diese Adresse geht die Anmeldung nur mit Passkey.');
  if (a || !ok || (user ? !same(given, user) : given && anyAdmin())) throw new Err(401, user || anyAdmin() ? 'Benutzername oder Passwort stimmt nicht.' : 'Das Passwort stimmt nicht.');
  return 0;
}
function passkeyOk(req) {
  const p = atHome(req) && get('SELECT * FROM passkeys WHERE id = ?', String(req.body?.id || '')), n = p ? verify(req.body, p) : null;
  if (n === null) throw new Err(401, 'Dieser Passkey passt nicht. Versuch es noch einmal oder nimm dein Passwort.');
  run('UPDATE passkeys SET count = ?, used = ? WHERE id = ?', n, Date.now(), p.id);
  return p.admin;
}
app.get('/api/admin/me', (req, res) => {
  if (isAdmin(req) && !req.ha) setCookie(req, res, 'kr_admin', cookies(req).kr_admin, 60); // bei jedem Besuch verlängern
  res.json({
  in: isAdmin(req), boss: isBoss(req), name: adminId(req) ? get('SELECT name FROM admins WHERE id = ?', adminId(req))?.name : null, setup: !ADMIN_PASSWORD && !storedPw(), local: isLocal(req), ha: req.ha ? { name: req.ha.name } : null, viaHa: ha.setupByHa() && !req.ha, title: kv('name') || '', start: Boolean(req.ha) && !kv('einrichtung') && !get('SELECT 1 x FROM events LIMIT 1'),
  user: Boolean(kv('email')) || anyAdmin(), blank: !kv('email'), mails: Boolean(kv('email')?.includes('@') || get("SELECT 1 x FROM admins WHERE email LIKE '%@%' LIMIT 1")), passkey: atHome(req) && anyPasskey(), only: Boolean(kv('only_passkey')) && !isLocal(req) && !anyAdmin(),
  });
});
app.post('/api/admin/setup', (req, res) => {
  if (ADMIN_PASSWORD || storedPw()) throw new Err(409, 'Das Passwort ist schon festgelegt.');
  if (ha.setupByHa()) throw new Err(403, 'Öffne die Knipsrunde in Home Assistant. Dort bist du als Admin gleich angemeldet.');
  if (!isLocal(req)) throw new Err(403, 'Die Einrichtung geht nur direkt aus dem Heimnetz.');
  const user = userOf(req.body?.user), pw = goodPw(req.body?.password, user);
  setKv('admin', hashPw(pw)); setKv('email', user);
  login(req, res, 0);
});
app.post('/api/admin/login', (req, res) => { guardTries(req); login(req, res, passwordOk(req)); });
app.get('/api/admin/passkey', (req, res) => {
  if (!atHome(req)) throw new Err(400, 'Passkeys gehen nur über die öffentliche https-Adresse.');
  limit(`pk:${ipOf(req)}`, 60, 5 * 60e3);
  res.set('Cache-Control', 'no-store').json({ challenge: challenge('login'), rpId: RP.id });
});
app.post('/api/admin/passkey', (req, res) => { limit(`pk:${ipOf(req)}`, 60, 5 * 60e3); login(req, res, passkeyOk(req)); });
app.post('/api/admin/logout', admin, (req, res) => {
  if (req.ha) throw new Err(400, 'Melde dich in Home Assistant ab.');
  // Auf diesem Gerät ist danach kein Admin mehr, also fällt auch das Kennzeichen beim Gast weg
  for (const [k, t] of Object.entries(cookies(req))) if (k.startsWith('kr_') && k !== 'kr_admin') { const g = guestBy(t); if (g && g.admin !== null && !get('SELECT 1 x FROM selbst WHERE guest_id = ?', g.id)) { run('UPDATE guests SET admin = NULL WHERE id = ?', g.id); pushRanking(g.event_id); } }
  run('DELETE FROM sessions WHERE hash = ?', sha(cookies(req).kr_admin));
  setCookie(req, res, 'kr_admin', '', 0);
  res.json({ ok: true });
});

/* ---------- Konto ---------- */
app.use('/api/admin/konto', admin);
const userOf = (x) => { const u = plainUser(x); if (u && !/^[\p{L}\d][\p{L}\d._@+-]{2,59}$/u.test(u)) throw new Err(400, 'Der Benutzername braucht 3 bis 60 Zeichen: Buchstaben, Ziffern, Punkt, Bindestrich oder Unterstrich, ohne Leerzeichen.'); return u; };
// Heikle Änderungen nur kurz nach einer Anmeldung oder Bestätigung, falls jemand ein offenes Gerät in die Hand bekommt
const fresh = (req, _res, next) => next(session(req).fresh > Date.now() - 10 * 60e3 ? undefined : new Err(403, 'Bitte bestätige kurz, dass du es bist.', { confirm: true }));
rescue();
const me = (req) => (isBoss(req) ? null : get('SELECT * FROM admins WHERE id = ?', adminId(req)));
app.get('/api/admin/konto', (req, res) => res.set('Cache-Control', 'no-store').json({
  boss: isBoss(req), ha: Boolean(req.ha), pw: Boolean(ADMIN_PASSWORD || storedPw()), name: me(req)?.name || null, user: shownUser(isBoss(req) ? kv('email') : me(req).email), fixed: isBoss(req) && Boolean(ADMIN_PASSWORD), closed: Boolean(RP) && (!rulesNow().admin || aussen.state().step === 'pause'), only: isBoss(req) && Boolean(kv('only_passkey')), can: atHome(req), address: RP?.origin || null,
  passkeys: all('SELECT id, name, created, used FROM passkeys WHERE admin = ? ORDER BY created', adminId(req)),
  devices: all('SELECT rowid id, agent, created, seen, hash FROM sessions WHERE admin = ? AND expires > ? ORDER BY seen DESC', adminId(req), Date.now()).map(({ hash, ...s }) => ({ ...s, me: hash === session(req).hash })),
}));
app.post('/api/admin/konto/confirm', (req, res) => {
  limit(`confirm:${session(req).id}`, 10, 5 * 60e3);
  const pw = String(req.body?.password || '').slice(0, 1000);
  if (req.body?.signature) { if (passkeyOk(req) !== adminId(req)) throw new Err(400, 'Dieser Passkey gehört zu einem anderen Konto.'); }
  else if (!(isBoss(req) ? checkPw(pw) : matches(pw, me(req).pw))) throw new Err(400, 'Das Passwort stimmt nicht.');
  run('UPDATE sessions SET fresh = ? WHERE hash = ?', Date.now(), session(req).hash);
  res.json({ ok: true });
});
/** Jeder Benutzername gehört zu genau einem Konto */
const freeUser = (user, id) => { if (user && ((id !== 0 && user === kv('email')) || get('SELECT 1 x FROM admins WHERE email = ? AND id != ?', user, id))) throw new Err(409, 'Diesen Benutzernamen gibt es schon.'); return user; };
app.put('/api/admin/konto/user', fresh, (req, res) => {
  const user = freeUser(userOf(req.body?.user), adminId(req));
  if (isBoss(req)) setKv('email', user);
  else { if (!user) throw new Err(400, 'Der Benutzername fehlt.'); run('UPDATE admins SET email = ? WHERE id = ?', user, adminId(req)); }
  res.json({ ok: true });
});
app.put('/api/admin/konto/password', fresh, (req, res) => {
  if (isBoss(req) && ADMIN_PASSWORD) throw new Err(409, 'Das Passwort steht in der Compose-Datei und lässt sich nur dort ändern.');
  const pw = hashPw(goodPw(req.body?.password, isBoss(req) ? kv('email') : me(req).email, me(req)?.name));
  if (isBoss(req)) setKv('admin', pw); else run('UPDATE admins SET pw = ? WHERE id = ?', pw, adminId(req));
  run('DELETE FROM sessions WHERE admin = ? AND hash != ?', adminId(req), session(req).hash);
  tickets.clear();
  recheck();
  res.json({ ok: true });
});
/** Live-Verbindungen neu aufbauen lassen; abgemeldete Geräte kommen dabei nicht mehr herein */
const recheck = () => all('SELECT id FROM events').forEach((e) => throwOut(e.id));
// Offene Fenster prüfen daraufhin selbst, ob sie noch dürfen
const throwOut = (id) => { send(id, 'raus', {}, (c) => c.role === 'admin'); kick(id, (c) => c.role === 'admin'); };
// Impressum und Datenschutzhinweise des Betreibers, für alle Besucher lesbar
const longText = (v) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, 20000);
app.get('/api/admin/server', admin, boss, async (_req, res) => {
  const d = await fsp.statfs(DATA), a = aussen.state();
  res.set('Cache-Control', 'no-store').json({
    version: ABOUT.version, free: d.bavail * d.bsize, total: d.blocks * d.bsize, min: MIN_FREE, used: get('SELECT COALESCE(SUM(size), 0) n FROM media').n, events: get('SELECT COUNT(*) n FROM events').n,
    address: PUBLIC_URL || null, soon: !PUBLIC_URL && aussen.active() ? a.url : '', outside: a.available, step: a.step, printer: Boolean(printerConfig()), passkey: passkeys(0) > 0, pw: Boolean(ADMIN_PASSWORD || storedPw()), law: Boolean(kv('impressum')), setup: kv('einrichtung') || '',
  });
});
/** App als Paket für einen Raspberry Pi: Er baut sich daraus sein eigenes Docker-Image */
app.get('/api/admin/server/knipsrunde.tar.gz', admin, boss, async (_req, res) => {
  const root = fileURLToPath(new URL('..', import.meta.url)), from = [root, '/app/', '/quelle/'].find((d) => ['package.json', 'package-lock.json'].every((f) => fs.existsSync(path.join(d, f))));
  if (!from) throw new Err(409, 'Dieses Paket lässt sich hier nicht erstellen.');
  const dir = await fsp.mkdtemp(path.join(TMP, 'pi-')); await fsp.copyFile(path.join(root, 'server/pi/Dockerfile'), path.join(dir, 'Dockerfile')); for (const f of ['package.json', 'package-lock.json']) await fsp.copyFile(path.join(from, f), path.join(dir, f));
  res.set({ 'Cache-Control': 'no-store', 'Content-Type': 'application/gzip', 'Content-Disposition': 'attachment; filename="knipsrunde.tar.gz"' });
  const p = spawn('tar', ['czf', '-', '-C', dir, 'Dockerfile', 'package.json', 'package-lock.json', '-C', root, 'server', 'public'], { stdio: ['ignore', 'pipe', 'ignore'] }), end = () => fsp.rm(dir, { recursive: true, force: true }).catch(() => {});
  p.on('error', (e) => { console.error('Paket:', e.message); res.destroy(); end(); }); p.on('close', (c) => { if (c) res.destroy(); end(); }); res.on('close', () => p.kill()); p.stdout.pipe(res);
});
app.get('/api/admin/server/diagnose', admin, boss, (_req, res) => {
  const d = digest(), names = new Map(all('SELECT id, name, trip FROM events').map((e) => [e.id, { id: e.id, name: e.name, trip: Boolean(e.trip) }])), name = (x) => ({ ...x, ev: names.get(x.ev) || null });
  res.set('Cache-Control', 'no-store').json({ ...d, liste: d.liste.map(name) });
});
app.get('/api/admin/server/diagnose.txt', admin, boss, async (_req, res) => {
  const d = await fsp.statfs(DATA), n = (t) => get(`SELECT COUNT(*) n FROM ${t}`).n;
  res.set({ 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="Knipsrunde-Diagnose-${new Date().toLocaleDateString('sv-SE')}.txt"` }).type('text/plain').send(diagnose({ version: ABOUT.version, betrieb: ha.HA ? 'Home Assistant' : fs.existsSync('/.dockerenv') ? 'Docker' : 'direkt', zugang: PUBLIC_URL ? 'eigene Adresse' : aussen.active() ? 'Tailscale' : 'nur Heimnetz', freiGB: Math.round(d.bavail * d.bsize / 1e9), veranstaltungen: n('events'), gaeste: n('guests'), bilder: n('media') }));
});
app.put('/api/admin/konto/rechtliches', boss, (req, res) => {
  setKv('impressum', longText(req.body?.impressum) || null); setKv('datenschutz', longText(req.body?.datenschutz) || null);
  res.json({ ok: true });
});
// Zugang von außen über Tailscale: nur die Hauptverwaltung, und nur frisch bestätigt
const access = () => ({ uhr: Date.now(), ...aussen.state(), rules: rulesNow(), now: lage(), rest: kv('tailscale_rest') === '1' });
app.get('/api/admin/konto/aussen', boss, (_req, res) => res.set('Cache-Control', 'no-store').json(access()));
app.put('/api/admin/konto/zugang', boss, fresh, async (req, res) => {
  const r = cleanRules(req.body, rulesNow()); if (r.mode === 'datum' && r.until < Date.now()) throw new Err(400, 'Das Datum muss in der Zukunft liegen.');
  if (!r.admin && foreign(req)) throw new Err(409, 'Du bist gerade von unterwegs angemeldet und würdest dich aussperren. Ändere das im eigenen Netz.');
  setKv('zugang', JSON.stringify(rules = r)); await watchAccess(); res.json(access());
});
app.post('/api/admin/konto/zugang/fertig', boss, (_req, res) => { setKv('tailscale_rest', null); res.json(access()); });
app.post('/api/admin/konto/aussen', boss, fresh, async (req, res) => {
  if (req.body?.on) { if (!aussen.available) throw new Err(409, 'Dieses Gerät wird von Tailscale nicht unterstützt.'); setKv('tunnel', '1'); setKv('tailscale_rest', null); if (rulesNow().mode === 'zu') { rules = { ...rulesNow(), mode: 'auto' }; setKv('zugang', JSON.stringify(rules)); } aussen.start(); }
  else { const had = aussen.state().known; setKv('tunnel', null); await aussen.stop(Boolean(req.body?.forget)); if (req.body?.forget && had) setKv('tailscale_rest', '1'); }
  res.json(access());
});
// Eigene Domain oder eigener Tunnel: erst prüfen, dann gilt die Adresse sofort
app.put('/api/admin/konto/adresse', boss, fresh, async (req, res) => {
  if (LOCKED_URL) throw new Err(409, 'Die Adresse steht in der Compose-Datei oder in Home Assistant und lässt sich nur dort ändern.');
  const raw = str(req.body?.url, 200), done = () => { for (const e of all('SELECT id FROM events')) pushEvent(e.id); res.json({ ok: true, address: PUBLIC_URL || null }); };
  if (!raw) { if (FIXED_URL) saveOwnUrl(''); return done(); }
  let u; try { u = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { /* unten */ }
  if (!u || u.protocol !== 'https:' || !u.hostname.includes('.') || u.username) throw new Err(400, 'Das ist keine gültige https-Adresse. Beispiel: https://knipsrunde.example.org');
  if (aussen.active()) throw new Err(409, 'Schalte zuerst den Zugang über Tailscale aus.');
  if (req.body?.force !== true) {
    const p = await aussen.probe(u.origin);
    if (p === 'anders') throw new Err(409, 'Unter dieser Adresse antwortet etwas anderes, nicht diese Knipsrunde. Prüfe das Ziel im Tunnel oder Proxy.', { force: true });
    if (p !== 'gut') throw new Err(409, 'Unter dieser Adresse antwortet die Knipsrunde noch nicht. Richte zuerst den Tunnel oder Proxy ein.', { force: true });
  }
  saveOwnUrl(u.origin); done();
});
/* ---------- Einrichtung Schritt für Schritt ---------- */
const STEPS = ['name', 'erreichbar', 'passkey', 'vorgaben', 'recht', 'fertig'], USES = ['privat', 'verein', 'firma'];
const wishes = () => ({ filter: 'normal', moderation: false, months: 0, ...JSON.parse(kv('vorgaben') || '{}') });
/** Wer die Verbindung von außen herstellt, für die Datenschutzhinweise */
async function route() {
  if (!PUBLIC_URL) return 'keine';
  if (/\.ts\.net$/.test(new URL(PUBLIC_URL).hostname)) return 'tailscale';
  const r = await fetch(`${PUBLIC_URL}/api/health`, { redirect: 'manual', signal: AbortSignal.timeout(6000) }).catch(() => null);
  return r?.headers.get('cf-ray') ? 'cloudflare' : 'direkt';
}
app.get('/api/admin/konto/einrichtung', boss, async (req, res) => res.set('Cache-Control', 'no-store').json({
  step: kv('einrichtung') || '', name: kv('name') || '', wishes: wishes(), owner: JSON.parse(kv('betreiber') || '{}'), route: req.query.weg ? await route() : null, maps: Boolean(MAPS), events: get('SELECT COUNT(*) n FROM events').n, law: Boolean(kv('impressum') || kv('datenschutz')), printer: Boolean(printerConfig()), address: PUBLIC_URL || null,
}));
app.put('/api/admin/konto/einrichtung', boss, (req, res) => {
  const b = req.body || {};
  if ('name' in b) setKv('name', str(b.name, 40) || null);
  if (STEPS.includes(b.step)) setKv('einrichtung', b.step);
  if (b.wishes) setKv('vorgaben', JSON.stringify({ filter: LEVELS.includes(b.wishes.filter) ? b.wishes.filter : 'normal', moderation: b.wishes.moderation === true, months: [3, 6, 12, 24].includes(Number(b.wishes.months)) ? Number(b.wishes.months) : 0 }));
  if (b.owner && typeof b.owner === 'object') setKv('betreiber', JSON.stringify({ use: USES.includes(b.owner.use) ? b.owner.use : 'privat', ...Object.fromEntries(['org', 'name', 'street', 'town', 'mail', 'phone', 'register', 'vat', 'dpo', 'place', 'authority'].map((k) => [k, str(b.owner[k], 200)])) }));
  res.json({ ok: true });
});
/** Prüft die öffentliche Adresse in drei Schritten: Name bekannt, Verschlüsselung gültig, richtige App */
app.post('/api/admin/konto/pruefen', boss, async (req, res) => {
  limit('pruefen', 20, 5 * 60e3);
  if (!PUBLIC_URL) throw new Err(409, 'Es ist noch keine Adresse eingerichtet.');
  const u = new URL(PUBLIC_URL), [known, tls, app] = await Promise.all([aussen.listed(u.hostname), u.protocol === 'https:' ? checkTls(u.hostname, Number(u.port) || 443) : { ok: false, why: 'http' }, aussen.probe(PUBLIC_URL)]);
  res.json({ address: PUBLIC_URL, known, tls, app });
});
// Einmal gültige Zettel im Speicher: ein Gerät anmelden (zehn Minuten) oder den Handy-Test bestätigen (eine halbe Stunde)
const tickets = new Map();
const ticket = (kind, min, more = {}) => { const now = Date.now(); for (const [k, x] of tickets) if (x.until < now) tickets.delete(k); if (tickets.size > 200) tickets.clear(); const t = token(); tickets.set(sha(t), { kind, until: now + min * 60e3, ...more }); return t; };
const ticketOf = (kind, t) => { const x = tickets.get(sha(String(t))); return x?.kind === kind && x.until > Date.now() ? x : null; };
app.post('/api/admin/konto/geraet', fresh, async (req, res) => {
  if (!RP || !PUBLIC_URL) throw new Err(400, 'Passkeys gehen nur über die öffentliche https-Adresse.');
  limit(`geraet:${session(req).id}`, 30, 10 * 60e3);
  const link = `${PUBLIC_URL}/admin#/geraet/${ticket('geraet', 10, { who: adminId(req) })}`;
  res.json({ link, qr: await qr(link), until: Date.now() + 10 * 60e3 });
});
app.post('/api/admin/geraet/:token', (req, res) => {
  limit(`geraet-an:${ipOf(req)}`, 30, 10 * 60e3);
  const x = ticketOf('geraet', req.params.token);
  if (!x || !atHome(req) || (x.who && !get('SELECT 1 x FROM admins WHERE id = ?', x.who))) throw new Err(404, 'Dieser Link gilt nicht mehr. Lass dir in der Verwaltung einen neuen anzeigen.');
  tickets.delete(sha(req.params.token));
  login(req, res, x.who);
});
app.post('/api/admin/konto/handytest', boss, async (req, res) => {
  if (!PUBLIC_URL) throw new Err(409, 'Es ist noch keine Adresse eingerichtet.');
  limit('handytest', 30, 10 * 60e3);
  const t = ticket('handy', 30), link = `${PUBLIC_URL}/handytest#${t}`;
  res.json({ token: t, link, qr: await qr(link) });
});
app.get('/api/admin/konto/handytest/:token', boss, (req, res) => { const x = ticketOf('handy', req.params.token); res.set('Cache-Control', 'no-store').json({ valid: Boolean(x), seen: x?.seen || null, agent: x?.agent || '' }); });
app.post('/api/handytest/:token', (req, res) => {
  limit(`handytest:${ipOf(req)}`, 30, 10 * 60e3);
  const x = ticketOf('handy', req.params.token); if (!x || req.get('host') !== new URL(PUBLIC_URL || 'http://-').host) throw new Err(404, 'Dieser Test ist abgelaufen. Lass dir einen neuen Code anzeigen.');
  x.seen ??= Date.now(); x.agent = device(req.get('user-agent')); res.json({ ok: true });
});
app.put('/api/admin/konto/only', boss, fresh, (req, res) => {
  if (req.body?.on && !passkeys(0)) throw new Err(400, 'Lege zuerst einen Passkey an.');
  setKv('only_passkey', req.body?.on ? '1' : null);
  res.json({ ok: true });
});
app.post('/api/admin/konto/passkeys/start', fresh, (req, res) => {
  if (!atHome(req)) throw new Err(400, 'Passkeys gehen nur über die öffentliche https-Adresse.');
  if (passkeys(adminId(req)) >= 20) throw new Err(400, 'Mehr als 20 Passkeys gehen nicht. Lösche zuerst einen alten.');
  if (!kv('uid')) setKv('uid', crypto.randomBytes(16).toString('base64url'));
  const a = me(req), user = a ? a.email : kv('email');
  res.json({ challenge: challenge('neu'), rp: { id: RP.id, name: 'Knipsrunde' }, user: { id: a ? a.uid : kv('uid'), name: user || kv('name') || 'Verwaltung', displayName: a?.name || kv('name') || user || 'Knipsrunde Verwaltung' }, exclude: all('SELECT id FROM passkeys WHERE admin = ?', adminId(req)).map((p) => p.id) });
});
app.post('/api/admin/konto/passkeys', fresh, (req, res) => {
  const p = atHome(req) ? register(req.body) : null;
  if (!p) throw new Err(400, 'Der Passkey konnte nicht angelegt werden. Versuch es noch einmal.');
  if (get('SELECT 1 x FROM passkeys WHERE id = ?', p.id)) throw new Err(409, 'Diesen Passkey gibt es schon.');
  run('INSERT INTO passkeys (id, key, alg, count, name, created, admin) VALUES (?, ?, ?, ?, ?, ?, ?)', p.id, p.key, p.alg, p.count, str(req.body.name, 40) || device(req.get('user-agent')), Date.now(), adminId(req));
  res.json({ ok: true });
});
app.patch('/api/admin/konto/passkeys/:pid', (req, res) => { const n = str(req.body?.name, 40); if (n) run('UPDATE passkeys SET name = ? WHERE id = ? AND admin = ?', n, req.params.pid, adminId(req)); res.json({ ok: true }); });
app.delete('/api/admin/konto/passkeys/:pid', fresh, (req, res) => {
  run('DELETE FROM passkeys WHERE id = ? AND admin = ?', req.params.pid, adminId(req));
  if (!passkeys(0)) setKv('only_passkey', null);
  res.json({ ok: true });
});
app.delete('/api/admin/konto/devices/:did', (req, res) => {
  if (req.params.did === 'andere') run('DELETE FROM sessions WHERE admin = ? AND hash != ?', adminId(req), session(req).hash);
  else run('DELETE FROM sessions WHERE rowid = ? AND admin = ? AND hash != ?', Number(req.params.did) || 0, adminId(req), session(req).hash);
  recheck();
  res.json({ ok: true });
});

/* ---------- Ansichten der Daten ---------- */
const settingsOf = (ev) => ({ ...SLIDES, ...JSON.parse(ev.settings) });
const phase = (ev, now = Date.now()) => (now < ev.starts ? 'geplant' : now <= ev.ends ? 'laeuft' : 'vorbei');
const uploadsOpen = (ev, now = Date.now()) => !ev.paused && (ev.uploads === 'open' || (ev.uploads === 'auto' && now >= ev.starts - 12 * 3600e3 && now <= ev.ends + ev.upload_days * DAY));
const expired = (ev) => Boolean(ev.gallery_until && Date.now() > ev.gallery_until);
const base = (req) => PUBLIC_URL || (req.ha && ha.direct()) || `${req.get('x-forwarded-proto') === 'https' ? 'https' : req.protocol}://${req.get('host')}`;
const filmUrl = (ev) => { const { id } = JSON.parse(ev.film); return `/film/${id}.mp4?s=${sign(id)}`; };
const publicEvent = (ev) => ({
  code: ev.code, name: ev.name, place: ev.place, welcome: ev.welcome, color: COLORS[ev.color] || COLORS.gelb, icon: ev.color, look: ev.look,
  starts: ev.starts, ends: ev.ends, phase: phase(ev), paused: ev.paused || null, uploads: uploadsOpen(ev), download: Boolean(ev.download),
  moderation: Boolean(ev.moderation), gallery_until: ev.gallery_until, age: ev.age, stack: Boolean(ev.stack), trip: Boolean(ev.trip),
  film: ev.film_public && ev.film ? filmUrl(ev) : null, purge_at: ev.purge_at,
});
const adminEvent = (ev) => ({
  ...ev, box: undefined, settings: settingsOf(ev), invite: ev.invite ? JSON.parse(ev.invite) : null, film: ev.film ? { ...JSON.parse(ev.film), url: filmUrl(ev) } : null, phase: phase(ev), open: uploadsOpen(ev),
  hex: COLORS[ev.color] || COLORS.gelb, tvs: tvCount(ev.id) + schirm.count(ev.id), boxes: boxCount(ev.id), boxPrint: (boxOf(ev) || BOX).print, printer: Boolean(printerConfig()), rendering: films.get(ev.id) ?? null,
});
const MEDIA = `SELECT m.*, g.name, (SELECT trip FROM events WHERE id = m.event_id) trip, (SELECT COUNT(*) FROM hearts h WHERE h.media_id = m.id) hearts FROM media m JOIN guests g ON g.id = m.guest_id`;
const view = (m) => ({
  id: m.id, s: sign(m.id), g: m.guest_id, name: m.name, type: m.type, w: m.w, h: m.h, dur: m.dur, cap: m.caption, ch: m.challenge_id, bo: m.bonus,
  at: m.taken, created: m.created, hearts: m.hearts, fav: Boolean(m.fav), st: m.status, ok: Boolean(m.approved), hid: Boolean(m.hidden), size: m.size, adult: Boolean(m.adult),
  grp: m.grp && m.grp !== '-' ? m.grp : null, blur: m.blur ?? 1, soft: m.flag === 5 && !m.approved,
  // Aufnahmeorte erfahren die Gäste nur bei einer Reise
  ...(m.trip ? { day: m.day, geo: m.lat === null ? null : { lat: m.lat, lon: m.lon, name: m.town, cc: m.cc } } : {}),
});
// Gäste sehen nur „wartet auf Freigabe“, den Grund erfährt allein die Verwaltung
const adminView = (m) => ({ ...view(m), sus: held(m) ? m.flag : 0 });
const open18 = (m) => m.status === 'ready' && m.approved && !m.hidden;
// Für alle sichtbar. Bilder ab 18 sehen nur Gäste, die ihr Alter bestätigt haben, nie Bildschirm, Film oder Fotobox.
const visible = (m) => open18(m) && !m.adult;
const seenBy = (m, g) => visible(m) || (open18(m) && g?.age >= 18);
const grownUp = (id) => get('SELECT age FROM guests WHERE id = ?', id)?.age >= 18;
const PUBLIC = "m.event_id = ? AND m.status = 'ready' AND m.approved = 1 AND m.hidden = 0 AND m.adult = 0";
const PUBLIC18 = PUBLIC.replace(' AND m.adult = 0', '');
const chState = (c, now = Date.now()) => (c.state !== 'active' ? c.state : c.starts > now ? 'planned' : c.ends && c.ends < now && !c.after ? 'closed' : 'active');
const chView = (c) => ({ id: c.id, title: c.title, info: c.info, points: c.points, bonus: c.bonus, state: chState(c), starts: c.starts, mins: c.mins, ends: c.ends, after: Boolean(c.after), secret: Boolean(c.secret), sort: c.sort });
/** Überraschungen verraten Gästen und Bildschirm vorher nur die Uhrzeit */
const veil = (c) => (c.secret && c.state === 'planned' ? { ...c, title: '', info: '' } : c);
const challenges = (ev, forAdmin) => all('SELECT * FROM challenges WHERE event_id = ? ORDER BY sort, id', ev.id).map(chView)
  .filter((c) => forAdmin || (c.state !== 'draft' && phase(ev) !== 'geplant')).map((c) => (forAdmin ? c : veil(c)));
/** Gehört dieser Gast zu einem Admin der Veranstaltung? Wer den Zugang verliert, verliert auch das Kennzeichen. */
const ADM = '(COALESCE(g.admin, -1) = 0 OR EXISTS (SELECT 1 FROM event_admins x WHERE x.event_id = g.event_id AND x.admin_id = g.admin))';
/** Ein Admin, der im selben Browser als Gast mitmacht, wird als Admin gekennzeichnet */
function markAdmin(req, id) {
  const a = adminId(req);
  if (a === null || !mayEvent(req, req.ev.id) || boxOf(req.ev)?.guest === id) return false;
  return run('UPDATE guests SET admin = ? WHERE id = ? AND admin IS NOT ?', a, id, a).changes > 0;
}
/* Rangliste und Bilderliste sind für alle gleich. Solange sich in der Datenbank nichts ändert, genügt eine Berechnung. */
const once = new Map();
function cached(key, make) {
  const v = get('SELECT total_changes() n').n, hit = once.get(key); if (hit?.v === v) return hit.x;
  const x = make(); if (once.size > 60) once.clear(); once.set(key, { v, x }); return x;
}
const ranking = (evId) => cached(`rang:${evId}`, () => rank(evId));
/** Das Alter der anderen geht Gäste und Bildschirme nichts an */
const plainRanking = (evId) => cached(`rangoffen:${evId}`, () => ranking(evId).map(({ age: _a, ageset: _b, ...r }) => r));
function rank(evId) {
  return all(`SELECT g.id, g.name, ${ADM} adm, g.age, g.ageset,
    COALESCE((SELECT SUM(c.points + (SELECT MAX(m.bonus) FROM media m WHERE m.challenge_id = c.id AND m.guest_id = g.id AND ${PUBLIC.replace('m.event_id = ? AND ', '')})) FROM challenges c WHERE c.event_id = g.event_id AND EXISTS (SELECT 1 FROM media m WHERE m.challenge_id = c.id AND m.guest_id = g.id AND ${PUBLIC.replace('m.event_id = ? AND ', '')})), 0) ch,
    (SELECT COUNT(*) FROM hearts h JOIN media m ON m.id = h.media_id WHERE m.guest_id = g.id AND h.guest_id != g.id AND ${PUBLIC.replace('m.event_id = ? AND ', '')}) hearts,
    (SELECT COUNT(*) FROM media m WHERE m.guest_id = g.id AND ${PUBLIC.replace('m.event_id = ? AND ', '')}) media,
    COALESCE((SELECT SUM(points) FROM awards WHERE guest_id = g.id), 0) extra
    FROM guests g WHERE g.event_id = ? AND g.id != ?`, evId, boxOf(evById(evId))?.guest ?? 0).map((r) => ({ ...r, points: Math.max(0, r.ch + r.hearts + r.extra) })).sort((a, b) => b.points - a.points || b.media - a.media || a.id - b.id);
}

/* ---------- Reise ---------- */
const mapKey = (ev) => sha(`karte:${ev.tv}`).slice(0, 24);
const trip = (ev) => (ev.trip ? { from: dayOf(ev.starts), to: dayOf(ev.ends), today: dayOf(Date.now()), notes: notes(ev.id), places: dayPlaces(ev.id), tiles: MAPS ? `/kachel/${mapKey(ev)}` : null, credit: CREDIT } : null);

/* ---------- Live-Meldungen ---------- */
const evById = (id) => get('SELECT * FROM events WHERE id = ?', id);
function pushMedia(id) {
  const m = get(`${MEDIA} WHERE m.id = ?`, id);
  if (!m) return;
  const v = view(m), knows = (c) => visible(m) || (c.role === 'guest' && open18(m) && grownUp(c.guest)) || c.role === 'admin' || (['guest', 'box'].includes(c.role) && c.guest === m.guest_id);
  send(m.event_id, 'media', v, (c) => c.role !== 'admin' && knows(c));
  send(m.event_id, 'media', adminView(m), (c) => c.role === 'admin');
  send(m.event_id, 'gone', { id }, (c) => !knows(c));
}
const later = new Map();
function pushRanking(evId) { // gebündelt, damit viele Herzen nicht viele Neuberechnungen auslösen
  if (later.has(evId)) return;
  later.set(evId, setTimeout(() => { later.delete(evId); send(evId, 'ranking', ranking(evId), (c) => c.role === 'admin'); send(evId, 'ranking', plainRanking(evId), (c) => c.role !== 'admin'); }, 1500));
}
function pushEvent(evId) {
  watchAccess();
  const ev = evById(evId);
  if (!ev) return;
  send(evId, 'event', publicEvent(ev), (c) => c.role === 'guest');
  send(evId, 'event', adminEvent(ev), (c) => c.role === 'admin');
  send(evId, 'event', { ...publicEvent(ev), settings: settingsOf(ev) }, (c) => c.role === 'tv' || c.role === 'show');
}
function pushChallenges(evId) {
  const ev = evById(evId);
  send(evId, 'challenges', challenges(ev, false), (c) => c.role !== 'admin');
  send(evId, 'challenges', challenges(ev, true), (c) => c.role === 'admin');
  pushRanking(evId);
}
setOnDone((id) => { pushMedia(id); if (get("SELECT 1 x FROM prints WHERE media_id = ? AND status = 'wait'", id)) work(); const m = get('SELECT event_id FROM media WHERE id = ?', id); if (m) pushRanking(m.event_id); });

// Nach Änderungen an Name oder Termin das Archiv nachziehen, sobald gerade nichts verarbeitet wird
const untidy = new Set();
function keepTidy(id) { if (id) untidy.add(id); if (working() || films.size) return; for (const x of untidy) { untidy.delete(x); try { tidy(x); } catch (e) { console.error('Archiv:', e.message); } } }
setOnIdle(() => keepTidy());
// Dasselbe Bild noch einmal, nur anders verpackt: das zweite verschwindet, wer es geschickt hat, erfährt es
setOnTwin(async (m, same) => {
  adopt(same, m.guest_id, m.challenge_id, m.bonus);
  await dropMedia(m);
  send(m.event_id, 'doppelt', {}, (c) => c.role === 'guest' && c.guest === m.guest_id);
});
/** Wer ein eigenes Bild für eine Challenge noch einmal schickt, bekommt sie für das vorhandene angerechnet */
function adopt(m, guestId, ch, bonus = 0) {
  if (!ch || m.guest_id !== guestId || m.challenge_id) return;
  run('UPDATE media SET challenge_id = ?, bonus = ? WHERE id = ?', ch, bonus, m.id); pushMedia(m.id); pushRanking(m.event_id);
}

async function dropMedia(m) {
  run('DELETE FROM media WHERE id = ?', m.id);
  await removeFiles(m);
  send(m.event_id, 'gone', { id: m.id });
  pushRanking(m.event_id);
}

/* ---------- Gäste ---------- */
/** Gast zu einem Schlüssel aus Cookie oder Link. Wer selbst Admin ist, hat je Gerät einen eigenen Schlüssel. */
function guestBy(t, evId) {
  const x = t ? sha(String(t)) : '', g = x && (get('SELECT * FROM guests WHERE hash = ?', x) || get('SELECT g.* FROM guest_keys k JOIN guests g ON g.id = k.guest_id WHERE k.hash = ?', x));
  return g && (evId === undefined || g.event_id === evId) ? g : undefined;
}
function event(req, _res, next) {
  const ev = get('SELECT * FROM events WHERE code = ?', String(req.params.code).toUpperCase().replace(/[^A-Z0-9]/g, ''));
  if (!ev) return next(new Err(404, 'Diese Veranstaltung gibt es nicht. Prüfe den Code auf der Einladung.'));
  req.ev = ev;
  // Die Fotobox hat ihr eigenes Cookie. So bleibt ein Handy Gast, auch wenn es zum Testen einmal Fotobox war, und umgekehrt.
  const own = (/^\/api\/e\/[^/]+\/box(\/|$)/.test(req.path) || req.query.box === '1') && guestBy(cookies(req)[`kb_${ev.code}`], ev.id);
  req.guest = own || guestBy(cookies(req)[`kr_${ev.code}`], ev.id);
  next();
}
function guest(req, _res, next) {
  if (!req.guest) return next(new Err(401, 'Bitte zuerst deinen Namen eintragen.'));
  if (expired(req.ev)) return next(new Err(410, 'Die Galerie ist geschlossen.'));
  if (!oldEnough(req)) return next(new Err(401, 'Bitte bestätige zuerst dein Alter.'));
  next();
}
// Hat ein Admin das Alter richtiggestellt, gilt das. Der Gast kann es dann nicht mehr selbst ändern.
const WRONG_AGE = 'Der Gastgeber hat dein Alter anders eingetragen. Sprich ihn an, wenn das nicht stimmt.';
const fixedAge = (req) => req.guest.ageset !== null && req.guest.ageset < req.ev.age;
const oldEnough = (req) => req.guest.age >= req.ev.age || boxOf(req.ev)?.guest === req.guest.id;
app.get('/api/e/:code', event, (req, res) => {
  const host = isAdmin(req) && mayEvent(req, req.ev.id), ev = publicEvent(req.ev), word = Boolean(req.ev.codeword) && !host;
  if (!req.guest) ev.film = null;
  if (word && !req.guest) { ev.place = ev.welcome = ''; ev.film = null; } // vor dem Codewort nur Name und Termin
  res.json({ event: ev, joined: Boolean(req.guest && oldEnough(req)), expired: expired(req.ev), word: word && !req.guest, name: req.guest?.name || (host && me(req)?.name) || undefined, self: (host && !req.ha && selfOf(req, req.ev)) || undefined });
});
app.post('/api/e/:code/join', event, (req, res) => {
  if (expired(req.ev)) throw new Err(410, 'Die Galerie ist geschlossen.');
  limit(`join:${req.ev.id}`, 60, 60e3);
  if (req.guest && fixedAge(req)) throw new Err(403, WRONG_AGE);
  if (req.ev.age && req.body?.age !== true && !(req.guest?.age >= req.ev.age)) throw new Err(403, `Diese Veranstaltung ist ab ${req.ev.age} Jahren. Bitte bestätige dein Alter.`);
  if (!req.guest && req.ev.codeword && !(isAdmin(req) && mayEvent(req, req.ev.id))) {
    const wrong = plainWord(req.body?.word) !== plainWord(req.ev.codeword), ip = ipOf(req);
    failing(`word:${req.ev.id}:${ip}`, 30, 10 * 60e3, wrong);
    failing(`word:${req.ev.id}`, 300, 60 * 60e3, wrong);
    if (wrong) throw new Err(403, 'Das Codewort stimmt nicht. Es steht auf deiner Einladung.', { word: true });
  }
  const name = str(req.body?.name, 30);
  if (!name) throw new Err(400, 'Wie heißt du?');
  if (get('SELECT COUNT(*) n FROM guests WHERE event_id = ?', req.ev.id).n >= 1000) throw new Err(403, 'Diese Veranstaltung ist voll.');
  const age = req.body?.age === true ? req.ev.age : 0;
  if (req.guest && fixedAge(req)) throw new Err(403, WRONG_AGE);
  if (req.guest) run('UPDATE guests SET name = ?, age = max(age, ?) WHERE id = ?', name, age, req.guest.id);
  else {
    if (get('SELECT 1 x FROM guests WHERE event_id = ? AND name = ? COLLATE NOCASE', req.ev.id, name)) throw new Err(409, `„${name}“ gibt es hier schon. Häng zum Beispiel den ersten Buchstaben deines Nachnamens an.`, { taken: true });
    const t = token();
    markAdmin(req, Number(run('INSERT INTO guests (event_id, name, hash, created, age) VALUES (?, ?, ?, ?, ?)', req.ev.id, name, sha(t), Date.now(), age).lastInsertRowid));
    setCookie(req, res, `kr_${req.ev.code}`, t, 400);
  }
  if (req.guest) keepTidy(req.ev.id);
  send(req.ev.id, 'guests', {}, (c) => c.role === 'admin');
  pushRanking(req.ev.id);
  res.json({ ok: true });
});
/* Admins feiern selbst mit: ein Tipp in der Verwaltung, auf jedem Gerät derselbe Gast, ohne Codewort */
const whoAmI = (req) => (req.ha ? `ha:${req.ha.id}` : String(adminId(req)));
const linked = (req, ev) => get('SELECT g.* FROM selbst s JOIN guests g ON g.id = s.guest_id WHERE s.who = ? AND s.event_id = ?', whoAmI(req), ev.id);
/** name: so bin ich hier dabei oder so heiße ich sonst, in: schon verknüpft */
function selfOf(req, ev) { const g = linked(req, ev), name = g?.name || kv(`name:${whoAmI(req)}`) || me(req)?.name || ''; return { in: g?.id || null, name, free: !g && Boolean(name) && !get('SELECT 1 x FROM guests WHERE event_id = ? AND name = ? COLLATE NOCASE', ev.id, name) }; }
app.post('/api/e/:code/selbst', event, (req, res) => {
  const { ev } = req; if (!isAdmin(req) || !mayEvent(req, ev.id)) throw new Err(403, 'Das geht nur in der Verwaltung.');
  if (expired(ev)) throw new Err(410, 'Die Galerie ist geschlossen.');
  const name = str(req.body?.name, 30), id = Number(req.body?.guest) || 0; let g = linked(req, ev);
  if (id) {
    g = get('SELECT * FROM guests WHERE id = ? AND event_id = ?', id, ev.id);
    // Ein Veranstaltungs-Admin darf sich nicht als ein anderer Admin ausgeben
    if (!g || boxOf(ev)?.guest === g.id || (!isBoss(req) && ((g.admin !== null && g.admin !== adminId(req)) || get('SELECT 1 x FROM selbst WHERE guest_id = ? AND who != ?', g.id, whoAmI(req))))) throw new Err(404, 'Diesen Gast gibt es nicht mehr.');
  } else if (name) {
    if (get('SELECT 1 x FROM guests WHERE event_id = ? AND name = ? COLLATE NOCASE', ev.id, name)) throw new Err(409, 'Diesen Namen gibt es hier schon. Bist du das, wähle ihn in der Liste aus.');
    if (get('SELECT COUNT(*) n FROM guests WHERE event_id = ?', ev.id).n >= 1000) throw new Err(403, 'Diese Veranstaltung ist voll.');
    g = get('SELECT * FROM guests WHERE id = ?', Number(run('INSERT INTO guests (event_id, name, hash, created, age) VALUES (?, ?, ?, ?, ?)', ev.id, name, sha(token()), Date.now(), ev.age).lastInsertRowid));
  }
  if (!g) throw new Err(400, 'Wie heißt du?');
  run('INSERT INTO selbst (who, event_id, guest_id) VALUES (?, ?, ?) ON CONFLICT (who, event_id) DO UPDATE SET guest_id = excluded.guest_id', whoAmI(req), ev.id, g.id);
  if (id || name) setKv(`name:${whoAmI(req)}`, g.name);
  if (g.ageset === null) run('UPDATE guests SET age = max(age, ?) WHERE id = ?', ev.age, g.id); markAdmin(req, g.id);
  let path = `/e/${ev.code}`;
  if (req.guest?.id !== g.id) {
    const t = token(); run('INSERT INTO guest_keys (hash, guest_id, created) VALUES (?, ?, ?)', sha(t), g.id, Date.now());
    run('DELETE FROM guest_keys WHERE guest_id = ? AND hash NOT IN (SELECT hash FROM guest_keys WHERE guest_id = ? ORDER BY created DESC LIMIT 20)', g.id, g.id);
    if (req.ha) path += `?g=${t}`; else setCookie(req, res, `kr_${ev.code}`, t, 400); // In Home Assistant liegt die Gäste-App unter einer anderen Adresse
  }
  send(ev.id, 'guests', {}, (c) => c.role === 'admin'); pushRanking(ev.id);
  res.set('Cache-Control', 'no-store').json({ path, name: g.name, id: g.id });
});
/* Wer seine Browserdaten gelöscht hat und keinen persönlichen Link mehr besitzt, bittet den Gastgeber um Wiederanmeldung */
const claims = new Map();
const HOLD_CLAIM = 2 * 3600e3;
const openClaims = (evId) => { for (const [k, c] of claims) if (c.at < Date.now() - HOLD_CLAIM) claims.delete(k); return [...claims.values()].filter((c) => c.ev === evId && c.state === 'offen').map(({ id, name, at, device }) => ({ id, name, at, device })); };
const pushClaims = (evId) => send(evId, 'wieder', openClaims(evId), (c) => c.role === 'admin');
app.post('/api/e/:code/claim', event, (req, res) => {
  if (expired(req.ev)) throw new Err(410, 'Die Galerie ist geschlossen.');
  const ip = ipOf(req);
  limit(`claim:${req.ev.id}:${ip}`, 6, 10 * 60e3); limit(`claim:${req.ev.id}`, 40, 60 * 60e3);
  if (req.ev.codeword) {
    const wrong = plainWord(req.body?.word) !== plainWord(req.ev.codeword);
    failing(`word:${req.ev.id}:${ip}`, 30, 10 * 60e3, wrong);
    if (wrong) throw new Err(403, 'Das Codewort stimmt nicht. Es steht auf deiner Einladung.', { word: true });
  }
  const g = get('SELECT id, name FROM guests WHERE event_id = ? AND name = ? COLLATE NOCASE', req.ev.id, str(req.body?.name, 30));
  if (!g || boxOf(req.ev)?.guest === g.id) throw new Err(404, 'Diesen Namen gibt es hier nicht.');
  openClaims(req.ev.id);
  for (const [k, c] of claims) if (c.guest === g.id && c.ip === ip) claims.delete(k);
  const key = token(), ua = req.get('user-agent') || '';
  claims.set(key, { id: token().slice(0, 12), ev: req.ev.id, guest: g.id, name: g.name, ip, at: Date.now(), state: 'offen', device: /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Browser' });
  pushClaims(req.ev.id);
  res.json({ key });
});
app.get('/api/e/:code/claim/:key', event, (req, res) => {
  const c = claims.get(req.params.key);
  if (!c || c.ev !== req.ev.id || c.at < Date.now() - HOLD_CLAIM) throw new Err(404, 'Die Anfrage ist abgelaufen. Bitte versuch es noch einmal.');
  if (c.state !== 'ja') return res.json({ state: c.state });
  claims.delete(req.params.key);
  const t = token();
  run('UPDATE guests SET hash = ? WHERE id = ?', sha(t), c.guest); run('DELETE FROM guest_keys WHERE guest_id = ?', c.guest);
  kick(req.ev.id, (x) => x.role === 'guest' && x.guest === c.guest);
  setCookie(req, res, `kr_${req.ev.code}`, t, 400);
  res.json({ state: 'ja' });
});
/** Die Liste für alle, dazu die eigenen Bilder, die noch niemand sonst sieht */
function mediaFor(evId, g) {
  const pub = g.age >= 18 ? PUBLIC18 : PUBLIC, list = cached(`bilder:${g.age >= 18}:${evId}`, () => all(`${MEDIA} WHERE ${pub} ORDER BY m.taken DESC`, evId).map(view));
  const own = all(`${MEDIA} WHERE m.event_id = ? AND m.guest_id = ? AND NOT (${pub}) ORDER BY m.taken DESC`, evId, g.id, evId).map(view);
  return own.length ? [...list, ...own].sort((a, b) => b.at - a.at) : list;
}
app.get('/api/e/:code/state', event, guest, (req, res) => {
  if (markAdmin(req, req.guest.id)) pushRanking(req.ev.id);
  const t = cookies(req)[`kr_${req.ev.code}`];
  setCookie(req, res, `kr_${req.ev.code}`, t, 400); // bei jedem Besuch verlängern
  res.json({
    now: Date.now(), event: publicEvent(req.ev), trip: trip(req.ev), me: { id: req.guest.id, name: req.guest.name, age: req.guest.age, manage: get(`SELECT 1 x FROM guests g WHERE g.id = ? AND ${ADM}`, req.guest.id) ? req.ev.id : null },
    adult: req.guest.age >= 18 ? 0 : get('SELECT COUNT(*) n FROM media m WHERE m.event_id = ? AND m.guest_id != ? AND m.status = \'ready\' AND m.approved = 1 AND m.hidden = 0 AND m.adult = 1', req.ev.id, req.guest.id).n, link: `${base(req)}/g/${req.ev.code}/${t}`, zip: zipKey(req.guest), weg: wayOf(req), pushKey: pushKey(),
    media: mediaFor(req.ev.id, req.guest),
    hearts: all('SELECT media_id id FROM hearts WHERE guest_id = ?', req.guest.id).map((r) => r.id),
    challenges: challenges(req.ev), ranking: plainRanking(req.ev.id), maxSize: MAX_UPLOAD,
  });
});
app.post('/api/e/:code/push', event, guest, async (req, res) => {
  limit(`push:${req.guest.id}`, 30, 3600e3); const neu = !get('SELECT 1 x FROM push WHERE guest_id = ? AND endpoint = ?', req.guest.id, String(req.body?.sub?.endpoint || ''));
  if (!subscribePush(req.guest.id, req.body)) throw new Err(400, 'Dieser Browser wird für Meldungen nicht unterstützt.');
  res.json({ ok: true }); if (neu) notify(req.ev, '', (l) => ({ title: req.ev.name, body: say(l, 'Geklappt. So melden wir uns bei dir.'), tag: 'hallo' }), { only: (s) => s.guest_id === req.guest.id && s.endpoint === new URL(req.body.sub.endpoint).href });
});
app.post('/api/e/:code/push/aus', event, guest, (req, res) => { unsubscribePush(req.guest.id, req.body?.endpoint); res.json({ ok: true }); });
/* Meldungen an die Gäste, jeweils in ihrer Sprache */
const say = (l, k, ...v) => (l === 'de' ? k : (l !== 'en' && LANGS.includes(l) && words(l)[k]) || english[k] || k).replace(/\{(\d)\}/g, (_, i) => v[i]);
const pushTask = (c, soon) => { const ev = evById(c.event_id); if (!ev || phase(ev) === 'vorbei') return; const mins = Math.max(1, Math.round((c.ends - Math.max(Date.now(), c.starts || 0)) / 6e4)), hide = soon && c.secret; notify(ev, 'aufgaben', (l) => (soon ? { title: say(l, 'In 5 Minuten geht es los'), body: hide ? say(l, 'Eine geheime Aufgabe wartet auf dich.') : c.title, tag: `aufgabe-${c.id}` } : { title: say(l, 'Jetzt knipsen: {0}', c.title), body: say(l, 'Noch {0} Minuten, {1} Punkte.', mins, c.points + (c.bonus || 0)), tag: `aufgabe-${c.id}` }), { ttl: soon ? 300 : mins * 60 }); };
app.post('/api/e/:code/age', event, guest, (req, res) => { if (req.body?.ok !== true) throw new Err(400, 'Bitte bestätige dein Alter.'); if (req.guest.ageset !== null && req.guest.ageset < 18) throw new Err(403, WRONG_AGE); run('UPDATE guests SET age = 18 WHERE id = ?', req.guest.id); res.json({ ok: true }); });
app.get('/api/e/:code/live', event, guest, (req, res) => subscribe(req.ev.id, req, res, { role: 'guest', guest: req.guest.id, ...from(req) }));
// Persönlicher Link: auf einem anderen Gerät als derselbe Gast weitermachen
app.get('/g/:code/:token', event, (req, res) => {
  const g = guestBy(req.params.token, req.ev.id);
  if (g) setCookie(req, res, `kr_${req.ev.code}`, req.params.token, 400);
  res.redirect(`/e/${req.ev.code}`);
});

/* ---------- Hochladen in Stücken, fortsetzbar ---------- */
const CHUNK = 8 * 1024 * 1024;
const locks = new Set();
const upFile = (id) => path.join(TMP, id);
const sizeOf = async (f) => (await fsp.stat(f).catch(() => ({ size: 0 }))).size;
const isDay = (d) => /^\d{4}-\d\d-\d\d$/.test(d || '') && Number.isFinite(Date.parse(d));
/** Belegter Platz einer Veranstaltung: Originale und laufende Uploads */
const used = (id) => get('SELECT (SELECT COALESCE(SUM(size), 0) FROM media WHERE event_id = ?1) + (SELECT COALESCE(SUM(size), 0) FROM uploads WHERE event_id = ?1) n', id).n;
function chosen(req) {
  if (!req.body?.challenge) return { ch: null, late: false, bonus: 0 };
  const c = get('SELECT * FROM challenges WHERE id = ? AND event_id = ?', Number(req.body.challenge), req.ev.id);
  // Eine Minute Nachlauf für alle, die im letzten Moment auf „teilen“ tippen
  const now = Date.now(), timed = Boolean(c?.ends) && c.ends + 60e3 > now;
  const ok = c && c.state === 'active' && phase(req.ev) !== 'geplant' && !(c.starts > now) && (!c.ends || timed || c.after);
  return { ch: ok ? c.id : null, late: !ok, bonus: ok && timed ? c.bonus : 0 };
}
app.post('/api/e/:code/upload', event, guest, async (req, res) => {
  if (req.ev.paused) throw new Err(423, 'Gerade ist eine kurze Pause. Gleich geht es weiter.');
  if (!uploadsOpen(req.ev)) throw new Err(403, 'Hochladen ist für diese Veranstaltung gerade nicht möglich.');
  const size = Math.floor(Number(req.body?.size));
  if (!(size > 0)) throw new Err(400, 'Die Datei ist leer.');
  if (size > MAX_UPLOAD) throw new Err(413, `Die Datei ist zu groß. Erlaubt sind ${Math.round(MAX_UPLOAD / 1024 ** 2)} MB.`);
  // Kennt das Handy die Prüfsumme schon, muss ein doppeltes Bild gar nicht erst übertragen werden
  const same = /^[0-9a-f]{64}$/.test(req.body.hash || '') && twin(req.ev.id, 'hash', req.body.hash);
  if (same) return res.json({ dup: true, own: same.guest_id === req.guest.id ? same.id : null });
  const disk = await fsp.statfs(TMP);
  if (disk.bavail * disk.bsize - size * 2 < MIN_FREE) throw new Err(507, 'Der Speicher ist voll. Sag bitte dem Gastgeber Bescheid.');
  const { ev } = req;
  if (ev.quota_gb && used(ev.id) + size > ev.quota_gb * 1024 ** 3) throw new Err(507, 'Das Speicherlimit dieser Veranstaltung ist erreicht. Sag bitte dem Gastgeber Bescheid.');
  if (ev.guest_max && boxOf(ev)?.guest !== req.guest.id && get('SELECT (SELECT COUNT(*) FROM media WHERE guest_id = ?1) + (SELECT COUNT(*) FROM uploads WHERE guest_id = ?1) n', req.guest.id).n >= ev.guest_max) throw new Err(429, 'Du hast schon so viele Bilder geteilt, wie der Gastgeber erlaubt.');
  if (get('SELECT COUNT(*) n FROM uploads WHERE guest_id = ?', req.guest.id).n >= 300) throw new Err(429, 'Zu viele offene Uploads.');
  const { ch, late, bonus } = chosen(req);
  const id = token();
  run('INSERT INTO uploads (id, event_id, guest_id, challenge_id, bonus, caption, size, taken, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', id, req.ev.id, req.guest.id, ch, bonus, str(req.body.caption, 140), size,
    clamp(req.body.taken, 0, Date.now(), Date.now()), Date.now());
  await fsp.writeFile(upFile(id), '');
  res.json({ id, chunk: CHUNK, late });
});
const upload = (req, _res, next) => {
  req.up = get('SELECT * FROM uploads WHERE id = ? AND guest_id = ?', req.params.id, req.guest.id);
  next(req.up ? undefined : new Err(404, 'Upload nicht gefunden'));
};
// Bildtext und Challenge stehen erst fest, wenn der Gast „teilen“ tippt. Bis dahin lädt das Handy schon einmal vor.
app.patch('/api/e/:code/upload/:id', event, guest, upload, (req, res) => {
  const { ch, late, bonus } = chosen(req);
  run('UPDATE uploads SET caption = ?, challenge_id = ?, bonus = ?, day = ? WHERE id = ?', str(req.body?.caption, 140), ch, bonus, isDay(req.body?.day) ? req.body.day : null, req.up.id);
  res.json({ late });
});
app.post('/api/e/:code/media/:id/challenge', event, guest, (req, res) => {
  const m = get('SELECT * FROM media WHERE id = ? AND guest_id = ?', req.params.id, req.guest.id), { ch, late, bonus } = chosen(req);
  if (!m) throw new Err(404, 'Das Bild gibt es nicht mehr.');
  adopt(m, req.guest.id, ch, bonus);
  res.json({ late });
});
app.get('/api/e/:code/upload/:id', event, guest, upload, async (req, res) => res.json({ offset: await sizeOf(upFile(req.up.id)) }));
app.put('/api/e/:code/upload/:id', event, guest, upload, async (req, res) => {
  const { up } = req, f = upFile(up.id);
  if (locks.has(up.id)) throw new Err(423, 'Moment noch');
  locks.add(up.id);
  try {
    const at = await sizeOf(f);
    if (Number(req.query.offset) !== at) throw new Err(409, 'Falsche Position', { offset: at });
    let n = 0;
    const guard = new Transform({ transform(b, _e, cb) { n += b.length; cb(n > CHUNK || at + n > up.size ? new Err(413, 'Zu viele Daten') : null, b); } });
    await pipeline(req, guard, fs.createWriteStream(f, { flags: 'a' }));
    const offset = at + n;
    if (offset < up.size) return res.json({ offset });
    const kind = await sniff(f);
    if (!kind) {
      run('DELETE FROM uploads WHERE id = ?', up.id);
      await fsp.rm(f, { force: true });
      throw new Err(415, 'Dieses Dateiformat geht leider nicht. Bitte nur Fotos und Videos.');
    }
    const hash = await hashFile(f), taken = await takenAt(f, kind.type, kind.ext, up.taken, Date.now()), geo = await locate(f, kind.type, kind.ext);
    const same = twin(up.event_id, 'hash', hash);
    if (same) {
      run('DELETE FROM uploads WHERE id = ?', up.id);
      await fsp.rm(f, { force: true });
      adopt(same, up.guest_id, up.challenge_id, up.bonus);
      return res.json({ offset, done: true, dup: true, id: same.guest_id === up.guest_id ? same.id : null });
    }
    // Ab hier ohne Unterbrechung, damit kein Umbenennen dazwischenkommt
    const ev = evById(up.event_id);
    const m = { id: token(), event_id: up.event_id, type: kind.type, ext: kind.ext, taken };
    m.file = niceName(ev, m, get('SELECT name FROM guests WHERE id = ?', up.guest_id).name, m.ext);
    ensureDirs(ev);
    fs.renameSync(f, fileOf(m, 'orig'));
    durable(() => {
      run(`INSERT INTO media (id, event_id, guest_id, challenge_id, bonus, type, ext, size, caption, approved, taken, created, file, dated, hash) VALUES (?, ?, ?, (SELECT id FROM challenges WHERE id = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        m.id, up.event_id, up.guest_id, up.challenge_id, up.bonus, kind.type, kind.ext, up.size, up.caption, ev.moderation ? 0 : 1, taken, Date.now(), m.file, hash);
      run('DELETE FROM uploads WHERE id = ?', up.id);
    });
    setGeo(m.id, { ...geo, day: geo.day || up.day }, taken);
    pushMedia(m.id);
    enqueue(m);
    const b = boxOf(ev);
    if (kind.type === 'photo' && b?.guest === up.guest_id && b.print === 'auto' && printInfo(ev).on && printInfo(ev).left) enqueuePrint(ev.id, m.id);
    res.json({ offset, done: true, id: m.id });
  } finally { locks.delete(up.id); }
});
app.delete('/api/e/:code/upload/:id', event, guest, upload, async (req, res) => {
  if (locks.has(req.up.id)) throw new Err(423, 'Moment noch');
  run('DELETE FROM uploads WHERE id = ?', req.up.id);
  await fsp.rm(upFile(req.up.id), { force: true });
  res.json({ ok: true });
});
async function sweep() {
  for (const u of all('SELECT id FROM uploads WHERE created < ?', Date.now() - DAY)) if (!locks.has(u.id)) run('DELETE FROM uploads WHERE id = ?', u.id);
  // Der Ordner der Übertragungen räumt sich selbst auf. Sein Datum sagt nichts darüber, ob gerade gesendet wird.
  for (const f of await fsp.readdir(TMP)) if (f !== 'strom' && !get('SELECT 1 x FROM uploads WHERE id = ?', f) && !locks.has(f)) {
    try { if ((await fsp.stat(upFile(f))).mtimeMs < Date.now() - 3600e3) await fsp.rm(upFile(f), { recursive: true, force: true }); } catch (e) { if (e.code !== 'ENOENT') console.error('Aufräumen:', e.message); }
  }
}

app.post('/api/e/:code/media/:id/heart', event, guest, (req, res) => {
  const m = get('SELECT * FROM media WHERE event_id = ? AND id = ?', req.ev.id, req.params.id);
  if (!m || !seenBy(m, req.guest)) throw new Err(404, 'Das Bild gibt es nicht mehr.');
  if (req.body?.on) run('INSERT OR IGNORE INTO hearts VALUES (?, ?)', m.id, req.guest.id);
  else run('DELETE FROM hearts WHERE media_id = ? AND guest_id = ?', m.id, req.guest.id);
  const { n } = get('SELECT COUNT(*) n FROM hearts WHERE media_id = ?', m.id);
  send(req.ev.id, 'hearts', { id: m.id, hearts: n });
  pushRanking(req.ev.id);
  res.json({ hearts: n });
});
app.patch('/api/e/:code/media/:id', event, guest, (req, res) => {
  const m = get('SELECT * FROM media WHERE id = ? AND guest_id = ?', req.params.id, req.guest.id);
  if (!m) throw new Err(404, 'Das Bild gibt es nicht mehr.');
  run('UPDATE media SET caption = ?, approved = ? WHERE id = ?', str(req.body?.caption, 140), req.ev.moderation ? 0 : m.approved, m.id);
  pushMedia(m.id);
  res.json({ ok: true });
});
app.delete('/api/e/:code/media/:id', event, guest, async (req, res) => {
  const m = get('SELECT * FROM media WHERE id = ? AND guest_id = ?', req.params.id, req.guest.id);
  if (!m) throw new Err(404, 'Das Bild gibt es nicht mehr.');
  await dropMedia(m);
  res.json({ ok: true });
});

/* ---------- Dateien ----------
   Bilder bekommt nur, wer dazugehört: Gast, Admin oder verbundener Bildschirm, erkannt am Cookie.
   Wo keine Cookies ankommen (ein Apple TV ruft ein Video selbst ab), gilt eine Unterschrift für höchstens zwei Tage. */
const member = (req, ev, me) => Boolean(me) || cookies(req)[`kt_${ev.code}`] === ev.tv;
app.get('/m/:id/:kind', (req, res) => {
  const { id, kind } = req.params;
  const m = get('SELECT m.*, g.name FROM media m JOIN guests g ON g.id = m.guest_id WHERE m.id = ?', id);
  if (!m || !['thumb', 'web', 'poster', 'orig'].includes(kind)) throw new Err(404, 'Nicht gefunden');
  const ev = evById(m.event_id), t = cookies(req)[`kr_${ev.code}`];
  const me = guestBy(t, ev.id); req.guest = me; const own = () => me?.id === m.guest_id;
  const host = mayEvent(req, ev.id);
  if (!host && !member(req, ev, me) && !(kind !== 'orig' && signed(m.id, req.query.s))) throw new Err(404, 'Nicht gefunden');
  if ((expired(ev) && !host) || ((kind === 'orig' || !seenBy(m, me)) && !host && !own())) throw new Err(404, 'Nicht gefunden');
  if (kind === 'orig') res.attachment(niceName(ev, m, m.name, m.ext));
  else if (req.query.dl) res.attachment(niceName(ev, m, m.name, m.type === 'video' ? 'mp4' : 'jpg'));
  else res.type(kind === 'web' && m.type === 'video' ? 'mp4' : 'jpg');
  sendFile(res, fileOf(m, kind), visible(m) ? 'private, max-age=86400' : 'private, no-store');
});
const sendFile = (res, file, cache) => res.sendFile(file, { cacheControl: false, headers: { 'Cache-Control': cache }, dotfiles: 'allow' }, (e) => { if (e && !res.headersSent) res.status(e.status === 416 ? 416 : 404).end(); });
/* ---------- Slideshow als Videostrom, für AirPlay ohne Spiegeln ---------- */
const speech = new Map(); // Sprache der Textkarten, wie beim Admin, der den Strom gestartet hat
function program(ev) {
  const now = evById(ev.id), opt = settingsOf(now), d = speech.get(ev.id) || {}, t = (k, ...v) => (d[k] ?? k).replace(/\{(\d)\}/g, (_, i) => v[i]), clock = (x) => new Date(x).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: process.env.TZ || 'Europe/Berlin' });
  let media = all(`${MEDIA} WHERE ${PUBLIC} ORDER BY m.taken`, ev.id); if (now.stack) media = bestOf(media);
  media = media.filter((m) => (opt.videos || m.type === 'photo') && (!opt.onlyFav || m.fav));
  const cards = [], rang = ranking(ev.id).filter((r) => r.points > 0).slice(0, 5), url = `${speech.get(`${ev.id}:url`) || PUBLIC_URL}/e/${now.code}`;
  if (now.paused) return { board: () => null, opt, media: [], cards: [], color: COLORS[now.color] || COLORS.gelb, empty: { title: t('Kurze Pause'), rows: [t('Gleich geht es weiter.')] }, now: null };
  if (opt.qr && url.startsWith('http')) cards.push({ title: t('Mach mit!'), rows: [t('Scanne den Code und knipse los.')], qr: url });
  if (opt.ranking && rang.length) cards.push({ title: t('Rangliste'), rows: rang.map((r, i) => `${i + 1}.  ${r.name}, ${r.points} ${t('Punkte')}`) });
  const c = opt.takeover && challenges(now, false).find((x) => x.starts && x.starts <= Date.now() && x.ends + opt.score * 1000 > Date.now()), over = c && c.ends < Date.now(), pics = c ? media.filter((m) => m.challenge_id === c.id) : [];
  const list = challenges(now, false);
  const board = (kind, id) => {
    if (kind === 'ranking') return { title: t('Rangliste'), rows: rang.length ? rang.map((r, i) => `${i + 1}.  ${r.name}, ${r.points} ${t('Punkte')}`) : [t('Noch keine Punkte.')] };
    if (kind === 'challenges') { const l = list.filter((x) => x.state === 'active').slice(0, 5); return { title: t('Challenges'), rows: l.length ? l.map((x) => `${x.title}, ${x.points} ${t('Punkte')}`) : [t('Gerade läuft keine Challenge.')] }; }
    const x = list.find((y) => String(y.id) === String(id)); if (!x) return null; const names = [...new Set(media.filter((m) => m.challenge_id === x.id).sort((a, b) => a.created - b.created).map((m) => m.name))].slice(0, 5);
    return { small: t('Ergebnis'), title: x.title, rows: names.length ? names.map((n, i) => `${i + 1}.  ${n}`) : [t('Noch keine Bilder.')] };
  };
  return { board, opt, media, cards, color: COLORS[now.color] || COLORS.gelb, empty: { title: now.name, rows: [t('Noch keine Bilder.')], qr: url.startsWith('http') ? url : null },
    now: c ? { small: over ? t('Ergebnis') : t('Bis {0} Uhr', clock(c.ends)), title: c.title, rows: over ? [...new Set(pics.map((m) => m.name))].slice(0, 5) : [c.info].filter(Boolean), media: pics } : null };
}
app.post('/api/admin/events/:eid/strom', (req, res) => {
  const { ev } = req, l = DICT.has(String(req.body?.lang)) ? String(req.body.lang) : 'de';
  speech.set(ev.id, l === 'de' ? {} : { ...english, ...words(l) }); speech.set(`${ev.id}:url`, base(req));
  res.json({ path: `/strom/${ev.tv}/index.m3u8`, on: streaming(ev.id) });
});
// Der Bildschirm schickt keine Cookies mit. Zugang gibt der geheime Teil der Adresse, „Alle Bildschirme trennen“ macht ihn ungültig.
app.get(['/strom/:tv/:file', '/strom/:tv/geraet/:dev/:file'], async (req, res) => {
  const ev = get('SELECT * FROM events WHERE tv = ?', String(req.params.tv)), f = req.params.file, n = f.match(/^(\d{1,8})\.ts$/);
  if (!ev) throw new Err(404, 'Nicht gefunden');
  res.set('Access-Control-Allow-Origin', '*').set('Cross-Origin-Resource-Policy', 'cross-origin'); // Chromecast lädt den Strom aus einer fremden Seite heraus
  if (req.params.dev) schirm.fetched(req.params.dev, Boolean(n));
  if (req.params.dev) { const k = n ? 'Stück' : f; schirm.trace(req.params.dev, k, `${req.method} ${k} ${String(req.get('user-agent') || '').slice(0, 60)}${req.get('range') ? ` ${req.get('range')}` : ''}`, res); }
  if (n) { const p = piece(ev.id, Number(n[1])); if (!p || !fs.existsSync(p)) throw new Err(404, 'Nicht gefunden'); if (req.params.dev) { const t = performance.now(), size = fs.statSync(p).size; res.on('finish', () => schirm.speed(req.params.dev, size, performance.now() - t)); } return res.type('video/mp2t').set('Cache-Control', 'private, max-age=60').sendFile(p, { cacheControl: false }); }
  if (req.params.dev && /^film-\d{1,6}\.mp4$/.test(f)) { const p = reelFile(req.params.dev, f); if (!p || !fs.existsSync(p)) throw new Err(404, 'Nicht gefunden'); schirm.fetched(req.params.dev, true); return res.type('video/mp4').set('Cache-Control', 'no-store').sendFile(p, { cacheControl: false }); }
  if (f === 'live.mp4') return endless(ev.id, () => program(ev), req, res, () => req.params.dev && schirm.fetched(req.params.dev, true));
  res.set('Cache-Control', 'no-store').type('application/vnd.apple.mpegurl');
  if (f === 'index.m3u8') return res.send(MASTER);
  if (f === 'seite') { res.removeHeader('Content-Type'); return page('strom.html')(req, res); }
  if (f !== 'bild.m3u8') throw new Err(404, 'Nicht gefunden');
  try { res.send(await playlist(ev.id, () => program(ev))); } catch (e) { throw new Err(503, e.message === 'voll' ? 'Es laufen schon zwei Übertragungen.' : 'Die Übertragung startet noch.'); }
});
app.get('/film/:file', (req, res) => {
  const id = req.params.file.replace(/\.mp4$/, '');
  const ev = get("SELECT * FROM events WHERE json_extract(film, '$.id') = ?", id);
  const t = ev && cookies(req)[`kr_${ev.code}`], me = guestBy(t, ev.id);
  if (!ev || (!mayEvent(req, ev.id) && (expired(ev) || !(signed(id, req.query.s) || (ev.film_public && member(req, ev, me)))))) throw new Err(404, 'Nicht gefunden');
  if (req.query.dl) res.attachment(path.basename(filmFile(ev)));
  sendFile(res, filmFile(ev), 'private, max-age=3600');
});
function zip(res, ev, list, kind) {
  res.attachment(`${prefix(ev)}.zip`);
  const z = new ZipArchive({ store: true, forceZip64: true });
  z.on('warning', (e) => console.error('ZIP:', e.message));
  z.on('error', (e) => { console.error('ZIP:', e.message); res.destroy(); });
  res.on('close', () => z.abort());
  z.pipe(res);
  list.forEach((m) => {
    const f = fileOf(m, kind);
    if (fs.existsSync(f)) z.file(f, { name: `${prefix(ev)}/${m.type === 'video' ? 'Videos' : 'Fotos'}/${niceName(ev, m, m.name, path.extname(f).slice(1))}`, date: new Date(m.taken) });
  });
  z.finalize();
}
// Der ZIP-Schlüssel gilt nur für den Download. In der installierten App öffnet er sich in einem Browser ohne Anmeldung.
const zipKey = (g) => sha(`zip:${g.hash}`).slice(0, 40);
const byKey = (req, _res, next) => { if (!req.guest && req.query.k) req.guest = all('SELECT * FROM guests WHERE event_id = ?', req.ev.id).find((g) => zipKey(g) === req.query.k); next(); };
// Eine Auswahl wird vorgemerkt und über eine kurze Adresse abgeholt
const picks = new Map();
function remember(req, res) {
  const ids = (Array.isArray(req.body?.ids) ? req.body.ids : []).slice(0, 5000).map(String);
  if (!ids.length) throw new Err(400, 'Es ist nichts ausgewählt.');
  for (const [k, p] of picks) if (p.at < Date.now() - 3600e3) picks.delete(k);
  if (picks.size > 500) picks.delete(picks.keys().next().value);
  const sel = token();
  picks.set(sel, { at: Date.now(), ev: req.ev.id, ids: new Set(ids) });
  res.json({ sel });
}
function picked(req) {
  const p = picks.get(String(req.query.sel));
  if (!p || p.ev !== req.ev.id) throw new Err(404, 'Diese Auswahl ist abgelaufen. Bitte wähle die Bilder noch einmal aus.');
  return (m) => p.ids.has(m.id);
}
app.post('/api/e/:code/pick', event, guest, (req, res) => { limit(`pick:${req.guest.id}`, 30, 60e3); remember(req, res); });
app.get('/api/e/:code/zip', event, byKey, guest, (req, res) => {
  if (req.query.sel) {
    const ok = picked(req);
    return zip(res, req.ev, all(`${MEDIA} WHERE m.event_id = ? AND m.status = 'ready' ORDER BY m.taken`, req.ev.id).filter((m) => ok(m) && (m.guest_id === req.guest.id || (seenBy(m, req.guest) && req.ev.download))), 'web');
  }
  const mine = Boolean(req.query.mine);
  if (!mine && !req.ev.download) throw new Err(403, 'Der Gastgeber hat den Download ausgeschaltet.');
  zip(res, req.ev, all(`${MEDIA} WHERE ${PUBLIC} ${mine ? `AND m.guest_id = ${req.guest.id}` : ''} ORDER BY m.taken`, req.ev.id), 'web');
});

/* ---------- Bildschirm ---------- */
const pairs = new Map();
app.post('/api/tv/pair', (req, res) => {
  limit('pair', 60, 60e3);
  for (const [k, p] of pairs) if (p.at < Date.now() - 30 * 60e3) pairs.delete(k);
  let c; do c = String(crypto.randomInt(1e4, 1e5)); while (pairs.has(c));
  const p = { at: Date.now(), poll: token(), tv: null, id: token(), ...from(req), seen: Date.now() };
  pairs.set(c, p);
  // Frischer Server ohne Passwort: Der Bildschirm sagt, wo es losgeht
  res.json({ code: c, poll: p.poll, first: !ADMIN_PASSWORD && !storedPw() && !ha.HA ? process.env.HEIM_ADRESSE || '' : '' });
});
app.get('/api/tv/pair/:poll', (req, res) => {
  const e = [...pairs].find(([, p]) => p.poll === req.params.poll);
  if (!e) throw new Err(404, 'Abgelaufen');
  e[1].seen = Date.now();
  if (e[1].tv) pairs.delete(e[0]);
  res.json({ tv: e[1].tv });
});
const tv = (req, _res, next) => { req.ev = get('SELECT * FROM events WHERE tv = ?', req.params.token); next(req.ev ? undefined : new Err(404, 'Diese Slideshow gibt es nicht mehr.')); };
const showState = async (req, res) => {
  const join = `${base(req)}/e/${req.ev.code}`;
  if (req.params.token) setCookie(req, res, `kt_${req.ev.code}`, req.ev.tv, 400); // damit der Bildschirm die Bilder laden darf
  res.json({
    now: Date.now(), event: { ...publicEvent(req.ev), settings: settingsOf(req.ev) }, trip: trip(req.ev), join, qr: await qr(join),
    media: all(`${MEDIA} WHERE ${PUBLIC} ORDER BY m.taken`, req.ev.id).map(view), challenges: challenges(req.ev), ranking: plainRanking(req.ev.id), playing: nowPlaying(req.ev.id),
  });
};
app.get('/api/tv/:token/state', tv, showState);
app.get('/api/tv/:token/live', tv, (req, res) => subscribe(req.ev.id, req, res, { role: 'tv', ...from(req) }));
app.post('/api/tv/:token/now', tv, (req, res) => {
  const b = req.body || {};
  report(req.ev.id, str(b.by, 40), {
    ids: (Array.isArray(b.ids) ? b.ids : []).slice(0, 4).map((x) => str(x, 40)), card: ['ranking', 'fleiss', 'tasks', 'wait', 'arena'].includes(b.card) ? b.card : null,
    secs: clamp(b.secs, 1, 700, 10), paused: Boolean(b.paused),
  });
  res.json({ ok: true });
});
// Dieselbe Slideshow für angemeldete Gäste, ohne den Bildschirm-Schlüssel herauszugeben
app.get('/api/e/:code/show/state', event, guest, showState);
app.get('/api/e/:code/show/live', event, guest, (req, res) => subscribe(req.ev.id, req, res, { role: 'show', guest: req.guest.id, ...from(req) }));
const qr = (text) => QRCode.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1b1f3b', light: '#0000' } }).then((s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`);

/* ---------- Fotobox ---------- */
// Die Fotobox ist ein eigener Gast mit eigenem Schlüssel. Sie kann Bilder aufnehmen und drucken, aber nichts verwalten.
const FRAMES = ['farbe', 'sofort', 'film', 'gold', 'konfetti', 'herzen', 'schnee', 'ohne'], FILTERS = ['original', 'sw', 'warm', 'kuehl', 'knallig', 'retro', 'sepia'];
// frame und filter: womit es losgeht. frames und filters: was die Gäste zur Wahl haben, bei nur einem ist es fest vorgegeben.
const BOX = { mode: 'beide', frame: 'farbe', frames: FRAMES, filter: 'original', filters: FILTERS, secs: 3, cam: 'vorn', print: 'knopf', max: 36, fit: 'voll' };
/** Bis 2.7 gab es nur einen Rahmen, an oder aus. So eingerichtete Fotoboxen behalten ihr Aussehen. */
const OWNFRAMES = [...FRAMES, 'eigen'];
const boxNow = (b) => (Array.isArray(b.frames) ? b : { ...b, frame: b.frame === false ? 'ohne' : 'farbe', frames: [b.frame === false ? 'ohne' : 'farbe'], filter: 'original', filters: ['original'] });
const boxOf = (ev) => (ev?.box ? { ...BOX, ...boxNow(JSON.parse(ev.box)) } : null);
const saveBox = (ev, b) => run('UPDATE events SET box = ? WHERE id = ?', JSON.stringify(b), ev.id);
const pin = () => String(crypto.randomInt(1e5, 1e6));
/** Legt Zugang und Gast an, falls noch nicht da oder vom Gastgeber entfernt */
function ensureBox(ev) {
  const b = boxOf(evById(ev.id)) || { ...BOX };
  if (b.key && get('SELECT 1 x FROM guests WHERE id = ? AND event_id = ?', b.guest, ev.id)) return b;
  Object.assign(b, { pin: b.pin || pin(), key: token() });
  let name = 'Fotobox'; for (let i = 2; get('SELECT 1 x FROM guests WHERE event_id = ? AND name = ? COLLATE NOCASE', ev.id, name); i++) name = `Fotobox ${i}`;
  b.guest = Number(run('INSERT INTO guests (event_id, name, hash, created) VALUES (?, ?, ?, ?)', ev.id, name, sha(b.key), Date.now()).lastInsertRowid);
  saveBox(ev, b);
  return b;
}
const released = new Map(); // von der Verwaltung getrennte Fotoboxen
app.post('/api/box/login', (req, res) => {
  const ev = get('SELECT * FROM events WHERE code = ?', String(req.body?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')), b = ev && boxOf(ev);
  const wrong = !b?.key || !same(String(req.body?.pin || '').replace(/\D/g, ''), b.pin);
  failing(`box:${ipOf(req)}`, 10, 10 * 60e3, wrong);
  failing(`box:${ev?.id || 0}`, 60, 60 * 60e3, wrong);
  if (wrong) throw new Err(403, 'Code oder PIN stimmt nicht. Beides steht in der Verwaltung unter „Fotobox“.');
  const f = ensureBox(ev);
  setCookie(req, res, `kb_${ev.code}`, f.key, 400);
  res.json({ code: ev.code });
});
app.get('/box/:code/:key', event, (req, res) => {
  const b = boxOf(req.ev);
  if (!b?.key || !same(req.params.key, b.key)) return res.redirect('/box');
  setCookie(req, res, `kb_${req.ev.code}`, b.key, 400);
  res.redirect(`/e/${req.ev.code}/box`);
});
const box = (req, _res, next) => { req.box = boxOf(req.ev); next(req.guest && req.guest.id === req.box?.guest ? undefined : new Err(401, 'Bitte melde die Fotobox an.')); };
const printInfo = (ev) => { const b = boxOf(ev) || BOX, l = get("SELECT COUNT(*) n FROM prints WHERE event_id = ? AND status IN ('wait', 'printing')", ev.id).n; return { on: Boolean(printerConfig()) && b.print !== 'aus', left: Math.max(0, b.max - printed(ev.id)), queue: l, hint: l ? printerHint() : null }; };
app.get('/api/e/:code/box/rahmen/:kind', event, box, (req, res) => { if (!['rahmenq', 'rahmenh'].includes(req.params.kind)) throw new Err(404, 'Nicht gefunden'); sendFile(res, path.join(internDir(req.ev.id), `${req.params.kind}.png`), 'private, max-age=86400'); });
app.get('/api/e/:code/box', event, box, async (req, res) => {
  const { pin: _p, key: _k, guest: _g, ...b } = req.box;
  setCookie(req, res, `kb_${req.ev.code}`, req.box.key, 400);
  res.json({ event: publicEvent(req.ev), box: b, print: printInfo(req.ev) });
});
app.get('/api/e/:code/box/live', event, box, (req, res) => subscribe(req.ev.id, req, res, { role: 'box', guest: req.guest.id, ...from(req) }));
app.get('/api/e/:code/box/qr/:mid', event, box, async (req, res) => {
  // Kurz warten, bis das Bild geprüft ist
  const read = () => get('SELECT * FROM media WHERE id = ? AND guest_id = ?', req.params.mid, req.guest.id);
  let m = read();
  for (let i = 0; i < 40 && m?.status === 'processing' && !req.destroyed; i++) { await new Promise((r) => { setTimeout(r, 300); }); m = read(); }
  if (!m) throw new Err(404, 'Das Bild gibt es nicht mehr.');
  if (held(m)) return res.json({ held: true });
  res.json({ qr: await qr(`${base(req)}/m/${m.id}/web?s=${sign(m.id, 7)}`) });
});
app.post('/api/e/:code/box/print', event, box, (req, res) => {
  const m = get('SELECT id FROM media WHERE id = ? AND guest_id = ?', String(req.body?.id), req.guest.id), p = printInfo(req.ev);
  if (!m) throw new Err(404, 'Das Bild gibt es nicht mehr.');
  if (!p.on) throw new Err(409, 'Drucken ist gerade ausgeschaltet.');
  if (!p.left) throw new Err(409, 'Das Fotopapier für heute ist aufgebraucht.');
  if (get("SELECT COUNT(*) n FROM prints WHERE media_id = ? AND status != 'error'", m.id).n >= 5) throw new Err(409, 'Dieses Bild wurde schon oft genug gedruckt.');
  enqueuePrint(req.ev.id, m.id);
  res.json(printInfo(req.ev));
});
app.post('/api/e/:code/box/exit', event, box, (req, res) => {
  // Trennt die Hauptverwaltung das Gerät, braucht es keine PIN
  const sent = released.get(String(req.body?.frei || '')) > Date.now() - 10 * 60e3;
  const wrong = !sent && !same(String(req.body?.pin || '').replace(/\D/g, ''), req.box.pin);
  failing(`box:${ipOf(req)}`, 10, 10 * 60e3, wrong);
  if (wrong) throw new Err(403, 'Die PIN stimmt nicht.');
  setCookie(req, res, `kb_${req.ev.code}`, '', 0); if (cookies(req)[`kr_${req.ev.code}`] === req.box.key) setCookie(req, res, `kr_${req.ev.code}`, '', 0);
  res.json({ ok: true });
});
setOnPrint(() => { for (const { id } of all('SELECT id FROM events WHERE box IS NOT NULL OR id IN (SELECT event_id FROM prints)')) { const ev = evById(id); send(id, 'druck', printInfo(ev), (c) => c.role === 'box'); send(id, 'druck', printState(ev), (c) => c.role === 'admin'); } });

/* ---------- Admin ---------- */
app.use('/api/admin/events', admin);
app.use('/api/admin/drucker', admin);
const printState = (ev) => ({ list: printList(ev.id), used: printed(ev.id), hint: printerHint() });
const boxView = async (req, ev) => { const b = ensureBox(ev), link = `${base(req)}/box/${ev.code}/${b.key}`; return { ...b, key: undefined, guest: undefined, camera: /^https:|^http:\/\/(localhost|127\.)/.test(link), link, qr: await qr(link), url: `${base(req)}/box`, printer: isBoss(req) ? printerConfig() : printerConfig() && {}, boss: isBoss(req), prints: printState(ev) }; };
/** Fragt den Drucker und sagt in Worten, ob er bereit ist */
async function printerStatus(c) {
  if (!c) return null;
  try {
    const p = await probePrinter(c.address), bad = trouble(p.reasons, p.state);
    return { ok: p.jpeg && !bad, model: p.model, media: p.media.slice(0, 60), auto: p.auto, note: !p.jpeg ? 'Dieser Drucker nimmt keine JPEG-Bilder an und lässt sich nicht direkt ansteuern.' : bad };
  } catch (e) { return { ok: false, note: 'Der Drucker antwortet nicht. Ist er eingeschaltet, im WLAN, und stimmt die Adresse?', detail: e.code || e.message }; }
}
app.get('/api/admin/drucker', async (req, res) => { const c = printerConfig(); res.json({ config: isBoss(req) ? c : null, status: await printerStatus(c) }); });
app.put('/api/admin/drucker', boss, async (req, res) => {
  const b = req.body || {}, address = str(b.address, 200);
  if (!address) { savePrinter(null); return res.json({ config: null, status: null }); }
  try { new URL(/^\w+:\/\//.test(address) ? address : `ipp://${address}`); } catch { throw new Err(400, 'Das ist keine gültige Adresse. Beispiel: 192.168.1.50'); }
  const c = { address, media: /^[\w.-]{1,100}$/.test(b.media || '') ? b.media : '', fit: b.fit === 'ganz' ? 'ganz' : 'voll' }, status = await printerStatus(c);
  savePrinter(c); work();
  res.json({ config: c, status });
});
app.post('/api/admin/drucker/test', boss, async (_req, res) => {
  const c = printerConfig(); if (!c) throw new Err(400, 'Trage zuerst die Adresse des Druckers ein.');
  limit('testdruck', 5, 5 * 60e3);
  const s = await printerStatus(c); if (!s.ok) throw new Err(409, s.note);
  await printBuffer(path.join(PUB, 'icon-512.png'), 'Knipsrunde Testdruck').catch((e) => { console.error('Testdruck:', e.message); throw new Err(502, 'Der Drucker hat den Testdruck abgelehnt.'); });
  res.json({ ok: true });
});
// Jede Adresse mit :eid läuft hier durch. Fremde Veranstaltungen sehen aus, als gäbe es sie nicht.
app.param('eid', (req, _res, next, id) => { req.ev = evById(Number(id)); next(req.ev && mayEvent(req, req.ev.id) ? undefined : new Err(404, 'Diese Veranstaltung gibt es nicht.')); });

function readEvent(b, old) {
  const v = {};
  if (!old || 'name' in b) { v.name = str(b.name, 80); if (!v.name) throw new Err(400, 'Der Name fehlt.'); }
  if ('place' in b) v.place = str(b.place, 80);
  if ('welcome' in b) v.welcome = str(b.welcome, 400);
  if ('codeword' in b) v.codeword = str(b.codeword, 40);
  if (b.invite && typeof b.invite === 'object') {
    const i = b.invite, t = (x, n) => (typeof x === 'string' ? str(x, n) : null);
    v.invite = JSON.stringify({
      layout: str(i.layout, 20), motif: LOOKS.includes(i.motif) ? i.motif : null, back: i.back === 'gleich' ? 'gleich' : 'so', wifi: str(i.wifi, 32), wifiPw: str(i.wifiPw, 63), hint: i.hint === undefined ? undefined : i.hint !== false, hintText: t(i.hintText, 260), format: i.format === 'handy' ? 'handy' : 'karte', title: t(i.title, 80), text: t(i.text, 200),
      when: i.when !== false, place: i.place !== false, word: i.word !== false, link: i.link !== false,
      photos: (Array.isArray(i.photos) ? i.photos : []).slice(0, 6).filter((p) => /^[\w-]{8,40}$/.test(p?.id)).map((p) => ({ id: p.id, x: clamp(p.x, 0, 1, 0.5), y: clamp(p.y, 0, 1, 0.5), z: clamp(p.z, 1, 4, 1) })),
    });
  }
  if (b.color in COLORS) v.color = b.color;
  if (LOOKS.includes(b.look)) v.look = b.look;
  if (LEVELS.includes(b.filter)) v.filter = b.filter;
  if ('trip' in b) v.trip = b.trip ? 1 : 0;
  if (!old && b.trip) b.settings = { order: 'time', ...b.settings };
  if ([0, 12, 16, 18].includes(Number(b.age)) && 'age' in b) v.age = Number(b.age);
  if (!old || 'starts' in b || 'ends' in b) {
    v.starts = Number(b.starts ?? old?.starts); v.ends = Number(b.ends ?? old?.ends);
    if (!Number.isFinite(v.starts) || !Number.isFinite(v.ends) || !v.starts) throw new Err(400, 'Bitte Beginn und Ende angeben.');
    if (v.ends <= v.starts) throw new Err(400, 'Das Ende muss nach dem Beginn liegen.');
  }
  if (['auto', 'open', 'closed'].includes(b.uploads)) v.uploads = b.uploads;
  if ('upload_days' in b) v.upload_days = Math.round(clamp(b.upload_days, 0, 365, 14));
  if ('gallery_until' in b) v.gallery_until = b.gallery_until ? Number(b.gallery_until) || null : null;
  if ('quota_gb' in b) v.quota_gb = clamp(b.quota_gb, 0, 100000, 0);
  if ('guest_max' in b) v.guest_max = Math.round(clamp(b.guest_max, 0, 100000, 0));
  if (old && 'purge_at' in b && Number(b.purge_at || 0) !== Number(old.purge_at || 0)) {
    if (!b.boss) throw new Err(403, 'Das darf nur die Hauptverwaltung.');
    v.purge_at = Number(b.purge_at) || null;
    if (v.purge_at && v.purge_at < Math.max(Date.now(), v.ends ?? old.ends) + 7 * DAY) throw new Err(400, 'Automatisch löschen geht frühestens sieben Tage nach heute und nach dem Ende der Veranstaltung.');
  }
  // Verschiebt sich der Termin nach hinten, wandert die Löschfrist mit
  if (old?.purge_at && v.ends > old.ends && v.purge_at === undefined) v.purge_at = old.purge_at + v.ends - old.ends;
  for (const k of ['moderation', 'download', 'film_public', 'blurry', 'stack']) if (k in b) v[k] = b[k] ? 1 : 0;
  if (b.settings && typeof b.settings === 'object') {
    const s = old ? settingsOf(old) : { ...SLIDES };
    for (const [k, d] of Object.entries(SLIDES)) {
      if (!(k in b.settings)) continue;
      const x = b.settings[k];
      if (ENUMS[k]) { if (ENUMS[k].includes(x)) s[k] = x; } else if (typeof d === 'boolean') s[k] = Boolean(x);
      else s[k] = clamp(x, ['lead', 'score'].includes(k) ? 0 : k === 'duration' ? 2 : 3, { videoMax: 600, score: 300 }[k] || 60, d);
    }
    v.settings = JSON.stringify(s);
  }
  return v;
}
const COLS = ['name', 'place', 'welcome', 'color', 'starts', 'ends', 'uploads', 'upload_days', 'gallery_until', 'moderation', 'download', 'film_public', 'settings', 'codeword', 'invite', 'look', 'filter', 'trip', 'age', 'blurry', 'stack', 'quota_gb', 'guest_max', 'purge_at'];
app.get('/api/admin/events', (req, res) => res.json(all(`SELECT e.*, (SELECT COUNT(*) FROM guests WHERE event_id = e.id AND id != COALESCE(json_extract(e.box, '$.guest'), 0)) guests, (SELECT COUNT(*) FROM media WHERE event_id = e.id) media,
  (SELECT id FROM media m WHERE m.event_id = e.id AND m.status = 'ready' AND m.approved = 1 AND m.hidden = 0 AND m.adult = 0 ORDER BY fav DESC, (SELECT COUNT(*) FROM hearts WHERE media_id = m.id) DESC, taken DESC LIMIT 1) cover, (SELECT COUNT(*) FROM media m WHERE m.event_id = e.id AND m.status = 'ready' AND m.approved = 0 AND m.hidden = 0) wait
  FROM events e ORDER BY starts DESC`).filter((e) => mayEvent(req, e.id)).map((e) => ({ ...adminEvent(e), guests: e.guests, media: e.media, cover: e.cover, admins: isBoss(req) ? all('SELECT a.name FROM admins a JOIN event_admins x ON x.admin_id = a.id WHERE x.event_id = ? ORDER BY a.name', e.id).map((a) => a.name) : [] }))));
app.post('/api/admin/events', (_req, res, next) => { res.on('finish', watchAccess); next(); }, boss, (req, res) => {
  const v = readEvent(req.body || {}), w = wishes();
  v.filter ??= w.filter; v.moderation ??= Number(w.moderation);
  if (w.months) { const d = new Date(v.ends); d.setMonth(d.getMonth() + w.months); v.purge_at = d.setHours(23, 59, 59, 0); }
  const r = run('INSERT INTO events (code, tv, name, starts, ends, created) VALUES (?, ?, ?, ?, ?, ?)', code(8), token(), v.name, v.starts, v.ends, Date.now());
  const id = Number(r.lastInsertRowid);
  patch('events', id, v, COLS);
  tidy(id);
  (Array.isArray(req.body.challenges) ? req.body.challenges : []).slice(0, 60).forEach((c, i) => addChallenge(id, c, i));
  res.json({ id });
});
app.get('/api/admin/events/:eid', async (req, res) => {
  const { ev } = req, join = `${base(req)}/e/${ev.code}`;
  const host = new URL(join).hostname;
  res.json({
    now: Date.now(), boss: isBoss(req), event: adminEvent(ev), join, trip: trip(ev), tv: `${base(req)}/tv`, tvDirect: `${base(req)}/tv/${ev.tv}`, qr: await qr(join),
    lanOnly: /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$/.test(host) || !host.includes('.'),
    media: all(`${MEDIA} WHERE m.event_id = ? ORDER BY m.taken DESC`, ev.id).map(adminView), used: used(ev.id), challenges: challenges(ev, true), ranking: ranking(ev.id), claims: openClaims(ev.id), self: selfOf(req, ev),
  });
});
app.patch('/api/admin/events/:eid', (req, res) => {
  const v = readEvent({ ...req.body, boss: isBoss(req) }, req.ev), by = (v.starts ?? req.ev.starts) - req.ev.starts;
  patch('events', req.ev.id, v, COLS);
  // Wird eine geplante Feier verschoben, wandert ihr Zeitplan mit
  if (by && phase(req.ev) === 'geplant') run('UPDATE challenges SET starts = starts + ?1, ends = ends + ?1 WHERE event_id = ?2 AND starts IS NOT NULL', by, req.ev.id);
  keepTidy(req.ev.id);
  if (v.film_public && !req.ev.film_public && req.ev.film) notify(req.ev, 'feier', (l) => ({ title: req.ev.name, body: say(l, 'Der Film eurer Feier ist fertig. Schau rein!'), tag: 'film' }), { ttl: 86400 });
  pushEvent(req.ev.id); pushChallenges(req.ev.id);
  res.json({ event: adminEvent(evById(req.ev.id)) });
});
app.delete('/api/admin/events/:eid', (_req, res, next) => { res.on('finish', watchAccess); next(); }, boss, async (req, res) => {
  if (films.has(req.ev.id)) throw new Err(409, 'Es wird gerade ein Film erstellt. Bitte danach löschen.');
  if (working() && get("SELECT 1 x FROM media WHERE event_id = ? AND status = 'processing'", req.ev.id)) throw new Err(409, 'Es werden noch Bilder vorbereitet. Bitte kurz warten.');
  schirm.stopEvent(req.ev.id); await erase(evById(req.ev.id));
  res.json({ ok: true });
});
async function erase(ev) {
  for (const m of all('SELECT * FROM media WHERE event_id = ?', ev.id)) fs.rmSync(fileOf(m, 'orig'), { force: true });
  run('DELETE FROM events WHERE id = ?', ev.id);
  dropOrphans();
  kick(ev.id);
  dropArchive(ev);
  await fsp.rm(internDir(ev.id), { recursive: true, force: true });
}
/** Löschfrist: nur, wenn die Hauptverwaltung ein Datum gesetzt hat, und nie vor Ablauf einer Woche nach dem Ende */
async function purge() {
  for (const ev of all('SELECT * FROM events WHERE purge_at IS NOT NULL AND purge_at < ?', Date.now())) {
    if (ev.ends + 7 * DAY > Date.now() || films.has(ev.id) || get("SELECT 1 x FROM media WHERE event_id = ? AND status = 'processing'", ev.id)) continue;
    console.log(`Löschfrist erreicht: „${ev.name}“ wird gelöscht.`);
    await erase(ev);
  }
}
/** Einmal am Tag eine geprüfte Kopie der Datenbank, die letzten drei bleiben liegen */
async function dailyCopy() {
  const dir = path.join(DATA, 'sicherung'), f = path.join(dir, `knipsrunde-${dayOf(Date.now())}.db`);
  await fsp.mkdir(dir, { recursive: true });
  if (fs.existsSync(f)) return;
  db.exec(`VACUUM INTO '${`${f}.neu`.replaceAll("'", "''")}'`); await fsp.rename(`${f}.neu`, f);
  for (const old of (await fsp.readdir(dir)).filter((x) => /^knipsrunde-\d{4}-\d\d-\d\d\.db$/.test(x)).sort().slice(0, -3)) await fsp.rm(path.join(dir, old), { force: true });
}
/** Jeder Schritt für sich: Klemmt einer, laufen Löschfristen und Sicherung trotzdem */
const hourly = async () => { for (const step of [sweep, purge, dailyCopy]) try { await step(); } catch (e) { console.error('Aufräumen:', e); } };
/* ---------- Admins einer Veranstaltung ---------- */
/** Wer keine Veranstaltung mehr hat, braucht auch kein Konto mehr */
/* Ein Gast wird mit einem Schalter zum Admin dieser Veranstaltung. Er braucht kein Passwort: Sein Handy ist ja schon als Gast bekannt. */
const GAST = 'gast:'; // Konten ohne eigenen Benutzernamen, ein Doppelpunkt ist in Benutzernamen nicht erlaubt
const shownUser = (u) => (String(u || '').startsWith(GAST) ? '' : u || '');
const adminOf = (g, evId) => (g.admin > 0 && get('SELECT a.* FROM admins a JOIN event_admins x ON x.admin_id = a.id WHERE a.id = ? AND x.event_id = ?', g.admin, evId)) || null;
function takeRights(evId, aid) {
  run('DELETE FROM event_admins WHERE event_id = ? AND admin_id = ?', evId, aid); run('DELETE FROM invites WHERE event_id = ? AND admin_id = ?', evId, aid);
  dropOrphans(); throwOut(evId); pushRanking(evId); send(evId, 'rolle', { on: false }, (c) => c.role === 'guest' && get('SELECT admin FROM guests WHERE id = ?', c.guest)?.admin === aid);
}
app.put('/api/admin/events/:eid/guests/:gid/admin', boss, fresh, (req, res) => {
  const { ev } = req, g = get('SELECT * FROM guests WHERE id = ? AND event_id = ?', Number(req.params.gid) || 0, ev.id), now = g && adminOf(g, ev.id);
  if (!g || boxOf(ev)?.guest === g.id) throw new Err(404, 'Diesen Gast gibt es nicht mehr.');
  if (g.admin === 0) throw new Err(409, 'Das ist die Hauptverwaltung.');
  if (req.body?.on === true && !now) {
    if (g.ageset !== null && g.ageset < 18) throw new Err(409, 'Kinder und Jugendliche können keine Admins sein, denn Admins sehen auch zurückgehaltene Bilder.');
    let id = g.admin > 0 && get('SELECT id FROM admins WHERE id = ?', g.admin)?.id;
    if (!id) id = Number(run('INSERT INTO admins (name, email, pw, uid, created) VALUES (?, ?, ?, ?, ?)', g.name, `${GAST}${g.id}`, hashPw(token()), crypto.randomBytes(16).toString('base64url'), Date.now()).lastInsertRowid);
    run('INSERT OR IGNORE INTO event_admins (event_id, admin_id) VALUES (?, ?)', ev.id, id); run('UPDATE guests SET admin = ? WHERE id = ?', id, g.id);
    pushRanking(ev.id); send(ev.id, 'rolle', { on: true }, (c) => c.role === 'guest' && c.guest === g.id);
  } else if (req.body?.on === false && now) takeRights(ev.id, now.id);
  res.json(adminsOf(ev));
});
/** Gästeliste berichtigen: Name und Alter */
app.get('/api/admin/events/:eid/verbindungen', (req, res) => {
  const now = online(req.ev.id), sum = new Map(usageOf(req.ev.id).map((u) => [u.id, u])), box = boxOf(req.ev)?.guest;
  const guests = all('SELECT id, name FROM guests WHERE event_id = ?', req.ev.id).filter((g) => g.id !== box && (sum.has(g.id) || now.has(g.id))).map((g) => { const u = sum.get(g.id), c = now.get(g.id); return { ...g, on: Boolean(c), way: c?.way || u?.way || '', dev: c?.dev || '', ...(c ? { since: c.since, ms: c.ms ?? null, mbit: c.mbit ?? null, net: c.net || '', quiet: plain(c).quiet } : {}), up: u?.up || 0, down: u?.down || 0, seen: u?.seen || Date.now() }; });
  res.set('Cache-Control', 'no-store').json({ guests: guests.sort((a, b) => b.on - a.on || b.seen - a.seen) });
});
app.patch('/api/admin/events/:eid/guests/:gid', (req, res) => {
  const { ev } = req, g = get('SELECT * FROM guests WHERE id = ? AND event_id = ?', Number(req.params.gid) || 0, ev.id), b = req.body || {}; if (!g || boxOf(ev)?.guest === g.id) throw new Err(404, 'Diesen Gast gibt es nicht mehr.');
  if (b.name !== undefined) {
    const name = str(b.name, 30); if (!name) throw new Err(400, 'Der Name fehlt.');
    if (get('SELECT 1 x FROM guests WHERE event_id = ? AND name = ? COLLATE NOCASE AND id != ?', ev.id, name, g.id)) throw new Err(409, 'Diesen Namen gibt es hier schon.');
    if (name !== g.name) { run('UPDATE guests SET name = ? WHERE id = ?', name, g.id); keepTidy(ev.id); }
  }
  if (b.age !== undefined) {
    const age = b.age === null ? null : Number(b.age); if (![null, 0, 12, 16, 18].includes(age)) throw new Err(400, 'Dieses Alter gibt es nicht.');
    if (age !== null && age < 18 && (g.admin === 0 || adminOf(g, ev.id))) throw new Err(409, 'Dieser Gast ist Admin. Entziehe ihm zuerst die Adminrechte.');
    run('UPDATE guests SET ageset = ?, age = ? WHERE id = ?', age, age ?? Math.min(g.age, ev.age), g.id);
    if (age !== g.ageset) kick(ev.id, (c) => c.role === 'guest' && c.guest === g.id); // lädt neu und sieht nur noch, was zum Alter passt
  }
  pushRanking(ev.id); res.json({ ranking: ranking(ev.id) });
});
/* Extrapunkte: vergeben, abziehen und zurücknehmen */
const guestIn = (req) => { const g = get('SELECT * FROM guests WHERE id = ? AND event_id = ?', Number(req.params.gid) || 0, req.ev.id); if (!g || boxOf(req.ev)?.guest === g.id) throw new Err(404, 'Diesen Gast gibt es nicht mehr.'); return g; };
const awards = (g) => ({ list: all('SELECT id, points, why, who, at FROM awards WHERE guest_id = ? ORDER BY at DESC, id DESC LIMIT 50', g.id), ranking: ranking(g.event_id) });
app.get('/api/admin/events/:eid/guests/:gid/punkte', (req, res) => res.json(awards(guestIn(req))));
app.post('/api/admin/events/:eid/guests/:gid/punkte', (req, res) => {
  const g = guestIn(req), n = Math.round(Number(req.body?.points)), why = str(req.body?.why, 80); limit(`punkte:${session(req).id}`, 60, 60e3);
  if (!Number.isFinite(n) || !n || Math.abs(n) > 1000) throw new Err(400, 'Gib eine Zahl zwischen 1 und 1000 ein.');
  const has = ranking(req.ev.id).find((x) => x.id === g.id)?.points || 0; if (n < 0 && -n > has) throw new Err(409, 'So viele Punkte hat dieser Gast nicht.');
  run('INSERT INTO awards (event_id, guest_id, points, why, who, at) VALUES (?, ?, ?, ?, ?, ?)', req.ev.id, g.id, n, why, me(req)?.name || '', Date.now());
  pushRanking(req.ev.id); send(req.ev.id, 'punkte', { n, why }, (c) => c.role === 'guest' && c.guest === g.id); res.json(awards(g));
});
app.delete('/api/admin/events/:eid/guests/:gid/punkte/:pid', (req, res) => { const g = guestIn(req); run('DELETE FROM awards WHERE id = ? AND guest_id = ?', Number(req.params.pid) || 0, g.id); pushRanking(req.ev.id); res.json(awards(g)); });
/** Vom Gast zur Verwaltung: Das Handy ist bekannt, und die Hauptverwaltung hat die Rechte erteilt */
app.post('/api/e/:code/verwalten', event, guest, (req, res) => {
  if (isAdmin(req) && mayEvent(req, req.ev.id)) return res.json({ ok: true });
  const a = adminOf(req.guest, req.ev.id); if (!a) throw new Err(403, 'Melde dich in der Verwaltung an.');
  login(req, res, a.id);
});
function dropOrphans() {
  for (const { id } of all('SELECT id FROM admins WHERE id NOT IN (SELECT admin_id FROM event_admins)')) {
    run('DELETE FROM sessions WHERE admin = ?', id); run('DELETE FROM passkeys WHERE admin = ?', id); run('DELETE FROM admins WHERE id = ?', id);
  }
}
const adminsOf = (ev) => ({
  admins: all('SELECT a.id, a.name, a.email user, a.created, (SELECT MAX(seen) FROM sessions s WHERE s.admin = a.id) seen FROM admins a JOIN event_admins x ON x.admin_id = a.id WHERE x.event_id = ? ORDER BY a.name', ev.id).map((a) => ({ ...a, user: shownUser(a.user), guest: String(a.user).startsWith(GAST) })),
  guests: ranking(ev.id).map((g) => ({ id: g.id, name: g.name, media: g.media, boss: get('SELECT admin FROM guests WHERE id = ?', g.id).admin === 0, on: Boolean(g.adm), child: g.ageset !== null && g.ageset < 18 })).sort((a, b) => a.name.localeCompare(b.name, 'de')),
  invites: all('SELECT rowid id, name, expires, admin_id IS NOT NULL reset FROM invites WHERE event_id = ? AND expires > ? ORDER BY created', ev.id, Date.now()),
  others: all('SELECT id, name, email user FROM admins WHERE id NOT IN (SELECT admin_id FROM event_admins WHERE event_id = ?) ORDER BY name', ev.id).map((a) => ({ ...a, user: shownUser(a.user) })),
});
const invite = async (req, days, name, aid = null) => {
  const t = token(), link = `${base(req)}/admin#/einladung/${t}`;
  run('DELETE FROM invites WHERE expires < ? OR (admin_id IS NOT NULL AND admin_id = ?)', Date.now(), aid);
  run('INSERT INTO invites (hash, event_id, admin_id, name, created, expires) VALUES (?, ?, ?, ?, ?, ?)', sha(t), req.ev.id, aid, name, Date.now(), Date.now() + days * DAY);
  return { link, qr: await qr(link), days };
};
const theirs = (req) => { const a = get('SELECT a.* FROM admins a JOIN event_admins x ON x.admin_id = a.id WHERE a.id = ? AND x.event_id = ?', Number(req.params.aid) || 0, req.ev.id); if (!a) throw new Err(404, 'Diesen Admin gibt es nicht mehr.'); return a; };
app.get('/api/admin/events/:eid/admins', boss, (req, res) => res.set('Cache-Control', 'no-store').json(adminsOf(req.ev)));
app.post('/api/admin/events/:eid/admins/einladen', boss, fresh, async (req, res) => {
  const name = str(req.body?.name, 40); if (!name) throw new Err(400, 'Der Name fehlt.');
  if (get('SELECT COUNT(*) n FROM invites WHERE event_id = ? AND expires > ?', req.ev.id, Date.now()).n >= 20) throw new Err(400, 'Es sind schon viele Einladungen offen. Zieh zuerst eine zurück.');
  res.json(await invite(req, 7, name));
});
app.post('/api/admin/events/:eid/admins', boss, fresh, (req, res) => {
  const a = get('SELECT id FROM admins WHERE id = ?', Number(req.body?.id) || 0); if (!a) throw new Err(404, 'Diesen Admin gibt es nicht mehr.');
  run('INSERT OR IGNORE INTO event_admins (event_id, admin_id) VALUES (?, ?)', req.ev.id, a.id);
  res.json(adminsOf(req.ev));
});
app.post('/api/admin/events/:eid/admins/:aid/passwort', boss, fresh, async (req, res) => { const a = theirs(req); res.json(await invite(req, 1, a.name, a.id)); });
app.delete('/api/admin/events/:eid/admins/:aid', boss, (req, res) => {
  const a = theirs(req);
  takeRights(req.ev.id, a.id);
  res.json(adminsOf(req.ev));
});
app.delete('/api/admin/events/:eid/einladungen/:iid', boss, (req, res) => { run('DELETE FROM invites WHERE rowid = ? AND event_id = ?', Number(req.params.iid) || 0, req.ev.id); res.json(adminsOf(req.ev)); });

/* Einladung annehmen: Der Link gilt einmal. Wer ihn hat, legt sein eigenes Passwort fest, die Hauptverwaltung erfährt es nie. */
const invited = (req) => {
  limit(`einladung:${ipOf(req)}`, 40, 10 * 60e3);
  const i = get('SELECT * FROM invites WHERE hash = ? AND expires > ?', sha(req.params.token), Date.now());
  if (!i) throw new Err(404, 'Diese Einladung gilt nicht mehr. Bitte lass dir eine neue schicken.');
  return i;
};
app.get('/api/admin/einladung/:token', (req, res) => {
  const i = invited(req), a = i.admin_id && get('SELECT email user FROM admins WHERE id = ?', i.admin_id);
  res.set('Cache-Control', 'no-store').json({ event: evById(i.event_id).name, name: i.name, reset: Boolean(a), user: a?.user || null, boss: isBoss(req), me: me(req)?.name || null });
});
app.post('/api/admin/einladung/:token', (req, res) => {
  const i = invited(req), used = () => run('DELETE FROM invites WHERE hash = ?', i.hash);
  if (i.admin_id) {
    const a = get('SELECT name, email FROM admins WHERE id = ?', i.admin_id), pw = hashPw(goodPw(req.body?.password, a?.name, a?.email));
    run('UPDATE admins SET pw = ? WHERE id = ?', pw, i.admin_id); run('DELETE FROM sessions WHERE admin = ?', i.admin_id);
    used(); recheck();
    return login(req, res, i.admin_id);
  }
  const join = (id) => { run('INSERT OR IGNORE INTO event_admins (event_id, admin_id) VALUES (?, ?)', i.event_id, id); used(); };
  if (req.body?.mine) { // schon als Admin angemeldet
    if (!adminId(req)) throw new Err(400, 'Melde dich zuerst an.');
    join(adminId(req)); return res.json({ ok: true });
  }
  const user = userOf(req.body?.user), name = str(req.body?.name, 40);
  if (!user) throw new Err(400, 'Der Benutzername fehlt.');
  const old = get('SELECT id, pw FROM admins WHERE email = ?', user);
  if (old) {
    const wrong = !matches(String(req.body?.password || '').slice(0, 1000), old.pw);
    failing(`einladung-pw:${old.id}`, 10, 10 * 60e3, wrong);
    if (wrong) throw new Err(409, 'Diesen Benutzernamen gibt es schon. Gehört er dir, gib dein bisheriges Passwort ein. Sonst nimm einen anderen Namen.');
    join(old.id); return login(req, res, old.id);
  }
  if (!name) throw new Err(400, 'Der Name fehlt.');
  const pw = hashPw(goodPw(req.body?.password, user, name)); freeUser(user, -1);
  const id = Number(run('INSERT INTO admins (name, email, pw, uid, created) VALUES (?, ?, ?, ?, ?)', name, user, pw, crypto.randomBytes(16).toString('base64url'), Date.now()).lastInsertRowid);
  join(id); login(req, res, id);
});

app.get('/api/admin/events/:eid/live', (req, res) => subscribe(req.ev.id, req, res, { role: 'admin' }));
app.post('/api/admin/events/:eid/pick', remember);
app.get('/api/admin/events/:eid/zip', (req, res) => {
  const ok = req.query.sel ? picked(req) : () => true;
  zip(res, req.ev, all(`${MEDIA} WHERE m.event_id = ? ORDER BY m.taken`, req.ev.id).filter(ok), 'orig');
});
/* Fotobuch-Paket: ausgewählte Fotos als JPEG in voller Größe, durchnummeriert, mit Aufnahmedatum und ohne Standort. Das nehmen alle Anbieter. */
app.get('/api/admin/events/:eid/fotobuch', async (req, res) => {
  const { ev } = req, ok = picked(req), list = all(`${MEDIA} WHERE m.event_id = ? AND m.type = 'photo' AND m.status = 'ready' ORDER BY m.taken`, ev.id).filter(ok), t = trip(ev), en = req.acceptsLanguages('de', 'en') === 'en', name = `${prefix(ev)}_${en ? 'photo-book' : 'Fotobuch'}`;
  if (!list.length) throw new Err(400, 'Wähle zuerst Fotos aus.');
  res.attachment(`${name}.zip`);
  const z = new ZipArchive({ store: true, forceZip64: true }); let gone = false; res.on('close', () => { gone = true; z.abort(); });
  z.on('error', (e) => { console.error('Fotobuch:', e.message); res.destroy(); }); z.pipe(res);
  const add = (data, file, date) => new Promise((done) => { z.once('entry', done); z.append(data, { name: `${name}/${file}`, date }); });
  const rows = []; let n = 0;
  for (const m of list) {
    if (gone) return;
    const day = dayOf(m.taken), nr = String(++n).padStart(3, '0'), town = m.town || t?.places.find((p) => p.day === day)?.name || '';
    const file = `${nr}_${when(m.taken).slice(0, 16)}${town && t ? `_${slug(town, 30)}` : ''}.jpg`;
    const data = await printPhoto(fileOf(m, 'orig'), m.ext, path.join(TMP, `buch-${token()}`), when(m.taken)).catch((e) => { console.error('Fotobuch, Bild übersprungen:', e.message); return null; });
    if (!data) { n--; continue; }
    await add(data, `${en ? 'Photos' : 'Fotos'}/${file}`, new Date(m.taken)); rows.push({ nr, day, town, name: m.name, cap: m.caption });
  }
  if (!gone) { await add(bookText(ev, rows, t, en), en ? 'Texts.txt' : 'Texte.txt', new Date()); z.finalize(); }
});
/** Bildunterschriften, Orte und Notizen zum Hineinkopieren */
function bookText(ev, rows, t, en) {
  const f = new Intl.DateTimeFormat(en ? 'en' : 'de', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), long = (d) => f.format(Date.parse(`${d}T12:00:00Z`)), out = [ev.name, [ev.place, `${long(dayOf(ev.starts))}${dayOf(ev.starts) === dayOf(ev.ends) ? '' : ` – ${long(dayOf(ev.ends))}`}`].filter(Boolean).join(', '), ''];
  const seen = new Set([...rows.map((r) => r.day), ...(t?.notes || []).map((x) => x.day)]);
  for (const d of [...seen].sort()) {
    const mine = rows.filter((r) => r.day === d), towns = [...new Set([...mine.map((r) => r.town), t?.places.find((p) => p.day === d)?.name].filter(Boolean))];
    out.push('', long(d) + (t && towns.length ? ` (${towns.join(', ')})` : ''));
    for (const x of (t?.notes || []).filter((o) => o.day === d)) out.push(`  „${x.text}“ (${x.name})`);
    for (const r of mine) if (r.cap) out.push(`  ${en ? 'Photo' : 'Foto'} ${r.nr}: ${r.cap} (${r.name})`);
  }
  out.push('', `${en ? 'Taken by' : 'Fotografiert von'}: ${[...new Set(rows.map((r) => r.name))].join(', ')}`);
  return `\ufeff${out.join('\r\n')}\r\n`;
}
/* Bilder auf der Einladung: eigene Datei oder Kopie aus der Galerie */
const karte = (ev, id) => path.join(internDir(ev.id), `karte-${id}.jpg`);
app.post('/api/admin/events/:eid/karte', express.raw({ type: () => true, limit: '60mb' }), async (req, res) => {
  const id = token(), tmp = path.join(TMP, `karte-${id}`);
  ensureDirs(req.ev);
  try {
    if (req.query.from) {
      const m = get("SELECT * FROM media WHERE id = ? AND event_id = ? AND status = 'ready'", String(req.query.from), req.ev.id);
      if (!m) throw new Err(404, 'Das Bild gibt es nicht mehr.');
      await fsp.copyFile(fileOf(m, m.type === 'video' ? 'poster' : 'web'), karte(req.ev, id));
    } else {
      if (!Buffer.isBuffer(req.body) || !req.body.length) throw new Err(400, 'Die Datei ist leer.');
      await fsp.writeFile(tmp, req.body);
      const t = await sniff(tmp);
      if (t?.type !== 'photo') throw new Err(415, 'Bitte wähle ein Foto aus.');
      await invitePhoto(tmp, t.ext, karte(req.ev, id)).catch((e) => { console.error('Einladung:', e.message); throw new Err(415, 'Dieses Foto lässt sich nicht lesen.'); });
    }
  } finally { await fsp.rm(tmp, { force: true }); }
  res.json({ id });
});
const photoInCard = (ev, id) => (JSON.parse(ev.invite || '{}').photos || []).some((p) => p.id === id);
/* Eigene Entwürfe für Karte, Kärtchen, Aushang, Fotobuch und Fotobox-Rahmen */
const designs = (ev) => Object.fromEntries(all('SELECT kind, data, at FROM designs WHERE event_id = ?', ev.id).map((d) => [d.kind, { ...JSON.parse(d.data), at: d.at }])), BOOKS = ['q15', 'q21', 'q30', 'l19', 'l28', 'l38', 'p21', 'p28'];
const kindOf = (req) => { const k = req.params.kind; if (!Object.hasOwn(KINDS, k)) throw new Err(404, 'Nicht gefunden'); return k; }, frameFile = (ev, k) => path.join(internDir(ev.id), `${k}.png`);
app.get('/api/admin/events/:eid/entwurf', (req, res) => res.set('Cache-Control', 'no-store').json(designs(req.ev)));
app.put('/api/admin/events/:eid/entwurf/:kind', express.json({ limit: '6mb' }), (req, res) => {
  const k = kindOf(req), old = get('SELECT at FROM designs WHERE event_id = ? AND kind = ?', req.ev.id, k), base = Number(req.body?.at) || 0;
  if (old && old.at !== base) throw new Err(409, 'Dieser Entwurf wurde inzwischen auf einem anderen Gerät geändert. Schließe ihn und öffne ihn neu.');
  const now = Math.max(Date.now(), base + 1); run('INSERT INTO designs (event_id, kind, data, at) VALUES (?, ?, ?, ?) ON CONFLICT (event_id, kind) DO UPDATE SET data = excluded.data, at = excluded.at', req.ev.id, k, JSON.stringify(cleanDesign(k, req.body, LOOKS, BOOKS)), now);
  res.json({ at: now });
});
app.delete('/api/admin/events/:eid/entwurf/:kind', async (req, res) => {
  const k = kindOf(req); run('DELETE FROM designs WHERE event_id = ? AND kind = ?', req.ev.id, k);
  if (k.startsWith('rahmen')) { await fsp.rm(frameFile(req.ev, k), { force: true }); const b = ensureBox(req.ev); if (b.own) { delete b.own[k]; if (!Object.keys(b.own).length) { delete b.own; b.frames = b.frames.filter((x) => x !== 'eigen'); if (!b.frames.length) b.frames = ['farbe']; if (b.frame === 'eigen') b.frame = b.frames[0]; } saveBox(req.ev, b); pushBox(req.ev); } }
  res.json({ ok: true });
});
/** Fertiger Rahmen als Bild mit durchsichtigem Fenster, dazu die Lage des Fensters. Die Fotobox legt ihn über das Kamerabild. */
app.put('/api/admin/events/:eid/entwurf/:kind/bild', express.raw({ type: () => true, limit: '16mb' }), async (req, res) => {
  const k = kindOf(req); if (!k.startsWith('rahmen')) throw new Err(404, 'Nicht gefunden');
  const [W, H] = k === 'rahmenq' ? [1800, 1200] : [1200, 1800], win = String(req.query.fenster).split(',').map(Number); if (win.length !== 4 || !win.every(Number.isFinite) || win[2] < 100 || win[3] < 100) throw new Err(400, 'Der Rahmen braucht ein Fenster für das Kamerabild.');
  ensureDirs(req.ev); await framePhoto(req.body, W, H, frameFile(req.ev, k)).catch(() => { throw new Err(415, 'Dieses Bild lässt sich nicht lesen.'); });
  const b = ensureBox(req.ev); b.own = { ...b.own, [k]: { win: win.map(Math.round), v: Date.now() } }; if (!b.frames.includes('eigen')) b.frames = [...b.frames, 'eigen']; saveBox(req.ev, b); pushBox(req.ev); res.json({ ok: true });
});
app.get('/api/admin/events/:eid/rahmen/:kind', (req, res) => { const k = kindOf(req); sendFile(res, frameFile(req.ev, k), 'private, max-age=86400'); });
const karteOf = (req) => { if (!/^[\w-]{8,40}$/.test(req.params.pid)) throw new Err(404, 'Nicht gefunden'); return karte(req.ev, req.params.pid); };
/** QR-Code, mit dem Handys einem WLAN beitreten. Für die Rückseite der Karte. */
app.get('/api/admin/events/:eid/wlan', async (req, res) => {
  const i = JSON.parse(req.ev.invite || '{}'), esc = (t) => t.replace(/([\\;,:"])/g, '\\$1');
  res.set('Cache-Control', 'no-store').json({ qr: i.wifi ? await qr(i.wifiPw ? `WIFI:T:WPA;S:${esc(i.wifi)};P:${esc(i.wifiPw)};;` : `WIFI:T:nopass;S:${esc(i.wifi)};;`) : null });
});
app.get('/api/admin/events/:eid/karte/:pid', (req, res) => sendFile(res, karteOf(req), 'private, max-age=86400'));
app.delete('/api/admin/events/:eid/karte/:pid', async (req, res) => { if (all('SELECT data FROM designs WHERE event_id = ?', req.ev.id).some((d) => usedIn(d.data).has(req.params.pid)) || photoInCard(req.ev, req.params.pid)) return res.json({ ok: true }); await fsp.rm(karteOf(req), { force: true }); res.json({ ok: true }); });

const PLAN = ['starts', 'mins', 'ends', 'bonus', 'after', 'secret'];
/** Zeitplan einer Challenge: Uhrzeit, Dauer, Extrapunkte. Ohne Uhrzeit läuft sie wie bisher. */
function plan(b, c) {
  const v = {};
  if ('bonus' in b) v.bonus = Math.round(clamp(b.bonus, 0, 100, 0));
  if (!('starts' in b)) return v;
  if (!b.starts) return c.starts ? { ...v, starts: null, ends: null, after: 0, secret: 0 } : v;
  v.starts = Math.round(Number(b.starts)); v.mins = Math.round(clamp(b.mins, 1, 720, 15)); v.ends = v.starts + v.mins * 60e3;
  if (!Number.isFinite(v.starts)) throw new Err(400, 'Diese Uhrzeit ist schon vorbei.');
  if (v.ends <= Date.now() && (v.starts !== c.starts || v.mins !== c.mins)) throw new Err(400, 'Diese Uhrzeit ist schon vorbei.');
  v.after = Number(Boolean(b.after)); v.secret = Number(Boolean(b.secret));
  return v;
}
function addChallenge(evId, c, sort) {
  const title = str(c?.title, 80);
  if (!title) throw new Err(400, 'Der Titel fehlt.');
  const v = plan(c, {});
  const r = run('INSERT INTO challenges (event_id, title, info, points, state, sort) VALUES (?, ?, ?, ?, ?, ?)', evId, title, str(c.info, 300), Math.round(clamp(c.points, 1, 100, 10)), c.state === 'draft' ? 'draft' : 'active', sort);
  patch('challenges', Number(r.lastInsertRowid), v, PLAN);
}
app.post('/api/admin/events/:eid/challenges', (req, res) => {
  const list = Array.isArray(req.body?.list) ? req.body.list.slice(0, 60) : [req.body];
  const { s } = get('SELECT COALESCE(MAX(sort), 0) s FROM challenges WHERE event_id = ?', req.ev.id);
  list.forEach((c, i) => addChallenge(req.ev.id, c, s + 1 + i));
  pushChallenges(req.ev.id);
  res.json({ ok: true });
});
const chOf = (req) => { const c = get('SELECT * FROM challenges WHERE id = ? AND event_id = ?', Number(req.params.cid), req.ev.id); if (!c) throw new Err(404, 'Diese Challenge gibt es nicht.'); return c; };
app.patch('/api/admin/events/:eid/challenges/:cid', (req, res) => {
  const c = chOf(req), b = req.body || {}, v = {};
  if ('title' in b) { v.title = str(b.title, 80); if (!v.title) throw new Err(400, 'Der Titel fehlt.'); }
  if ('info' in b) v.info = str(b.info, 300);
  if ('points' in b) v.points = Math.round(clamp(b.points, 1, 100, c.points));
  if (['draft', 'active', 'closed'].includes(b.state)) { v.state = b.state; v.ends = null; if (c.starts && !('starts' in b)) v.starts = null; }
  Object.assign(v, plan(b, c));
  if (b.blitz) { v.state = 'active'; v.starts = c.starts ? Date.now() : null; v.ends = Date.now() + clamp(b.blitz, 1, 120, 5) * 60e3; }
  patch('challenges', c.id, v, ['title', 'info', 'points', 'state', ...PLAN]);
  pushChallenges(req.ev.id);
  if (b.blitz) { const now = get('SELECT * FROM challenges WHERE id = ?', c.id); send(req.ev.id, 'blitz', chView(now)); pushTask(now); }
  res.json({ ok: true });
});
app.delete('/api/admin/events/:eid/challenges/:cid', (req, res) => {
  const c = chOf(req);
  run('DELETE FROM challenges WHERE id = ?', c.id);
  pushChallenges(req.ev.id);
  res.json({ ok: true });
});
app.patch('/api/admin/events/:eid/media/:mid', (req, res) => {
  const m = get('SELECT * FROM media WHERE id = ? AND event_id = ?', req.params.mid, req.ev.id);
  if (!m) throw new Err(404, 'Das Bild gibt es nicht mehr.');
  const v = {};
  for (const k of ['hidden', 'approved', 'fav', 'adult']) if (k in req.body) v[k] = req.body[k] ? 1 : 0;
  if (req.body.single) v.grp = '-';
  if (v.approved) v.flag = 4;
  patch('media', m.id, v, ['hidden', 'approved', 'fav', 'flag', 'adult', 'grp']);
  if (v.flag) work(); // ein zurückgehaltener Ausdruck kann jetzt los
  pushMedia(m.id); pushRanking(req.ev.id);
  res.json({ ok: true });
});
app.post('/api/admin/events/:eid/claims/:id', (req, res) => {
  const c = [...claims.values()].find((x) => x.id === req.params.id && x.ev === req.ev.id && x.state === 'offen');
  if (c) c.state = req.body?.ok === true ? 'ja' : 'nein';
  pushClaims(req.ev.id); res.json(openClaims(req.ev.id));
});
/* Reisetagebuch: Jeder schreibt je Tag eine eigene Notiz, den Ort des Tages teilen sich alle */
const isTrip = (req, _res, next) => next(req.ev.trip && isDay(req.params.day || '2000-01-01') ? undefined : new Err(404, 'Nicht gefunden'));
const pushTrip = (id) => send(id, 'reise', trip(evById(id)), (c) => c.role !== 'box');
app.put('/api/e/:code/day/:day', event, guest, isTrip, (req, res) => {
  limit(`note:${req.guest.id}`, 60, 60e3);
  const text = String(req.body?.text ?? '').replace(/\r/g, '').trim().slice(0, 1500);
  if (text) run('INSERT INTO notes VALUES (?, ?, ?, ?, ?) ON CONFLICT (event_id, guest_id, day) DO UPDATE SET text = excluded.text', req.ev.id, req.guest.id, req.params.day, text, Date.now());
  else run('DELETE FROM notes WHERE event_id = ? AND guest_id = ? AND day = ?', req.ev.id, req.guest.id, req.params.day);
  pushTrip(req.ev.id); res.json({ ok: true });
});
app.put('/api/e/:code/day/:day/place', event, guest, isTrip, (req, res) => {
  const p = req.body || {}, lat = Number(p.lat), lon = Number(p.lon), name = str(p.name, 80);
  if (!name) run('DELETE FROM dayplaces WHERE event_id = ? AND day = ?', req.ev.id, req.params.day);
  else {
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180) || !/^[A-Z]{2}$/.test(p.cc || '')) throw new Err(400, 'Bitte wähle einen Ort aus der Liste.');
    run('INSERT INTO dayplaces VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (event_id, day) DO UPDATE SET name = excluded.name, cc = excluded.cc, lat = excluded.lat, lon = excluded.lon', req.ev.id, req.params.day, name, p.cc, lat, lon);
  }
  pushTrip(req.ev.id); res.json({ ok: true });
});
app.get('/api/e/:code/towns', event, guest, isTrip, (req, res) => { limit(`town:${req.guest.id}`, 200, 60e3); res.json(findTown(str(req.query.q, 60)).map(({ name, cc, lat, lon }) => ({ name, cc, lat, lon }))); });
app.delete('/api/admin/events/:eid/notes/:gid/:day', (req, res) => { run('DELETE FROM notes WHERE event_id = ? AND guest_id = ? AND day = ?', req.ev.id, Number(req.params.gid), req.params.day); pushTrip(req.ev.id); res.json({ ok: true }); });
// Kacheln gibt es nur mit dem Schlüssel einer Reise, damit niemand der Server als offenen Kartenserver benutzt
app.get('/kachel/:key/:z/:x/:y.png', async (req, res) => {
  const [z, x, y] = [req.params.z, req.params.x, req.params.y].map(Number), max = 2 ** z;
  if (![z, x, y].every(Number.isInteger) || z < 0 || z > 17 || x < 0 || y < 0 || x >= max || y >= max || !all('SELECT tv FROM events WHERE trip = 1').some((e) => mapKey(e) === req.params.key)) throw new Err(404, 'Nicht gefunden');
  const f = await tile(z, x, y).catch(() => null);
  if (!f) return res.status(502).set('Cache-Control', 'no-store').end();
  sendFile(res, f, 'public, max-age=604800');
});

// Schon vorhandene Bilder nachträglich prüfen. Was ein Admin freigegeben hat, bleibt frei.
const scans = new Map();
app.post('/api/admin/events/:eid/scan', (req, res) => {
  const id = req.ev.id, level = req.ev.filter;
  if (level === 'aus') throw new Err(409, 'Der Filter ist ausgeschaltet.');
  if (scans.has(id)) return res.json({ total: scans.get(id) });
  const list = all("SELECT id FROM media WHERE event_id = ? AND status = 'ready' AND hidden = 0 AND flag IN (0, 1, 3)", id);
  scans.set(id, list.length);
  res.json({ total: list.length });
  (async () => {
    let done = 0, found = 0;
    for (const { id: mid } of list) {
      const m = get('SELECT * FROM media WHERE id = ?', mid);
      if (m && evById(id)) {
        const was = held(m), flag = await check(m, level);
        setFlag(mid, flag);
        if (flag !== 1) found++;
        if (flag !== 1 || was) pushMedia(mid);
      }
      done++;
      if (done % 5 === 0 || done === list.length) send(id, 'scan', { done, total: list.length, found }, (c) => c.role === 'admin');
    }
    if (found) pushRanking(id);
  })().catch((e) => console.error('Filter:', e)).finally(() => scans.delete(id));
});
app.delete('/api/admin/events/:eid/media/:mid', async (req, res) => {
  const m = get('SELECT * FROM media WHERE id = ? AND event_id = ?', req.params.mid, req.ev.id);
  if (m) await dropMedia(m);
  res.json({ ok: true });
});
app.delete('/api/admin/events/:eid/guests/:gid', async (req, res) => {
  const gid = Number(req.params.gid);
  for (const m of all('SELECT * FROM media WHERE guest_id = ? AND event_id = ?', gid, req.ev.id)) await dropMedia(m);
  const g = get('SELECT * FROM guests WHERE id = ? AND event_id = ?', gid, req.ev.id), a = g && adminOf(g, req.ev.id); if (a && a.email.startsWith(GAST)) takeRights(req.ev.id, a.id); // ohne Gast hätte dieser Zugang keinen Besitzer mehr
  run('DELETE FROM guests WHERE id = ? AND event_id = ?', gid, req.ev.id);
  kick(req.ev.id, (c) => c.guest === gid);
  pushRanking(req.ev.id);
  res.json({ ok: true });
});
app.post('/api/admin/events/:eid/tv', (req, res) => {
  limit('tvcode', 20, 60e3);
  const p = pairs.get(String(req.body?.code || '').replace(/\D/g, ''));
  if (!p) throw new Err(404, 'Dieser Code passt zu keinem Bildschirm. Wird er dort noch angezeigt?');
  p.tv = req.ev.tv;
  res.json({ ok: true });
});
app.post('/api/admin/events/:eid/tv/reset', (req, res) => {
  run('UPDATE events SET tv = ? WHERE id = ?', token(), req.ev.id);
  send(req.ev.id, 'reset', {}, (c) => c.role === 'tv');
  kick(req.ev.id, (c) => c.role === 'tv'); schirm.stopEvent(req.ev.id);
  res.json({ ok: true });
});
/* Fernseher, die der Server selbst ansteuert: Google Cast und AirPlay */
function sendTo(ev, id, here = PUBLIC_URL) {
  const home = [homeNow(), ha.home()].find((u) => /^http:\/\/\d/.test(u || '')), links = [...new Set([home, PUBLIC_URL].filter(Boolean))]; if (!links.length) links.push(here);
  playlist(ev.id, () => program(ev)).catch(() => {}); // rechnet schon die ersten Bilder, während das Gerät startet
  schirm.start(id, ev.id, ev.name, links.map((u) => `${u}/strom/${ev.tv}/geraet/${id}/`), home ? new URL(home).hostname : undefined, (dev) => reel(dev, ev.id, () => program(ev)));
}
/** Wer ein Gerät belegt. Den Namen fremder Veranstaltungen erfährt nur, wer sie auch verwalten darf. */
const holder = (req, id) => { const e = id && evById(id); return e ? { name: mayEvent(req, id) ? e.name : '', id: mayEvent(req, id) ? id : null } : null; };
const screenList = (req, ev) => ({ boss: isBoss(req), airplay: airplayReady(), list: schirm.screens(ev.id).map((x) => ({ ...x, ev: undefined, by: x.state === 'andere' ? holder(req, x.ev) : null })),
  own: clients('tv').filter((c) => c.ev === ev.id).map(plain), other: clients('tv').filter((c) => c.ev !== ev.id && mayEvent(req, c.ev)).map((c) => ({ ...plain(c), by: holder(req, c.ev) })) });
schirm.setOnBoot((id, evId) => { const ev = evById(evId); if (ev) sendTo(ev, id); });
// Belegt eine Veranstaltung ein Gerät, sehen das auch die anderen sofort
const tellScreens = () => { for (const ev of new Set(clients('admin').map((c) => c.ev))) send(ev, 'schirme', {}, (c) => c.role === 'admin'); };
setOnMove(tellScreens);
schirm.setOnScreens((id) => { tellScreens(); send(id, 'tv', { count: tvCount(id) + schirm.count(id) }, (c) => c.role === 'admin'); });
setExtraScreens(schirm.count);
const nearby = (req) => { const l = [homeNow(), ha.home(), PUBLIC_URL].map((u) => { try { return new URL(u).hostname; } catch { return ''; } }); if (!foreign(req)) l.push(String(clientIp(req)).replace(/^::ffff:/, '')); for (const [n, a] of Object.entries(os.networkInterfaces())) if (!/^(docker|br-|veth|hassio|tailscale|utun)/.test(n)) l.push(...a.filter((x) => !x.internal && !x.address.startsWith('172.')).map((x) => x.address)); return [...new Set(l)].filter(schirm.homeIp); };
app.get('/api/admin/events/:eid/schirme', (req, res) => { res.json(screenList(req, req.ev)); });
app.post('/api/admin/events/:eid/schirme/suche', boss, async (req, res) => {
  limit('schirmsuche', 20, 60e3); const ip = str(req.body?.ip, 40);
  if (ip && !schirm.homeIp(ip)) throw new Err(400, 'Das ist keine Adresse aus dem Heimnetz. Beispiel: 192.168.1.50');
  const near = nearby(req); if (!ip && !near.length) throw new Err(409, 'Der Server kennt sein Heimnetz noch nicht. Trage die IP-Adresse des Fernsehers ein.');
  const found = await (ip ? schirm.add(ip) : schirm.search(near)); res.json({ ...screenList(req, req.ev), found });
});
const screenId = (req) => { const id = String(req.params.id); if (!schirm.screens(req.ev.id).some((x) => x.id === id)) throw new Err(404, 'Diesen Bildschirm gibt es nicht mehr.'); return id; };
app.delete('/api/admin/events/:eid/schirme/:id', boss, (req, res) => { schirm.remove(screenId(req)); res.json(screenList(req, req.ev)); });
app.post('/api/admin/events/:eid/schirme/:id/koppeln', boss, async (req, res) => {
  limit('koppeln', 12, 60e3); const id = screenId(req), pin = String(req.body?.pin ?? '').replace(/\D/g, '');
  if (!req.body?.pin) { try { await schirm.pairStart(id); } catch (e) { throw new Err(502, e.message === 'weg' ? 'Der Bildschirm antwortet nicht. Ist er eingeschaltet?' : 'Koppeln hat nicht geklappt. Erlaube am Fernseher AirPlay für alle im selben Netzwerk und versuche es noch einmal.'); } return res.json({ pin: true }); }
  try { await schirm.pairPin(id, pin || '0'); } catch (e) { throw new Err(400, e.message === 'alt' ? 'Diese PIN gilt nicht mehr. Starte das Koppeln neu.' : 'Die PIN stimmt nicht. Starte das Koppeln neu.'); }
  res.json(screenList(req, req.ev));
});
app.post('/api/admin/events/:eid/schirme/:id', (req, res) => {
  limit('senden', 30, 60e3); const { ev } = req, id = screenId(req), l = DICT.has(String(req.body?.lang)) ? String(req.body.lang) : 'de', x = schirm.screens(ev.id).find((y) => y.id === id);
  // Wer zuerst verbunden ist, behält das Gerät. Nur die Hauptverwaltung kann es nach einer Rückfrage übernehmen.
  if (x.state === 'andere' && !(isBoss(req) && req.body?.nimm === true)) throw new Err(409, 'Dieses Gerät ist schon für eine andere Veranstaltung verbunden.', { taken: true });
  speech.set(ev.id, l === 'de' ? {} : { ...english, ...words(l) }); speech.set(`${ev.id}:url`, base(req));
  sendTo(ev, id, base(req));
  res.json(screenList(req, ev));
});
app.post('/api/admin/events/:eid/schirme/:id/ende', (req, res) => { const id = screenId(req); if (schirm.screens(req.ev.id).find((y) => y.id === id).state !== 'andere' || isBoss(req)) schirm.stop(id); res.json(screenList(req, req.ev)); });
/* ---------- Alle Geräte auf einen Blick, nur für die Hauptverwaltung ---------- */
/** Wie stark ist der Rechner gerade ausgelastet? Alle fünf Sekunden gemessen und geglättet, über alle Programme darauf. */
let cores = null, cpuNow = 0;
setInterval(() => { const c = os.cpus().reduce((a, { times: t }) => ({ idle: a.idle + t.idle, all: a.all + t.user + t.nice + t.sys + t.irq + t.idle }), { idle: 0, all: 0 }); if (cores && c.all > cores.all) { const p = (1 - (c.idle - cores.idle) / (c.all - cores.all)) * 100; cpuNow = cpuNow ? cpuNow * 0.6 + p * 0.4 : p; } cores = c; }, 5000).unref();
/** Im Container kann der Arbeitsspeicher enger begrenzt sein als am ganzen Gerät */
const box4 = (f) => { try { return Number(fs.readFileSync(`/sys/fs/cgroup/${f}`, 'utf8')) || 0; } catch { return 0; } };
function memory() {
  const total = os.totalmem(), whole = { used: total - os.freemem(), total }, max = box4('memory.max'); if (!(max > 0 && max < total)) return whole;
  let cache = 0; try { cache = Number(/^inactive_file (\d+)/m.exec(fs.readFileSync('/sys/fs/cgroup/memory.stat', 'utf8'))?.[1]) || 0; } catch { /* egal */ }
  const mine = { used: Math.max(0, box4('memory.current') - cache), total: max }; return mine.used / mine.total > whole.used / whole.total ? mine : whole;
}
const strain = () => { const d = fs.statfsSync(DATA), w = waitingFor(), m = memory(); return { cpu: Math.round(cpuNow), cores: os.cpus().length, jam: jam(), mem: m, disk: { free: d.bavail * d.bsize, total: d.blocks * d.bsize, min: MIN_FREE }, streams: { now: running(), max: MOST }, work: w.fotos + w.videos, people: clients('guest', 'show').length }; };
const deviceMap = () => {
  const names = new Map(all('SELECT id, name FROM guests').map((g) => [g.id, g.name])), boxes = new Set(all('SELECT * FROM events WHERE box IS NOT NULL').map((e) => boxOf(e)?.guest));
  const seen = new Set(), guests = clients('guest', 'show').sort((a, b) => b.since - a.since).filter((c) => !boxes.has(c.guest) && !seen.has(c.guest) && seen.add(c.guest));
  return {
    now: Date.now(), address: PUBLIC_URL || null, home: homeNow() || ha.home() || null, server: strain(),
    events: all('SELECT * FROM events ORDER BY starts DESC').map((e) => ({ id: e.id, name: e.name, hex: COLORS[e.color] || COLORS.gelb, phase: phase(e), paused: e.paused || null, trip: Boolean(e.trip) })),
    devices: [
      ...clients('tv').map((c) => ({ ...plain(c), kind: 'tv' })), ...clients('box').map((c) => ({ ...plain(c), kind: 'box', guest: undefined })),
      ...schirm.everything().map((x) => ({ ...x, way: 'wlan' })),
      ...[...pairs].filter(([, p]) => !p.tv && p.seen > Date.now() - 12e3).map(([code, p]) => ({ id: p.id, kind: 'neu', code, way: p.way, dev: p.dev, since: p.at, ev: null })),
      ...guests.map((c) => ({ ...plain(c), kind: 'gast', name: names.get(c.guest) || '' })),
    ],
  };
};
app.get('/api/admin/server/geraete', admin, boss, (_req, res) => res.set('Cache-Control', 'no-store').json(deviceMap()));
const goneDevice = () => new Err(404, 'Dieses Gerät ist nicht mehr verbunden.');
app.post('/api/admin/server/geraete/:id/:act', admin, boss, (req, res) => {
  limit('geraete', 60, 60e3); const { id, act } = req.params, c = clientById(id), dev = schirm.everything().find((x) => x.id === id), wait = [...pairs.values()].find((p) => p.id === id);
  if (act === 'trennen') {
    if (dev) schirm.stop(id); else if (c?.role === 'tv') { tell(c, 'trennen', {}); setTimeout(() => c.res.end(), 1500); }
    else if (c?.role === 'box') { released.set(id, Date.now()); tell(c, 'trennen', { frei: id }); } else throw goneDevice();
  } else if (act === 'zuordnen') {
    const ev = evById(Number(req.body?.ev)); if (!ev) throw new Err(404, 'Diese Veranstaltung gibt es nicht.');
    if (wait) wait.tv = ev.tv;
    else if (dev) {
      if (!dev.paired) throw new Err(409, 'Dieses Gerät muss zuerst unter „Slideshow“ gekoppelt werden.');
      const l = DICT.has(String(req.body?.lang)) ? String(req.body.lang) : 'de'; speech.set(ev.id, l === 'de' ? {} : { ...english, ...words(l) }); speech.set(`${ev.id}:url`, base(req)); sendTo(ev, id, base(req));
    } else if (c?.role === 'tv') tell(c, 'wechsel', { tv: ev.tv });
    else if (c?.role === 'box') { ensureBox(ev); released.set(id, Date.now()); tell(c, 'wechsel', { zu: `/box/${ev.code}/${boxOf(evById(ev.id)).key}`, frei: id }); } else throw goneDevice();
  } else if (act === 'zeigen') { if (c?.role !== 'tv') throw goneDevice(); tell(c, 'zeigen', { text: str(req.body?.text, 40) }); } else throw new Err(400, 'Unbekannter Befehl');
  res.json({ ok: true });
});
/** Ein Gerät antwortet auf den Puls. Seine Kennung kennt nur es selbst. */
app.post('/api/puls/:id', (req, res) => { res.json({ ok: answer(req.params.id, req.body || {}) }); });
setInterval(() => { for (const [k, t] of released) if (t < Date.now() - 10 * 60e3) released.delete(k); }, 60e3).unref();

/* ---------- Laufzeit: starten, pausieren, verlängern, beenden ---------- */
app.post('/api/admin/events/:eid/lauf', (req, res) => {
  const { ev } = req, now = Date.now(), act = req.body?.do, id = ev.id; let { starts, ends, paused } = ev;
  if (act === 'start') {
    if (phase(ev) !== 'geplant') throw new Err(409, 'Sie läuft schon oder ist vorbei.');
    starts = ev.trip ? new Date(now).setHours(0, 0, 0, 0) : now;
    run('UPDATE challenges SET starts = starts + ?1, ends = ends + ?1 WHERE event_id = ?2 AND starts IS NOT NULL', starts - ev.starts, id);
  } else if (act === 'pause') { if (phase(ev) !== 'laeuft' || paused) throw new Err(409, 'Pausieren geht nur, solange sie läuft.'); paused = now; } else if (act === 'weiter') {
    if (!paused) throw new Err(409, 'Sie ist nicht pausiert.');
    // Laufende Countdowns bekommen die Pause gutgeschrieben, verpasste beginnen entsprechend später
    run("UPDATE challenges SET starts = CASE WHEN starts > ?1 THEN starts + ?2 ELSE starts END, ends = ends + ?2 WHERE event_id = ?3 AND state = 'active' AND ends > ?1 AND COALESCE(starts, 0) <= ?4", paused, now - paused, id, now); paused = null;
  } else if (act === 'ende') {
    if (phase(ev) !== 'laeuft') throw new Err(409, 'Sie läuft gerade nicht.');
    if (now <= starts) throw new Err(409, 'Sie hat gerade erst begonnen.');
    ends = now - 1; paused = null;
    run("UPDATE challenges SET ends = ?1 WHERE event_id = ?2 AND state = 'active' AND ends > ?1 AND COALESCE(starts, 0) <= ?1", now, id); run("UPDATE challenges SET state = 'draft' WHERE event_id = ? AND state = 'active' AND starts > ?", id, now);
  } else if (act === 'laenger') {
    if (phase(ev) === 'geplant') throw new Err(409, 'Sie hat noch nicht begonnen.');
    ends = Math.max(now, ends) + Math.round(clamp(req.body?.mins, 5, 14 * 1440, 60)) * 60e3; if (ev.trip) ends = new Date(ends).setHours(23, 59, 0, 0);
  } else throw new Err(400, 'Unbekannter Befehl');
  // Endet sie später, wandert die Löschfrist mit
  run('UPDATE events SET starts = ?1, ends = ?2, paused = ?3, purge_at = CASE WHEN purge_at IS NOT NULL AND ?2 > ends THEN purge_at + ?2 - ends ELSE purge_at END WHERE id = ?4', starts, ends, paused, id);
  keepTidy(id); pushEvent(id); pushChallenges(id); watchAccess();
  res.json({ event: adminEvent(evById(id)) });
});
app.post('/api/admin/events/:eid/remote', (req, res) => {
  if (!['next', 'prev', 'pause', 'play', 'ranking', 'challenges', 'show', 'score'].includes(req.body?.cmd)) throw new Err(400, 'Unbekannter Befehl');
  send(req.ev.id, 'remote', { cmd: req.body.cmd, id: req.body.id }, (c) => c.role === 'tv');
  const own = tvCount(req.ev.id), sent = schirm.count(req.ev.id); if (sent) steer(req.ev.id, req.body.cmd, String(req.body.id ?? ''));
  res.json({ tvs: own + sent, soon: sent > 0 && !own });
});

app.get('/api/admin/events/:eid/box', async (req, res) => res.json(await boxView(req, req.ev)));
const pushBox = (ev) => { const { pin: _p, key: _k, guest: _g, ...open } = boxOf(evById(ev.id)); send(ev.id, 'box', { box: open, print: printInfo(evById(ev.id)) }, (c) => c.role === 'box'); };
app.patch('/api/admin/events/:eid/box', async (req, res) => {
  const b = ensureBox(req.ev), x = req.body || {};
  if (['beide', 'einzel', 'collage'].includes(x.mode)) b.mode = x.mode;
  for (const [one, many, known] of [['frame', 'frames', b.own ? OWNFRAMES : FRAMES], ['filter', 'filters', FILTERS]]) {
    if (Array.isArray(x[many])) { const l = known.filter((k) => x[many].includes(k)); if (l.length) b[many] = l; }
    if (known.includes(x[one])) { b[one] = x[one]; if (!b[many].includes(x[one])) b[many] = known.filter((k) => k === x[one] || b[many].includes(k)); }
    if (!b[many].includes(b[one])) b[one] = b[many][0];
  }
  if (['vorn', 'hinten'].includes(x.cam)) b.cam = x.cam;
  if ('secs' in x) b.secs = Math.round(clamp(x.secs, 2, 10, 3));
  if (['aus', 'knopf', 'auto'].includes(x.print)) b.print = x.print;
  if ('max' in x) b.max = Math.round(clamp(x.max, 0, 2000, 36));
  if (x.renew) { b.pin = pin(); b.key = token(); run('UPDATE guests SET hash = ? WHERE id = ?', sha(b.key), b.guest); }
  saveBox(req.ev, b);
  if (x.renew) { send(req.ev.id, 'raus', {}, (c) => c.role === 'box'); kick(req.ev.id, (c) => c.role === 'box'); }
  pushBox(req.ev);
  res.json(await boxView(req, req.ev));
});
app.post('/api/admin/events/:eid/print', (req, res) => {
  if (!printerConfig()) throw new Err(409, 'Es ist noch kein Drucker eingerichtet.');
  const m = get("SELECT * FROM media WHERE id = ? AND event_id = ? AND status = 'ready'", String(req.body?.id), req.ev.id);
  if (!m) throw new Err(404, 'Das Bild gibt es nicht mehr.');
  if (held(m)) throw new Err(409, 'Gib das Bild zuerst frei.');
  enqueuePrint(req.ev.id, m.id, Math.round(clamp(req.body.copies, 1, 20, 1)));
  res.json(printState(req.ev));
});
app.post('/api/admin/events/:eid/prints/:pid', (req, res) => { run("UPDATE prints SET status = 'wait', error = NULL WHERE id = ? AND event_id = ? AND status = 'error'", Number(req.params.pid), req.ev.id); work(); res.json(printState(req.ev)); });
app.delete('/api/admin/events/:eid/prints/:pid', (req, res) => {
  if (req.params.pid === 'wartende') run("DELETE FROM prints WHERE event_id = ? AND status IN ('wait', 'error')", req.ev.id);
  else run("DELETE FROM prints WHERE id = ? AND event_id = ? AND status != 'printing'", Number(req.params.pid), req.ev.id);
  res.json(printState(req.ev));
});

/* ---------- Bericht ---------- */
app.get('/api/admin/events/:eid/bericht', (req, res) => {
  const { ev } = req, box = boxOf(ev)?.guest ?? 0, near = all('SELECT * FROM events WHERE trip = ? AND id != ? AND starts < ? ORDER BY starts DESC LIMIT 40', ev.trip, ev.id, Date.now()).filter((e) => mayEvent(req, e.id)).slice(0, 5).map((e) => ({ ...e, boxId: boxOf(e)?.guest ?? 0 }));
  res.set('Cache-Control', 'no-store').json(cached(`bericht:${ev.id}:${adminId(req)}`, () => partyReport(ev, { box, ranking: ranking(ev.id), usage: usageOf(ev.id), near })));
});
app.get('/api/admin/events/:eid/bericht/:part.csv', (req, res) => {
  const { ev } = req, part = req.params.part, l = langOf(req); if (!['gaeste', 'bilder'].includes(part)) throw new Err(404, 'Nicht gefunden');
  res.attachment(`${prefix(ev)}_${part === 'gaeste' ? slug(say(l, 'Gäste')) : slug(say(l, 'Bilder'))}.csv`).set('Cache-Control', 'no-store').type('text/csv').send(table(ev, part, ranking(ev.id), (k) => say(l, k), l));
});

/* ---------- Erinnerungsfilm ---------- */
const films = new Map();
app.post('/api/admin/events/:eid/film', (req, res) => {
  const { ev } = req, b = req.body || {};
  if (films.size) throw new Err(409, 'Es wird schon ein Film erstellt.');
  const opt = { secs: clamp(b.secs, 2, 15, 4), videoMax: clamp(b.videoMax, 3, 300, 15), names: Boolean(b.names), fav: Boolean(b.fav), blend: BLENDEN.includes(b.blend) ? b.blend : 'fade' };
  let items = all(`${MEDIA} WHERE ${PUBLIC} ${opt.fav ? 'AND m.fav = 1' : ''} ORDER BY m.taken`, ev.id);
  if (ev.stack) items = bestOf(items);
  if (!items.length) throw new Err(400, opt.fav ? 'Noch keine Favoriten markiert.' : 'Noch keine Fotos oder Videos da.');
  films.set(ev.id, 0);
  pushEvent(ev.id);
  if (ev.trip) { const days = new Map(dayPlaces(ev.id).map((d) => [d.day, d])); let at = null; for (const m of items) { const p = place(m, days); if (p && (!at || km(at, p) > 30)) { m.flight = [at, p]; at = p; } } }
  renderFilm(ev, items, opt, COLORS[ev.color], filmFile(ev), (p) => { films.set(ev.id, p); send(ev.id, 'film', { p }, (c) => c.role === 'admin'); })
    .then((dur) => run('UPDATE events SET film = ? WHERE id = ?', JSON.stringify({ id: token(), at: Date.now(), dur, count: items.length, blend: opt.blend }), ev.id))
    .catch((e) => { console.error('Film:', e.message); send(ev.id, 'film', { error: 'Der Film konnte nicht erstellt werden. Details stehen im Container-Log.' }, (c) => c.role === 'admin'); })
    .finally(() => { films.delete(ev.id); keepTidy(ev.id); pushEvent(ev.id); });
  res.json({ ok: true });
});

/* ---------- Seiten ---------- */
// Cloudflare lässt Browser .js und .css stundenlang behalten, egal was die App vorgibt. Deshalb steht der Stand
// der Dateien in ihrer Adresse (/v/<Stand>/admin.js): Nach einem Update laden alle sofort die neue Fassung.
let stamp = { at: 0, v: '' };
const version = () => { if (Date.now() - stamp.at > 3000) stamp = { at: Date.now(), v: files() }; return stamp.v; };
const files = () => sha(fs.readdirSync(PUB).filter((f) => /\.(js|css)$/.test(f)).map((f) => { const s = fs.statSync(path.join(PUB, f)); return `${f}:${s.size}:${s.mtimeMs}`; }).join()).slice(0, 12);
/* Ohne Hinweis entdeckt der Browser jede Datei erst, wenn er die vorige gelesen hat. Mit der Liste aller Bausteine lädt er sie auf einmal. */
const parts = { v: '', by: new Map() };
function chain(entry) {
  if (parts.v !== version()) { parts.v = version(); parts.by.clear(); }
  const hit = parts.by.get(entry); if (hit) return hit;
  const seen = new Set(), walk = (file) => {
    let t; try { t = fs.readFileSync(path.join(PUB, file), 'utf8'); } catch { return; }
    for (const [, x] of t.matchAll(/^(?:import|export)\b[^;]*?from '([^']+)';/gm)) { const to = x.startsWith('/') ? x.slice(1) : x.startsWith('./') ? path.posix.join(path.posix.dirname(file), x) : x.replace(/^(\.\.\/)+/, ''); if (!seen.has(to)) { seen.add(to); walk(to); } }
  };
  walk(entry); parts.by.set(entry, [...seen]); return parts.by.get(entry);
}
const page = (f) => (req, res) => {
  const v = version();
  let t = fs.readFileSync(path.join(PUB, f), 'utf8').replace(/(src|href)="\/([\w-]+\.(?:js|css))"/g, `$1="/v/${v}/$2"`);
  const entry = /src="\/v\/[^/]+\/([\w-]+\.js)"/.exec(t)?.[1], code = String(req.params.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  // Wer schon angemeldet ist, holt die Daten gleichzeitig mit der Oberfläche
  const known = f === 'admin.html' ? Boolean(req.ha || cookies(req).kr_admin) : f === 'guest.html' && Boolean(cookies(req)[`kr_${code}`]);
  if (entry) t = t.replace('</head>', () => `${known ? `<meta name="dabei" content="1">${(f === 'admin.html' ? ['/api/admin/me'] : [`/api/e/${code}`, `/api/e/${code}/state`]).map((x) => `<link rel="preload" as="fetch" crossorigin href="${x}">`).join('')}` : ''}${chain(entry).map((x) => `<link rel="modulepreload" href="/${/^[\w-]+\.js$/.test(x) && x !== 'sprache.js' ? `v/${v}/` : ''}${x}">`).join('')}</head>`);
  // In Home Assistant liegt die Seite unter einem eigenen Pfad
  if (req.ha) t = t.replace(/(src|href)="\//g, `$1="${req.ha.path}/`).replace('</head>', `<meta name="pfad" content="${req.ha.path}"><meta name="direkt" content="${ha.direct()}"></head>`);
  res.set('Cache-Control', 'no-store').type('html').send(t);
};
app.get('/v/:v/:file', (req, res, next) => {
  if (!/^[\w-]+\.(js|css)$/.test(req.params.file)) return next();
  if (req.ha && /\.css$/.test(req.params.file)) {
    let t; try { t = fs.readFileSync(path.join(PUB, req.params.file), 'utf8'); } catch { return next(); }
    return res.set('Cache-Control', 'no-cache').type('css').send(t.replaceAll('url(/', `url(${req.ha.path}/`));
  }
  if (req.ha && req.params.file === 'i18n.js') return res.set('Cache-Control', 'no-cache').type('js').send(fs.readFileSync(path.join(PUB, 'i18n.js'), 'utf8').replace("'/sprache.js'", `'${req.ha.path}/sprache.js'`));
  res.set('Cache-Control', req.params.v === version() ? 'public, max-age=31536000, immutable' : 'no-store');
  if (small(req, res, path.join(PUB, req.params.file))) return;
  res.sendFile(path.join(PUB, req.params.file), { cacheControl: false }, (e) => { if (e && !res.headersSent) { res.set('Cache-Control', 'no-store'); next(new Err(404, 'Nicht gefunden')); } });
});
// Fehler aus dem Browser, damit sie sich später nachvollziehen lassen
app.post('/api/fehler', (req, res) => {
  limit(`fehler:${ipOf(req)}`, 10, 10 * 60e3); limit('fehler', 200, 60 * 60e3);
  // Gemerkt wird nur die Nummer der Veranstaltung, nicht ihr Code
  const c = String(req.body?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12), nr = Number(req.body?.ev) || 0, ev = (c && get('SELECT id FROM events WHERE code = ?', c)?.id) || (nr && isAdmin(req) && mayEvent(req, nr) ? nr : undefined);
  note('browser', { ev, text: clean(str(req.body?.text, 400)), wo: clean(str(req.body?.wo, 200)).replace(/\/v\/[^/]+/, ''), seite: str(req.body?.seite, 20), geraet: device(req.get('user-agent')) });
  res.json({ ok: true });
});
app.get('/api/health', (req, res) => { if (same(String(req.get('x-knipsrunde-selbst') || ''), weg.SECRET)) weg.mark(clientIp(req)); res.json({ ok: Boolean(get('SELECT 1 x')), i: aussen.PROOF }); });
const icons = (c) => [
  { src: `/icons/${c}-192.png`, sizes: '192x192', type: 'image/png' }, { src: `/icons/${c}-512.png`, sizes: '512x512', type: 'image/png' },
  { src: `/icons/${c}-maske.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
];
// Jede Veranstaltung ist eine eigene App. Die Startadresse trägt den Gast mit, weil das iPhone
// der App auf dem Home-Bildschirm die Cookies aus Safari nicht mitgibt.
app.get('/e/:code/app.webmanifest', event, (req, res) => {
  const { ev } = req, t = String(req.query.t || ''), home = `/e/${ev.code}`;
  const known = guestBy(t, ev.id);
  res.set('Cache-Control', 'private, no-store').type('application/manifest+json').json({
    id: home, name: ev.name, short_name: ev.name.slice(0, 14).trim(), lang: 'de', start_url: known ? `${home}?g=${t}` : home, scope: home,
    display: 'standalone', background_color: COLORS[ev.color], theme_color: COLORS[ev.color], icons: icons(ev.color),
  });
});
app.get('/admin.webmanifest', (_req, res) => res.type('application/manifest+json').json({
  id: '/admin', name: 'Knipsrunde Verwaltung', short_name: 'Knipsrunde', lang: 'de', start_url: '/admin', scope: '/admin',
  display: 'standalone', background_color: '#edf0f7', theme_color: '#edf0f7', icons: icons('gelb'),
}));
// Seitenaufrufe über die unverschlüsselte Heimnetz-Adresse auf https umleiten. Wer dort schon Gast ist,
// bleibt derselbe Gast. Notausgang bei Internetausfall: einmal ?lokal=1 anhängen.
app.get(['/', '/admin', '/box', '/box/:code/:key', '/e/:code/box', '/tv', '/tv/:token', '/e/:code'], (req, res, next) => {
  if (!SECURE || req.ha || req.get('host') === SECURE.host || req.get('cf-connecting-ip') || (!ADMIN_PASSWORD && !storedPw())) return next();
  if (req.query.lokal) { setCookie(req, res, 'kr_lokal', '1', 1); return next(); }
  if (cookies(req).kr_lokal) return next();
  // Direkter Weg im WLAN, oder das Internet ist gerade weg: hier bleiben
  // Die Kamera gibt es nur über https, für die Fotobox gilt der direkte Weg deshalb nicht
  const isBox = /^\/box(\/|$)|^\/e\/[^/]+\/box\/?$/.test(req.path);
  if ((!isBox && req.params.code && (req.query.direkt || cookies(req).kr_direkt)) || weg.down()) return next();
  // Ist der Zugang von außen gerade zu, führt der Umweg ins Leere
  const zu = aussen.state(); if (zu.step === 'pause' || (!rulesNow().admin && /^\/admin/.test(req.path)) || (FIXED_URL && !lage().open && !/^\/admin/.test(req.path))) return next();
  const to = new URL(req.originalUrl.replace(/^\/+/, '/'), SECURE);
  const c = String(req.params.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), t = cookies(req)[`kr_${c}`];
  if (isBox) { const k = cookies(req)[`kb_${c}`]; if (c && k && !req.params.key) to.pathname = `/box/${c}/${k}`; } else if (c && t && !req.query.g) to.searchParams.set('g', t);
  res.set('Cache-Control', 'no-store').redirect(to.href);
});
/* Sprache des Geräts: Fehlende Texte einer Sprache erscheinen auf Englisch */
const words = (l) => JSON.parse(fs.readFileSync(new URL(`./sprachen/${l}.json`, import.meta.url), 'utf8'));
const LANGS = ['de', 'en', ...fs.readdirSync(new URL('./sprachen/', import.meta.url)).map((f) => f.replace('.json', '')).filter((l) => l !== 'en')];
const english = words('en');
const DICT = new Map(LANGS.map((l) => [l, `export const lang = '${l}', dict = ${JSON.stringify(l === 'de' ? {} : l === 'en' ? english : { ...english, ...words(l) })};`]));
function langOf(req) {
  const own = cookies(req).sprache, wanted = DICT.has(own) ? [own] : req.get('accept-language') ? req.acceptsLanguages() : ['de']; // Selbst gewählt geht vor Gerät
  return wanted.map((x) => x.toLowerCase().split('-')[0]).find((x) => DICT.has(x)) || (wanted[0] === '*' ? 'de' : 'en');
}
app.get('/sprache.js', (req, res) => {
  const l = langOf(req);
  res.set({ 'Cache-Control': 'private, no-cache', Vary: 'Accept-Language, Cookie' }); ready(req, res, `sprache:${l}`, DICT.get(l), 'js');
});
app.get('/api/ueber', (_req, res) => res.json({ ...ABOUT, name: kv('name') || '', impressum: Boolean(kv('impressum')), datenschutz: Boolean(kv('datenschutz')) }));
app.get('/api/rechtliches', (_req, res) => res.set('Cache-Control', 'no-store').json({ impressum: kv('impressum') || '', datenschutz: kv('datenschutz') || '' }));
app.get(['/impressum', '/datenschutz'], page('rechtliches.html'));
app.get('/ueber', page('ueber.html'));
app.get('/handytest', page('handytest.html'));
app.get('/hilfe', page('hilfe.html'));
app.get('/', page('index.html'));
app.get('/e/:code', (req, res, next) => {
  const c = req.params.code.toUpperCase().replace(/[^A-Z0-9]/g, ''), t = String(req.query.g || '');
  if (!t) return next();
  const e = get('SELECT id FROM events WHERE code = ?', c), g = e && guestBy(t, e.id); if (g) setCookie(req, res, `kr_${c}`, t, 400);
  if (g && req.query.direkt && !foreign(req)) { weg.direct.add(g.id); setCookie(req, res, 'kr_direkt', '1', 30); }
  res.set('Cache-Control', 'no-store').redirect(`/e/${c}`);
}, page('guest.html'));
app.get('/e/:code/reise', page('reise.html'));
app.get('/admin', page('admin.html'));
app.get(['/tv', '/tv/:token', '/e/:code/live'], page('tv.html'));
app.get(['/box', '/e/:code/box'], page('box.html'));
// Auf dem Home-Bildschirm des iPhones fehlen die Cookies aus Safari. Die Startadresse meldet die Fotobox deshalb selbst an.
const boxApp = (start) => ({
  id: '/box', name: 'Knipsrunde Fotobox', short_name: 'Fotobox', lang: 'de', start_url: start, scope: '/',
  display: 'fullscreen', background_color: '#14172c', theme_color: '#14172c', icons: icons('koralle'),
});
app.get('/box.webmanifest', (_req, res) => res.type('application/manifest+json').json(boxApp('/box')));
app.get('/api/e/:code/box/app.webmanifest', event, box, (req, res) => res.set('Cache-Control', 'private, no-store').type('application/manifest+json').json(boxApp(`/box/${req.ev.code}/${req.box.key}`)));
app.use((req, res, next) => { // Texte und Vektorbilder verkleinert, alles andere liefert express.static
  if (!['GET', 'HEAD'].includes(req.method) || !/^\/[\w./-]+\.(js|css|svg|md|txt|json)$/.test(req.path) || req.path.includes('..')) return next();
  res.set('Cache-Control', 'no-cache'); if (!small(req, res, path.join(PUB, req.path))) next();
});
app.use(express.static(PUB, { index: false, setHeaders: (res, f) => res.set('Cache-Control', /fonts|icon/.test(f) ? 'public, max-age=604800' : 'no-cache') }));
app.use((_req, _res, next) => next(new Err(404, 'Nicht gefunden')));
app.use((e, req, res, _next) => {
  if (!e.status || e.status >= 500) if (!(e instanceof Err) && !req.destroyed) console.error(req.method, req.path, e);
  if (res.headersSent) return res.destroy();
  res.status(e.status || 500).json({ error: e instanceof Err ? e.message : 'Da ist etwas schiefgegangen. Bitte noch einmal versuchen.', ...e.extra });
});

migrate(() => { const f = path.join(DATA, 'knipsrunde-vor-1.2.db'); if (!fs.existsSync(f)) db.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`); console.log('Archiv wird auf die neue Struktur umgestellt.'); });
// Einmalig: Aufnahmedatum für Bilder nachtragen, die vor Version 1.5 hochgeladen wurden
{
  const moved = new Map(); let n = 0;
  const safe = path.join(DATA, 'knipsrunde-vor-1.5.db');
  if (get('SELECT 1 x FROM media WHERE dated = 0') && !fs.existsSync(safe)) db.exec(`VACUUM INTO '${safe.replace(/'/g, "''")}'`);
  for (const m of all('SELECT * FROM media WHERE dated = 0')) {
    const f = fileOf(m, 'orig');
    if (!fs.existsSync(f)) continue;
    const taken = await takenAt(f, m.type, m.ext, m.taken, m.created);
    if (Math.floor(taken / 1000) !== Math.floor(m.taken / 1000)) moved.set(m.event_id, (moved.get(m.event_id) || 0) + 1);
    run('UPDATE media SET taken = ?, dated = 1 WHERE id = ?', taken, m.id); n++;
  }
  for (const id of moved.keys()) try { tidy(id); } catch (e) { console.error('Archiv:', e.message); }
  if (n) console.log(`Aufnahmedatum geprüft: ${n} Dateien, ${[...moved.values()].reduce((a, b) => a + b, 0)} neu eingeordnet.`);
}
for (const d of await fsp.readdir(INTERN)) await fsp.rm(path.join(INTERN, d, 'film-tmp'), { recursive: true, force: true });
await sweep();
hourly().catch((e) => console.error('Aufräumen:', e));
setInterval(() => hourly().catch((e) => console.error(e)), 3600e3).unref();
resume();
work();
// Zeitplan der Challenges: im richtigen Moment starten und beenden
let ticked = Date.now(), lastLook = Date.now();
setInterval(() => {
  const from = ticked, now = ticked = Date.now();
  const due = all("SELECT * FROM challenges WHERE state = 'active' AND event_id NOT IN (SELECT id FROM events WHERE paused IS NOT NULL) AND ((starts > ?1 AND starts <= ?2) OR (ends > ?1 AND ends <= ?2))", from, now);
  for (const id of new Set(due.map((c) => c.event_id))) pushChallenges(id);
  for (const c of due) if (c.starts > from && c.starts <= now && phase(evById(c.event_id)) !== 'geplant') { send(c.event_id, 'blitz', chView(c)); pushTask(c); }
  const M5 = 5 * 6e4; for (const c of all("SELECT * FROM challenges WHERE state = 'active' AND event_id NOT IN (SELECT id FROM events WHERE paused IS NOT NULL) AND starts > ? AND starts <= ?", from + M5, now + M5)) pushTask(c, true);
  if (now - lastLook >= 20e3) { party(lastLook, now); lastLook = now; }
}, 1000).unref();
// Rund um die Feier: am Vortag, zum Beginn und bevor die Galerie schließt
function party(from, now) {
  const hit = (t) => t > from && t <= now, DAY1 = 864e5;
  for (const ev of all('SELECT * FROM events WHERE (starts > ?1 AND starts <= ?2) OR gallery_until > ?1', from, now + 2 * DAY1)) {
    if (hit(ev.starts - DAY1)) notify(ev, 'feier', (l) => ({ title: ev.name, body: say(l, 'Morgen ist es so weit. Lade dein Handy auf!'), tag: 'feier' }), { ttl: 6 * 3600 });
    if (hit(ev.starts)) notify(ev, 'feier', (l) => ({ title: ev.name, body: say(l, 'Es geht los. Knips mit!'), tag: 'feier' }), { ttl: 3600 });
    if (ev.gallery_until && hit(ev.gallery_until - 3 * DAY1 - 6 * 36e5)) notify(ev, 'feier', (l) => ({ title: ev.name, body: say(l, 'Die Galerie schließt in drei Tagen. Lade deine Lieblingsbilder herunter.'), tag: 'galerie' }), { ttl: DAY1 / 1000 });
  }
}
backfillGeo(fileOf).then(() => backfill((id) => pushMedia(id))).catch((e) => console.error('Nachrechnen:', e));
aussen.init({ app, closed: !lage().open && Boolean(kv('tunnel_url')), on: kv('tunnel') === '1', url: kv('tunnel_url') || '', save: (u) => setKv('tunnel_url', u || null), changed: () => all('SELECT id FROM events').forEach((e) => pushEvent(e.id)) });
setExtra(() => ({ live: countAll(), wartet: waitingFor() }));
const server = app.listen(PORT, () => console.log(`Knipsrunde läuft auf Port ${PORT}${PUBLIC_URL ? `, öffentlich: ${PUBLIC_URL}` : ''}`));
server.requestTimeout = 0;
const gate = await ha.init({ app, host: kv('ha_host'), save: (h) => setKv('ha_host', h) });
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { aussen.quit(); flush(); flushUsage(); gate?.closeAllConnections(); gate?.close(); server.closeAllConnections(); server.close(() => { db.close(); process.exit(0); }); });

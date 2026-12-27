// Push-Meldungen (Web Push nach RFC 8030, 8188, 8291 und 8292), ohne fremde Bibliothek.
// Der Inhalt wird für das Gerät verschlüsselt. Apple, Google und Mozilla stellen nur zu und können ihn nicht lesen.
import crypto from 'node:crypto';
import { all, db, get, run } from './db.js';

db.exec(`CREATE TABLE IF NOT EXISTS push (id INTEGER PRIMARY KEY AUTOINCREMENT, guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, topics TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'de', created INTEGER NOT NULL, UNIQUE (guest_id, endpoint));`);
export const TOPICS = ['aufgaben', 'feier'];
// Nur die Zustelldienste der Browser. Sonst könnte ein Gast den Server beliebige Adressen aufrufen lassen.
const HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/, TEST = process.env.PUSH_TEST || '';
const b64 = (b) => Buffer.from(b).toString('base64url'), raw = (s) => Buffer.from(String(s || ''), 'base64url');
let keys = null, subject = () => 'https://github.com/';
/** o: { load, save, subject } */
export function initPush(o) {
  subject = o.subject; const k = o.load(); if (k) { keys = JSON.parse(k); return; }
  const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' }), jwk = privateKey.export({ format: 'jwk' });
  keys = { jwk, pub: b64(Buffer.concat([Buffer.from([4]), raw(jwk.x), raw(jwk.y)])) }; o.save(JSON.stringify(keys));
}
export const pushKey = () => keys?.pub || '';
const signs = new Map();
function ticket(aud) {
  const old = signs.get(aud); if (old && old.until > Date.now()) return old.t;
  const head = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), body = b64(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject() })), sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key: crypto.createPrivateKey({ key: keys.jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' });
  const t = `${head}.${body}.${b64(sig)}`; signs.set(aud, { t, until: Date.now() + 10 * 36e5 }); return t;
}
const hkdf = (salt, ikm, info, n) => Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, n));
export function seal(text, p256dh, auth) {
  const ua = raw(p256dh), me = crypto.createECDH('prime256v1'), pub = me.generateKeys(), shared = me.computeSecret(ua), salt = crypto.randomBytes(16);
  const ikm = hkdf(raw(auth), shared, Buffer.concat([Buffer.from('WebPush: info\0'), ua, pub]), 32), key = hkdf(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), nonce = hkdf(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12);
  const c = crypto.createCipheriv('aes-128-gcm', key, nonce), data = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]), rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([pub.length]), pub, data]);
}
/** Anmeldung eines Geräts prüfen und speichern. Liefert false, wenn etwas nicht stimmt. */
export function subscribePush(guest, b) {
  let u; try { u = new URL(b?.sub?.endpoint); } catch { return false; }
  if (!(u.protocol === 'https:' && !u.port && HOSTS.test(u.hostname)) && !(TEST && u.origin === TEST) || u.href.length > 1000) return false;
  const k = b.sub.keys || {}; if (raw(k.p256dh).length !== 65 || raw(k.p256dh)[0] !== 4 || raw(k.auth).length !== 16) return false;
  try { crypto.createECDH('prime256v1').generateKeys() && crypto.ECDH.convertKey(raw(k.p256dh), 'prime256v1'); } catch { return false; }
  const topics = TOPICS.filter((t) => b.topics?.includes(t)); if (!topics.length) { unsubscribePush(guest, u.href); return true; }
  run('INSERT INTO push (guest_id, endpoint, p256dh, auth, topics, lang, created) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (guest_id, endpoint) DO UPDATE SET topics = excluded.topics, lang = excluded.lang, p256dh = excluded.p256dh, auth = excluded.auth', guest, u.href, k.p256dh, k.auth, topics.join(), /^[a-z]{2}$/.test(b.lang) ? b.lang : 'de', Date.now());
  // Höchstens fünf Geräte je Gast, die ältesten fallen weg
  run('DELETE FROM push WHERE guest_id = ?1 AND id NOT IN (SELECT id FROM push WHERE guest_id = ?1 ORDER BY id DESC LIMIT 5)', guest); return true;
}
export const unsubscribePush = (guest, endpoint) => run('DELETE FROM push WHERE guest_id = ? AND endpoint = ?', guest, String(endpoint || ''));
async function post(s, msg, ttl) {
  try {
    const u = new URL(s.endpoint), r = await fetch(s.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12e3), headers: { TTL: String(ttl), Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: `vapid t=${ticket(u.origin)}, k=${keys.pub}` }, body: seal(JSON.stringify(msg), s.p256dh, s.auth) });
    await r.arrayBuffer().catch(() => {}); if ([404, 410].includes(r.status)) run('DELETE FROM push WHERE id = ?', s.id); else if (!r.ok) console.error('Push:', u.hostname, r.status);
  } catch (e) { console.error('Push:', e.message); }
}
/** An alle angemeldeten Gäste einer Feier. make(lang) liefert { title, body, tag }, only schränkt auf Gäste ein. */
export async function notify(ev, topic, make, { ttl = 1800, only = () => true } = {}) {
  const list = all('SELECT p.*, g.age, g.ageset FROM push p JOIN guests g ON g.id = p.guest_id WHERE g.event_id = ?', ev.id).filter((s) => (!topic || s.topics.split(',').includes(topic)) && only(s));
  const next = async () => { for (let s; (s = list.shift());) await post(s, { ...make(s.lang), url: `/e/${ev.code}` }, ttl); };
  await Promise.all(Array.from({ length: 8 }, next));
}
export const pushCount = (ev) => get('SELECT COUNT(DISTINCT p.guest_id) n FROM push p JOIN guests g ON g.id = p.guest_id WHERE g.event_id = ?', ev).n;

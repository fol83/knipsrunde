// Passkeys (WebAuthn) ohne Zusatzpaket: Prüfung nach https://www.w3.org/TR/webauthn-3/
import crypto from 'node:crypto';
import { onPublicUrl } from './config.js';

/** Passkeys hängen an einer festen Adresse und brauchen https (localhost nur für Tests) */
export let RP = null;
onPublicUrl((url) => { const home = url ? new URL(url) : null; RP = home && (home.protocol === 'https:' || home.hostname === 'localhost') ? { id: home.hostname, host: home.host, origin: home.origin } : null; });

const open = new Map();
export function challenge(kind) {
  for (const [k, c] of open) if (c.at < Date.now() - 5 * 60e3) open.delete(k);
  if (open.size > 1000) open.delete(open.keys().next().value);
  const c = crypto.randomBytes(32).toString('base64url');
  open.set(c, { kind, at: Date.now() });
  return c;
}
const buf = (s) => Buffer.from(String(s || ''), 'base64url');
const sha256 = (b) => crypto.createHash('sha256').update(b).digest();

/** Prüft Herkunft, Einmal-Aufgabe und dass der Mensch sich am Gerät ausgewiesen hat. Liefert die Rohdaten oder null. */
function common(r, kind, type) {
  const client = buf(r?.clientDataJSON), auth = buf(r?.authenticatorData);
  let c; try { c = JSON.parse(client.toString('utf8')); } catch { return null; }
  const o = open.get(c.challenge); open.delete(c.challenge);
  if (!o || o.kind !== kind || o.at < Date.now() - 5 * 60e3) return null;
  if (c.type !== type || c.origin !== RP.origin || c.crossOrigin === true) return null;
  if (auth.length < 37 || !auth.subarray(0, 32).equals(sha256(RP.id))) return null;
  if ((auth[32] & 0x05) !== 0x05) return null; // anwesend und geprüft (Gesicht, Finger oder PIN)
  return { client, auth, count: auth.readUInt32BE(33) };
}
const ALGS = { '-7': ['ec', 'sha256'], '-257': ['rsa', 'sha256'], '-8': ['ed25519', null] };
const keyOf = (spki, alg) => {
  const key = crypto.createPublicKey({ key: buf(spki), format: 'der', type: 'spki' });
  if (key.asymmetricKeyType !== ALGS[alg]?.[0]) throw new Error('Schlüsselart passt nicht');
  if (alg === -7 && key.asymmetricKeyDetails.namedCurve !== 'prime256v1') throw new Error('Kurve passt nicht');
  return key;
};
export function register(r) {
  const x = common(r, 'neu', 'webauthn.create');
  if (!x || !(x.auth[32] & 0x40) || x.auth.length < 55) return null;
  const len = x.auth.readUInt16BE(53), id = x.auth.subarray(55, 55 + len).toString('base64url');
  if (!len || id !== r.id) return null;
  const alg = Number(r.alg);
  try { keyOf(r.publicKey, alg); } catch { return null; }
  return { id, key: String(r.publicKey), alg, count: x.count };
}
/** `saved` ist der gespeicherte Passkey. Liefert den neuen Zählerstand oder null. */
export function verify(r, saved) {
  const x = common(r, 'login', 'webauthn.get');
  if (!x || !saved) return null;
  let ok = false;
  try { ok = crypto.verify(ALGS[saved.alg][1], Buffer.concat([x.auth, sha256(x.client)]), keyOf(saved.key, saved.alg), buf(r.signature)); } catch { return null; }
  if (!ok || ((x.count || saved.count) && x.count <= saved.count)) return null; // Zähler läuft rückwärts: Kopie
  return x.count;
}

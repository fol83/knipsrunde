// Umschalten zwischen Heimnetz und öffentlicher Adresse: Ist die öffentliche gerade erreichbar? Sitzt ein Gast im selben WLAN?
import crypto from 'node:crypto';
import https from 'node:https';

export const SECRET = crypto.randomBytes(18).toString('base64url');
const here = new Map(), DAY = 864e5; let proven = false, fails = 0, last = 0;
/** IPv6-Anschlüsse teilen sich die vordere Hälfte der Adresse, bei IPv4 ist sie ganz gleich */
export function net(ip) {
  ip = String(ip || '').trim().replace(/^::ffff:(?=\d+\.)/i, '').replace(/%.*$/, ''); if (/^\d+(\.\d+){3}$/.test(ip)) return ip; if (!ip.includes(':')) return '';
  const [a, b] = ip.toLowerCase().split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : []; const all = b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill('0'), ...r];
  return all.slice(0, 4).map((x) => parseInt(x || '0', 16).toString(16)).join(':');
}
/** Die App ruft sich selbst über die öffentliche Adresse auf. Von wo der Aufruf ankommt, ist die Adresse des eigenen Anschlusses. */
export const mark = (ip) => { const n = net(ip); if (n) here.set(n, Date.now()); };
/** Ohne eigene Adresse lässt sich nicht sagen, wer unterwegs ist */
export const knows = () => here.size > 0;
export const sameNet = (ip) => { const t = here.get(net(ip)); return Boolean(t && Date.now() - t < DAY); };
/** Erst wenn sie schon einmal geklappt hat, gilt ein Ausfall als Ausfall. Manche Router können die eigene Adresse nie von innen aufrufen. */
export const down = () => proven && fails >= 2;
const via = (url, family) => new Promise((ok) => { const r = https.get(`${url}/api/health`, { family, timeout: 8000, headers: { 'x-knipsrunde-selbst': SECRET } }, (s) => { s.resume(); ok(s.statusCode === 200); }); r.on('error', () => ok(false)); r.on('timeout', () => { r.destroy(); ok(false); }); });
export async function check(url, proof) {
  if (!url?.startsWith('https://')) { proven = false; fails = 0; return; }
  let good = false; try { const r = await fetch(`${url}/api/health`, { redirect: 'manual', headers: { 'x-knipsrunde-selbst': SECRET }, signal: AbortSignal.timeout(8000) }); good = r.ok && (await r.json()).i === proof; } catch { /* nicht erreichbar */ }
  if (good) { proven = true; fails = 0; if (Date.now() - last > 36e5) { last = Date.now(); via(url, 4); via(url, 6); } } else fails++;
}
/** Welche Gäste den direkten Weg schon einmal geschafft haben */
export const direct = new Set();

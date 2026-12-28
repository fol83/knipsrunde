// Fernseher, die der Server selbst ansteuert: finden, koppeln, Slideshow senden und beenden. Google Cast und AirPlay teilen sich diese Liste.
import net from 'node:net';
import { get, run } from './db.js';
import { airplayInfo, airplayReady, job } from './airplay.js';
import { Cast, castInfo } from './cast.js';
import { note } from './protokoll.js';

const HOME = /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}(\.\d{1,3})?$/, PORTS = { cast: Number(process.env.CAST_PORT) || 8009, airplay: Number(process.env.AIRPLAY_PORT) || 7000 };
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
export const homeIp = (s) => typeof s === 'string' && net.isIPv4(s) && (HOME.test(s) || (process.env.BILDSCHIRM_TEST && s.startsWith('127.')));
const load = () => JSON.parse(get("SELECT v FROM kv WHERE k = 'bildschirme'")?.v || '[]'), save = (l) => run("INSERT INTO kv VALUES ('bildschirme', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", JSON.stringify(l.slice(0, 40)));
const live = new Map(), pairing = new Map(); // je Gerät: laufende Sendung, offene Kopplung
let notify = () => {}; export const setOnScreens = (fn) => { notify = fn; };

const knock = (ip, port, ms = 900) => new Promise((ok) => { const s = net.connect({ host: ip, port }); const end = (r) => { s.destroy(); ok(r); }; s.setTimeout(ms, () => end(false)); s.on('connect', () => end(true)); s.on('error', () => end(false)); });
/** Manche Geräte, zum Beispiel Fire TV, nutzen denselben Anschluss für etwas anderes */
async function speaksCast(ip) { const c = new Cast(ip, PORTS.cast); try { await c.connect(); return Boolean((await c.ask('receiver-0', 'receiver', { type: 'GET_STATUS' }, 4000)).status); } catch { return false; } finally { c.close(); } }
/** Was steht hinter dieser Adresse? */
async function look(ips) {
  const hits = []; let i = 0;
  await Promise.all(Array.from({ length: Math.min(96, ips.length) }, async () => { while (i < ips.length) { const ip = ips[i++]; for (const [kind, port] of Object.entries(PORTS)) if (await knock(ip, port)) hits.push({ ip, kind }); } }));
  const out = []; for (const h of hits.filter((x) => x.kind === 'cast')) { const d = await speaksCast(h.ip) && await castInfo(h.ip); if (d) out.push({ id: `cast-${h.ip}`, kind: 'cast', ip: h.ip, name: d.name || `Chromecast ${h.ip}`, model: d.model }); }
  if (airplayReady()) for (const d of await airplayInfo(hits.filter((x) => x.kind === 'airplay').map((x) => ({ ip: x.ip, port: PORTS.airplay })))) {
    if (/^(AudioAccessory|AirPort|Mac)/.test(d.model) || !video(d.features)) continue; // Lautsprecher und Rechner sind keine Bildschirme
    out.push({ id: `airplay-${d.id.replace(/[^\w]/g, '').toLowerCase()}`, kind: 'airplay', ip: d.ip, port: d.port, name: d.name, model: d.model });
  }
  return { out, checked: hits.filter((x) => x.kind === 'cast').map((x) => x.ip) };
}
const video = (f) => { const [lo, hi = '0'] = String(f).split(','); return Boolean((Number(lo) & 1) || (Number(hi) & (1 << 17)) || (Number(hi) & 2)); };
function merge(found, checked = []) { const l = load().filter((y) => y.kind !== 'cast' || !checked.includes(y.ip) || live.has(y.id) || found.some((d) => d.id === y.id)); for (const d of found) { const x = l.find((y) => y.id === d.id); if (x) Object.assign(x, d); else l.push(d); } save(l); return found.length; }
/** Durchsucht das Heimnetz des Servers. Zwei benachbarte Bereiche, weil manche Netze doppelt so groß sind. */
let busy = null;
export const search = (near) => (busy ??= (async () => {
  const nets = new Set(); for (const ip of near) if (homeIp(ip)) { const p = ip.split('.').map(Number); for (const c of [p[2] & 254, p[2] | 1]) nets.add(`${p[0]}.${p[1]}.${c}`); if (nets.size >= 4) break; }
  const r = await look([...nets].flatMap((n) => (n.startsWith('127.') ? [`${n}.1`] : Array.from({ length: 254 }, (_, i) => `${n}.${i + 1}`))));
  return merge(r.out, r.checked);
})().finally(() => { busy = null; }));
export const add = async (ip) => { const r = await look([ip]); return merge(r.out, r.checked); };
export function remove(id) { stop(id); save(load().filter((x) => x.id !== id)); }
export const screens = (ev) => load().map((x) => { const s = live.get(x.id); return { id: x.id, kind: x.kind, name: x.name, model: x.model, ip: x.ip, paired: x.kind === 'cast' || Boolean(x.key), state: s ? (s.ev === ev ? s.state : 'andere') : null, ev: s?.ev ?? null, since: s?.from ?? null, error: fails.get(x.id) || null }; });
const fails = new Map();
/** Alle bekannten Geräte samt Veranstaltung, für die Übersicht unter „Server“ */
export const everything = () => load().map((x) => { const s = live.get(x.id); return { id: x.id, kind: x.kind, name: x.name, dev: x.model || '', ip: x.ip, paired: x.kind === 'cast' || Boolean(x.key), ev: s?.ev ?? null, state: s?.state || null, since: s?.from ?? null, mbit: s?.mbit ?? null, late: Math.round(s?.late || 0), error: fails.get(x.id) || null }; });
/** Ein Stück mit zwei Sekunden Bild ist beim Gerät angekommen. Dauert das länger als zwei Sekunden, stockt dort die Slideshow. */
export function speed(id, bytes, ms) {
  const s = live.get(id); if (!s) return; if (ms > 15 && bytes > 1e5) { const m = Math.min(1000, bytes * 8 / ms / 1000); s.mbit = Math.round((s.mbit ? s.mbit * 0.7 + m * 0.3 : m) * 10) / 10; }
  s.late = ms > 2000 ? Math.min(9, s.late + 1) : Math.max(0, s.late - 0.2);
}

/* ---------- Koppeln: Der Fernseher zeigt eine PIN ---------- */
export const pairStart = (id) => new Promise((ok, no) => {
  const d = load().find((x) => x.id === id && x.kind === 'airplay'); if (!d) return no(new Error('fehlt')); pairing.get(id)?.j.stop();
  const p = { wait: null }; pairing.set(id, p);
  p.j = job({ do: 'koppeln', ip: d.ip, port: d.port }, {
    onLine: (r) => { if (r.pin) ok(); else if (r.credentials) { save(load().map((x) => (x.id === id ? { ...x, key: r.credentials } : x))); fails.delete(id); p.wait?.ok(); } else if (r.error) { p.failed = r.error; console.log('Koppeln:', r.detail || r.error); p.wait?.no(new Error('pin')); no(new Error(r.error)); } },
    onClose: () => { if (pairing.get(id) === p) pairing.delete(id); p.wait?.no(new Error('pin')); no(new Error('weg')); },
  });
});
export const pairPin = (id, pin) => new Promise((ok, no) => { const p = pairing.get(id); if (!p || p.j.over) return no(new Error('alt')); p.wait = { ok, no }; p.j.say(pin); });

/* ---------- Senden ---------- */
/** Das Gerät holt den Strom unter einer eigenen Adresse ab. Daran sieht der Server, ob wirklich etwas läuft. */
export function fetched(id, piece) { const s = live.get(id); if (!s) return; s.alive = Date.now(); if (!piece) return; s.seen = Date.now(); if (!s.trial && s.state !== 'laeuft') { s.state = 'laeuft'; s.since ??= Date.now(); notify(s.ev); } }
/** Schreibt die ersten Abrufe eines Geräts mit, damit sich Störungen finden lassen */
export function trace(id, kind, text, res) { const s = live.get(id); if (!s) return; const t = (s.trace ??= {}); if ((t[kind] = (t[kind] || 0) + 1) > 2) return; res.on('close', () => console.log('Abruf:', text, res.statusCode, res.writableFinished ? '' : 'abgebrochen')); }
export function stop(id, why) {
  const s = live.get(id); if (!s) return; s.off = true; live.delete(id); remember(); s.j?.stop(); s.film?.close();
  if (s.c) { const c = s.c; c.onEnd = () => {}; (async () => { if (!c.s?.destroyed) await c.stop(); })().catch(() => {}).finally(() => c.close()); }
  if (why) { fails.set(id, why); note('geraet', { ev: s.ev, text: `${id.startsWith('cast-') ? 'Chromecast' : 'AirPlay'}: ${why}` }); } notify(s.ev);
}
export const count = (ev) => { let n = 0; for (const s of live.values()) if (s.ev === ev && s.state === 'laeuft') n++; return n; };
export const stopEvent = (ev) => { for (const [id, s] of live) if (s.ev === ev) stop(id); };
/** links: Adressen für den Strom, die beste zuerst. Klappt die Heimadresse nicht, probiert er die öffentliche. */
/** Laufende Sendungen übersteht ein Neustart oder Update: Sie beginnen danach von selbst wieder. */
const remember = () => run("INSERT INTO kv VALUES ('sendungen', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", JSON.stringify({ at: Date.now(), l: [...live].map(([id, s]) => [id, s.ev]) }));
export const setOnBoot = (fn) => { let o = null; try { o = JSON.parse(get("SELECT v FROM kv WHERE k = 'sendungen'")?.v || 'null'); } catch { /* egal */ } if (o?.l?.length && Date.now() - o.at < 12 * 36e5) setTimeout(() => { for (const [id, ev] of o.l) if (!live.has(id) && load().some((x) => x.id === id)) { console.log('Sendung wird fortgesetzt.'); fn(id, ev); } }, 4000); };
export function start(id, ev, title, links, address, film) {
  const d = load().find((x) => x.id === id); if (!d) throw new Error('fehlt'); stop(id); fails.delete(id);
  const s = { ev, state: 'startet', make: film, from: Date.now(), late: 0 }; live.set(id, s); remember(); notify(ev);
  (d.kind === 'cast' ? cast : air)(s, d, title, links, address).catch((e) => { if (!s.off) { console.log(`${d.kind === 'cast' ? 'Chromecast' : 'AirPlay'} beendet:`, e.message); stop(id, ['koppeln', 'weg', 'abgelehnt'].includes(e.message) ? e.message : /ECONN|EHOST|ENET|ETIMEDOUT|getrennt|keine Antwort/.test(`${e.code} ${e.message}`) ? 'weg' : 'fehler'); } });
}
/** Wartet, bis das Gerät Bilder abholt */
const arrives = async (s, over = () => false, secs = 30) => { const from = Date.now(); while (Date.now() - from < secs * 1000 && !s.off) { if (s.seen > from) return true; if (over()) return false; await wait(300); } return false; };
async function cast(s, d, title, links) {
  let last = new Error('fehler');
  for (const url of links) {
    if (s.off) return; const c = s.c = new Cast(d.ip, PORTS.cast); await c.connect();
    try { await c.play(`${url}index.m3u8`, title); if (await arrives(s, () => c.ended)) { c.onEnd = (why) => { if (!s.off) stop(d.id, why === 'ende' ? null : why); }; if (c.ended) c.onEnd(c.ended); return watch(s, d); } last = new Error('fehler'); } catch (e) { last = e; }
    if (s.off) return; await c.stop().catch(() => {}); c.close(); if (last.message === 'abgelehnt') break;
  }
  throw last;
}
async function air(s, d, title, links, address) {
  let last = 'fehler';
  // Apple spielt den Strom in Stücken, manche Fernseher nur einen Film ohne Ende. Was geklappt hat, kommt beim nächsten Mal zuerst.
  const ways = [[0, 'index.m3u8', false], [0, 'live.mp4', false], [0, 'film', false], [1, 'index.m3u8', false], [1, 'film', false], [0, 'index.m3u8', true]].filter(([n, f]) => links[n] && !(f !== 'index.m3u8' && /^AppleTV/.test(d.model))), same = (a) => String(a) === String(d.way);
  for (const w of ways.sort((a, b) => same(b) - same(a))) {
    const url = links[w[0]] + w[1]; if (s.off) return; const keep = () => { if (!same(w)) save(load().map((x) => (x.id === d.id ? { ...x, way: w } : x))); };
    if (w[1] === 'film') { last = await films(s, d, links[w[0]], address, keep); if (last === true) return; if (['koppeln', 'weg'].includes(last)) break; continue; }
    const ok = await airOnce(s, d, url, address, w[2]);
    if (ok === true) { keep(); return watch(s, d, () => airOnce(s, d, url, address, w[2])); }
    last = ok; if (ok === 'koppeln' || ok === 'weg') break;
  }
  throw new Error(last);
}
/** Ein fertiger Film nach dem anderen. Während der eine läuft, entsteht der nächste mit den neuesten Bildern. */
async function films(s, d, base, address, keep) {
  s.film?.close(); s.film = s.make(d.id); const { r } = s.film; let f = await r.make(180, 15e3), next = null, first = true;
  while (!s.off) {
    r.kick = false; r.playing(f); const ok = await airOnce(s, d, base + f.name, address, false); if (s.off) return true;
    if (ok !== true) { if (first) { s.film.close(); return ok; } stop(d.id, ok); return true; }
    if (first) keep(); first = false; const end = s.seen0 + f.len * 1000;
    while (!s.off && !s.gone && !r.kick && Date.now() < end + 3000) { if (!next && Date.now() > end - 45e3) next = r.make(300, 30e3); await wait(300); }
    if (s.off) return true; if (s.gone && !r.kick && Date.now() < end - 10e3) { stop(d.id); return true; } // am Fernseher beendet
    if (r.kick) { r.kick = false; next = r.make(180, 5e3); }
    f = await (next || r.make(180, 5e3)); next = null; s.j.stop();
  }
  return true;
}
async function airOnce(s, d, url, address, ntp) {
  const mp4 = url.endsWith('.mp4'); s.trial = mp4 && s.state !== 'laeuft';
  // Ein Gerät versteht oft nur einen von mehreren Wegen. Ein Fehlversuch ist deshalb noch kein Fehler, erst wenn keiner klappt, meldet stop() ihn.
  let over = null; s.begun = Date.now(); s.gone = false; const j = s.j = job({ do: 'senden', ip: d.ip, port: d.port, credentials: d.key, url, ntp }, { address, onLine: (r) => { if (r.log) console.log('AirPlay:', d.model, r.log); if (r.error) { over = r.error; console.log('AirPlay, Weg klappt nicht:', r.detail); } }, onClose: () => { over ??= 'ende'; if (s.j === j) s.gone = true; } });
  if (await arrives(s, () => over, 20)) {
    // Einen Film holen manche Geräte an und lehnen ihn dann ab. Erst wenn er ein paar Sekunden steht, zählt er als laufend.
    s.seen0 = s.seen; for (let i = 0; mp4 && i < 20 && !over && !s.off; i++) await wait(300); if (!over) { s.trial = false; fetched(d.id, true); return true; }
  }
  j.stop(); return over && over !== 'ende' ? over : 'fehler';
}
/** Beobachtet, ob das Gerät noch Bilder abholt. Einen Abbruch meldet es nicht immer selbst.
 * Manche Fassungen von tvOS hören nach knapp einer halben Minute auf. Dann geht es gleich weiter. */
async function watch(s, d, again) {
  while (!s.off) {
    await wait(1000); if (s.off) return; const still = Date.now() - s.alive, ran = s.alive - s.begun;
    if (again && (s.gone || still > 12e3) && ran > 8e3 && ran < 50e3) { s.j.stop(); const r = await again(); if (r !== true && !s.off) return stop(d.id, r); } else if (s.gone || still > 60e3) return stop(d.id);
  }
}

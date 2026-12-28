// Live-Verbindungen (Server-Sent Events) pro Veranstaltung
import crypto from 'node:crypto';
const rooms = new Map(), byId = new Map();
/** Alle 20 Sekunden ein Puls. Wer schon einmal geantwortet hat und dann über eine Minute schweigt, ist weg, auch wenn die Leitung noch offen aussieht. */
const BEAT = 20e3, LOST = 65e3;

export function subscribe(eventId, req, res, who) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive', 'X-Accel-Buffering': 'no',
  });
  res.write('retry: 3000\n\n');
  const client = { res, ...who, id: crypto.randomBytes(12).toString('base64url'), ev: eventId, since: Date.now() };
  byId.set(client.id, client);
  if (!rooms.has(eventId)) rooms.set(eventId, new Set());
  rooms.get(eventId).add(client);
  if (who.role === 'box') send(eventId, 'boxen', { count: boxCount(eventId) }, (c) => c.role === 'admin');
  if (who.role === 'tv') { send(eventId, 'tv', { count: tvCount(eventId) + extra(eventId) }, (c) => c.role === 'admin'); moved(); }
  const puls = () => {
    if (client.heard && Date.now() - client.heard > LOST) { res.destroy(); return; }
    client.sent = Date.now(); res.write(`event: puls\ndata: ${JSON.stringify({ id: client.id })}\n\n`);
  };
  const first = setTimeout(puls, 1500), beat = setInterval(puls, BEAT);
  res.on('error', () => {});
  req.on('close', () => {
    clearTimeout(first); clearInterval(beat); byId.delete(client.id);
    rooms.get(eventId)?.delete(client);
    if (who.role === 'box') send(eventId, 'boxen', { count: boxCount(eventId) }, (c) => c.role === 'admin');
    if (who.role === 'tv') {
      send(eventId, 'tv', { count: tvCount(eventId) + extra(eventId) }, (c) => c.role === 'admin'); moved();
      if (!tvCount(eventId)) { playing.delete(eventId); send(eventId, 'now', null, (c) => c.role === 'show'); }
    }
  });
}
const num = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(max, Math.round(v * 10) / 10) : null);
/** Antwort eines Geräts auf den Puls: Laufzeit und was es selbst über seine Verbindung weiß */
export function answer(id, b = {}) {
  const c = byId.get(String(id)); if (!c) return false;
  c.heard = Date.now(); if (c.sent) { const ms = c.heard - c.sent; c.ms = c.ms === undefined ? ms : Math.round(c.ms * 0.5 + ms * 0.5); c.sent = 0; }
  c.net = ['wifi', 'ethernet', 'cellular'].includes(b.net) ? b.net : ''; c.mbit = num(b.mbit, 1000); c.fps = num(b.fps, 240); c.w = num(b.w, 20000); c.h = num(b.h, 20000);
  return true;
}
export const clientById = (id) => byId.get(String(id));
/** Was die Verwaltung über eine Verbindung wissen darf. Den Zugang selbst enthält es nicht. */
export const plain = (c) => ({ id: c.id, ev: c.ev, role: c.role, way: c.way || '', dev: c.dev || '', since: c.since, guest: c.guest, ms: c.ms ?? null, net: c.net || '', mbit: c.mbit ?? null, fps: c.fps ?? null, w: c.w || null, h: c.h || null, quiet: Boolean(c.heard && Date.now() - c.heard > BEAT * 2 + 5000) });
export const clients = (...roles) => [...byId.values()].filter((c) => roles.includes(c.role));
/** Schickt nur diesem einen Gerät etwas */
export const tell = (c, type, data) => c.res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
let moved = () => {};
/** Meldet, wenn ein Bildschirm dazukommt oder geht */
export const setOnMove = (fn) => { moved = fn; };
/** Verbundene Gäste einer Veranstaltung mit Weg und Gerät */
export const online = (eventId) => new Map([...rooms.get(eventId) || []].filter((c) => c.role === 'guest' || c.role === 'show').map((c) => [c.guest, c]));
export function send(eventId, type, data, filter) {
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of rooms.get(eventId) || []) if (!filter || filter(c)) c.res.write(msg);
}
// Was der Fernseher gerade zeigt, damit die Slideshow in der Gäste-App mitläuft.
// Bei mehreren Fernsehern gibt einer den Takt an, bis er sich nicht mehr meldet.
const playing = new Map();
const stale = (p) => Date.now() > p.at + (p.secs + 15) * 1000;
export function report(eventId, by, now) {
  const p = playing.get(eventId);
  if (p && p.by !== by && !p.now.paused && !stale(p)) return;
  playing.set(eventId, { by, at: Date.now(), secs: now.secs, now });
  send(eventId, 'now', now, (c) => c.role === 'show');
}
export function nowPlaying(eventId) {
  const p = playing.get(eventId);
  return p && tvCount(eventId) && (p.now.paused || !stale(p)) ? p.now : null;
}
let extra = () => 0;
/** Zählt Fernseher mit, an die der Server selbst sendet */
export const setExtraScreens = (fn) => { extra = fn; };
export const tvCount = (id) => [...(rooms.get(id) || [])].filter((c) => c.role === 'tv').length;
export const boxCount = (id) => [...(rooms.get(id) || [])].filter((c) => c.role === 'box').length;
export const countAll = () => { const n = {}; for (const r of rooms.values()) for (const c of r) { const k = { guest: 'gast', admin: 'verwaltung', tv: 'bildschirm', show: 'mitlaufend', box: 'fotobox' }[c.role] || c.role; n[k] = (n[k] || 0) + 1; } return n; };
export function kick(eventId, filter) {
  for (const c of rooms.get(eventId) || []) if (!filter || filter(c)) c.res.end();
}

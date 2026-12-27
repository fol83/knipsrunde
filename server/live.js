// Live-Verbindungen (Server-Sent Events) pro Veranstaltung
const rooms = new Map();

export function subscribe(eventId, req, res, who) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive', 'X-Accel-Buffering': 'no',
  });
  res.write('retry: 3000\n\n');
  const client = { res, ...who };
  if (!rooms.has(eventId)) rooms.set(eventId, new Set());
  rooms.get(eventId).add(client);
  if (who.role === 'box') send(eventId, 'boxen', { count: boxCount(eventId) }, (c) => c.role === 'admin');
  if (who.role === 'tv') send(eventId, 'tv', { count: tvCount(eventId) + extra(eventId) }, (c) => c.role === 'admin');
  const beat = setInterval(() => res.write(': ping\n\n'), 20000);
  res.on('error', () => {});
  req.on('close', () => {
    clearInterval(beat);
    rooms.get(eventId)?.delete(client);
    if (who.role === 'box') send(eventId, 'boxen', { count: boxCount(eventId) }, (c) => c.role === 'admin');
    if (who.role === 'tv') {
      send(eventId, 'tv', { count: tvCount(eventId) + extra(eventId) }, (c) => c.role === 'admin');
      if (!tvCount(eventId)) { playing.delete(eventId); send(eventId, 'now', null, (c) => c.role === 'show'); }
    }
  });
}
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

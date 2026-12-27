// Google Cast: Chromecast, Google TV und viele Fernseher direkt vom Server aus ansteuern. Braucht weder Chrome noch ein Skript von Google.
// Das Gerät holt sich die Slideshow danach selbst als Videostrom. Übertragen wird mit TLS auf Port 8009, jede Nachricht ist ein kleines Protobuf-Paket.
import tls from 'node:tls';

const RECEIVER = 'CC1AD845', NS = 'urn:x-cast:com.google.cast', wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const varint = (n) => { const b = []; do { b.push((n & 127) | (n > 127 ? 128 : 0)); n >>>= 7; } while (n); return Buffer.from(b); };
const text = (field, s) => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([(field << 3) | 2]), varint(b.length), b]); };
export function encode({ from, to, ns, data }) {
  const b = Buffer.concat([Buffer.from([8, 0]), text(2, from), text(3, to), text(4, ns), Buffer.from([40, 0]), text(6, JSON.stringify(data))]), n = Buffer.alloc(4);
  n.writeUInt32BE(b.length); return Buffer.concat([n, b]);
}
/** Paket ohne Längenangabe lesen. Unbekannte Felder werden übergangen. */
export function decode(b) {
  const f = {}; let i = 0; const num = () => { let v = 0, s = 0, x; do { x = b[i++]; v += (x & 127) * 2 ** s; s += 7; } while (x & 128 && i < b.length); return v; };
  while (i < b.length) { const k = num(), id = k >>> 3; if ((k & 7) === 0) f[id] = num(); else if ((k & 7) === 2) { const n = num(); f[id] = b.subarray(i, i += n); } else break; }
  let data = null; try { data = JSON.parse(String(f[6] ?? '')); } catch { /* Binärnachricht, brauchen wir nicht */ }
  return { from: String(f[2] ?? ''), to: String(f[3] ?? ''), ns: String(f[4] ?? ''), data };
}

/** Eine Verbindung zum Gerät. onEnd meldet, wenn die Wiedergabe endet oder die Verbindung abbricht. */
export class Cast {
  constructor(host, port = 8009) { this.host = host; this.port = port; this.id = 1; this.open = new Map(); this.buf = Buffer.alloc(0); this.linked = new Set(); this.onEnd = () => {}; }
  connect() {
    return new Promise((ok, no) => {
      // Die Geräte haben nur selbst ausgestellte Zertifikate. Geheimes wird hier nicht übertragen.
      const s = this.s = tls.connect({ host: this.host, port: this.port, rejectUnauthorized: false, timeout: 6000 }, () => { s.setTimeout(0); this.link('receiver-0'); this.beat = setInterval(() => { if (Date.now() - this.heard > 20e3) return s.destroy(); this.say('receiver-0', 'tp.heartbeat', { type: 'PING' }); }, 5000); ok(); });
      this.heard = Date.now(); s.on('timeout', () => s.destroy(Object.assign(new Error('keine Antwort'), { code: 'ETIMEDOUT' })));
      s.on('data', (d) => { this.heard = Date.now(); this.buf = Buffer.concat([this.buf, d]); while (this.buf.length >= 4) { const n = this.buf.readUInt32BE(0); if (n > 1e6) return s.destroy(); if (this.buf.length < 4 + n) break; const m = decode(this.buf.subarray(4, 4 + n)); this.buf = this.buf.subarray(4 + n); this.take(m); } });
      s.on('error', (e) => { this.err = e; no(e); });
      s.on('close', () => { clearInterval(this.beat); for (const w of this.open.values()) w.no(this.err || new Error('getrennt')); this.open.clear(); no(this.err || new Error('getrennt')); if (!this.closed) this.end('weg'); });
    });
  }
  end(why) { if (this.ended) return; this.ended = why; this.onEnd(why); }
  say(to, ns, data) { if (this.s && !this.s.destroyed) this.s.write(encode({ from: 'sender-0', to, ns: `${NS}.${ns}`, data })); }
  link(to) { if (this.linked.has(to)) return; this.linked.add(to); this.say(to, 'tp.connection', { type: 'CONNECT' }); }
  ask(to, ns, data, ms = 10e3) {
    const requestId = this.id++; return new Promise((ok, no) => { const t = setTimeout(() => { this.open.delete(requestId); no(new Error('keine Antwort')); }, ms), done = (fn) => (x) => { clearTimeout(t); this.open.delete(requestId); fn(x); }; this.open.set(requestId, { ok: done(ok), no: done(no) }); this.say(to, ns, { ...data, requestId }); });
  }
  take({ from, ns, data }) {
    if (!data) return; if (ns === `${NS}.tp.heartbeat`) { if (data.type === 'PING') this.say(from, 'tp.heartbeat', { type: 'PONG' }); return; }
    if (ns === `${NS}.tp.connection` && data.type === 'CLOSE' && this.app && from === this.app.transportId) return this.end('ende');
    if (data.type === 'RECEIVER_STATUS' && this.app && !data.status?.applications?.some((a) => a.sessionId === this.app.sessionId)) this.end('ende');
    if (data.type === 'MEDIA_STATUS') { const m = data.status?.[0]; if (m) { this.state = m.playerState; if (this.state === 'IDLE' && this.playing) this.end(m.idleReason === 'ERROR' ? 'fehler' : 'ende'); if (this.state === 'PLAYING') this.playing = true; } }
    this.open.get(data.requestId)?.ok(data);
  }
  running(st) { return st?.status?.applications?.find((a) => a.appId === RECEIVER); }
  /** Startet die Wiedergabe und wartet, bis sie läuft */
  async play(url, title) {
    const r = await this.ask('receiver-0', 'receiver', { type: 'LAUNCH', appId: RECEIVER }, 20e3); if (r.type === 'LAUNCH_ERROR') throw new Error('abgelehnt');
    this.app = this.running(r); for (let i = 0; i < 15 && !this.app; i++) { await wait(500); this.app = this.running(await this.ask('receiver-0', 'receiver', { type: 'GET_STATUS' })); }
    if (!this.app) throw new Error('abgelehnt');
    this.link(this.app.transportId);
    const l = await this.ask(this.app.transportId, 'media', { type: 'LOAD', sessionId: this.app.sessionId, autoplay: true, currentTime: 0, media: { contentId: url, contentUrl: url, contentType: 'application/x-mpegURL', streamType: 'LIVE', hlsSegmentFormat: 'ts', hlsVideoSegmentFormat: 'mpeg2_ts', metadata: { metadataType: 0, title } } }, 30e3);
    if (l.type !== 'MEDIA_STATUS') throw new Error('Laden fehlgeschlagen');
  }
  /** Beendet unsere Wiedergabe, auch wenn sie vor einem Neustart des Servers begonnen hat. Andere Apps auf dem Gerät bleiben an. */
  async stop() {
    this.ended ??= 'ende'; const a = this.running(await this.ask('receiver-0', 'receiver', { type: 'GET_STATUS' })); if (a && (!this.app || a.sessionId === this.app.sessionId)) await this.ask('receiver-0', 'receiver', { type: 'STOP', sessionId: a.sessionId }).catch(() => {});
  }
  close() { this.closed = true; this.s?.destroy(); }
}
/** Name und Modell. Manche Geräte geben nichts preis. Lautsprecher ohne Bild fallen weg. */
export async function castInfo(ip) {
  try {
    const r = await fetch(`http://${ip}:8008/setup/eureka_info?params=name,device_info`, { signal: AbortSignal.timeout(2500) }), d = await r.json();
    if (d.device_info?.capabilities?.display_supported === false) return null; return { name: String(d.name || '').slice(0, 80), model: String(d.device_info?.model_name || '').slice(0, 40) };
  } catch { return { name: '', model: '' }; }
}

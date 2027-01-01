// Antworten verkleinern: Texte mit gzip, die festen Dateien der Oberfläche einmalig mit Brotli und dann aus dem Speicher
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/** Ersetzt res.send für längere Texte. Bilder, Videos und Live-Verbindungen laufen unverändert daran vorbei. */
export function shrink(req, res, next) {
  if (!/\bgzip\b/.test(req.get('accept-encoding') || '')) return next();
  const send = res.send;
  res.send = function (body) {
    if (typeof body !== 'string' || body.length < 1400 || res.get('Content-Encoding') || req.method === 'HEAD') return send.call(this, body);
    if (!res.get('Content-Type')) res.type('html');
    res.send = send;
    zlib.gzip(body, { level: 5 }, (e, small) => { // rechnet neben dem Hauptprogramm, andere Anfragen warten nicht
      if (res.destroyed || res.headersSent) return;
      if (e) { send.call(res, body); return; }
      res.vary('Accept-Encoding'); res.set('Content-Encoding', 'gzip'); send.call(res, small);
    });
    return this;
  };
  next();
}
/** Fertiger Text, der sich erst mit dem nächsten Start ändert: einmal verkleinert, danach aus dem Speicher. Kennt der Browser ihn schon, geht nur ein kurzes „unverändert“ zurück. */
export function ready(req, res, name, text, type) {
  const enc = req.get('accept-encoding') || '', how = /\bbr\b/.test(enc) ? 'br' : /\bgzip\b/.test(enc) ? 'gzip' : 'roh', key = `${how}:${name}`; let hit = store.get(key);
  if (!hit) { const body = how === 'br' ? zlib.brotliCompressSync(text, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }) : how === 'gzip' ? zlib.gzipSync(text, { level: 6 }) : Buffer.from(text); hit = { body, tag: `W/"${crypto.createHash('sha256').update(body).digest('base64url').slice(0, 20)}"` }; store.set(key, hit); }
  res.set({ 'Content-Type': `${TYPES[type]}; charset=utf-8`, ETag: hit.tag, ...(how === 'roh' ? {} : { 'Content-Encoding': how }) }); res.vary('Accept-Encoding');
  if (req.fresh) res.status(304).end(); else res.end(req.method === 'HEAD' ? undefined : hit.body);
}
const store = new Map(), TYPES = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', html: 'text/html', md: 'text/markdown', txt: 'text/plain', json: 'application/json' };
/** Liefert eine feste Datei verkleinert aus oder gibt false zurück, dann übernimmt der normale Weg */
export function small(req, res, file) {
  const type = TYPES[path.extname(file).slice(1)], how = /\bbr\b/.test(req.get('accept-encoding') || '') ? 'br' : /\bgzip\b/.test(req.get('accept-encoding') || '') ? 'gzip' : '';
  if (!type || !how) return false;
  let s; try { s = fs.statSync(file); } catch { return false; }
  if (!s.isFile() || s.size < 1000 || s.size > 4e6) return false;
  const key = `${how}:${file}`, tag = `W/"${how}-${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}"`; let hit = store.get(key);
  if (hit?.tag !== tag) {
    const raw = fs.readFileSync(file); hit = { tag, body: how === 'br' ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6, [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT } }) : zlib.gzipSync(raw, { level: 6 }) };
    store.set(key, hit);
  }
  res.set({ 'Content-Type': `${type}; charset=utf-8`, 'Content-Encoding': how, ETag: tag }); res.vary('Accept-Encoding');
  if (req.fresh) res.status(304).end(); else res.end(req.method === 'HEAD' ? undefined : hit.body);
  return true;
}

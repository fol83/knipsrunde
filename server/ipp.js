// Druckt über IPP, die Sprache von AirPrint und IPP Everywhere. Kein Treiber nötig, der Drucker muss nur JPEG annehmen.
import http from 'node:http';
import https from 'node:https';

const OP = { print: 0x0002, cancel: 0x0008, job: 0x0009, printer: 0x000b };
const TYPE = { charset: 0x47, lang: 0x48, uri: 0x45, name: 0x42, keyword: 0x44, mime: 0x49, int: 0x21, enum: 0x23 };
const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
const u32 = (n) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b; };
const field = (tag, name, value) => Buffer.concat([Buffer.from([tag]), u16(Buffer.byteLength(name)), Buffer.from(name), u16(value.length), value]);
const attr = (type, name, v) => [].concat(v).map((x, i) => field(TYPE[type], i ? '' : name, ['int', 'enum'].includes(type) ? u32(x) : Buffer.from(String(x))));
// Verschachtelter Wert für randloses Papier: media-col { media-size { x, y }, Ränder 0 }
const member = (name, tag, value) => [field(0x4a, '', Buffer.from(name)), field(tag, '', value)];
const borderless = (x, y) => [field(0x34, 'media-col', Buffer.alloc(0)),
  ...member('media-size', 0x34, Buffer.alloc(0)), ...member('x-dimension', 0x21, u32(x)), ...member('y-dimension', 0x21, u32(y)), field(0x37, '', Buffer.alloc(0)),
  ...['bottom', 'left', 'right', 'top'].flatMap((s) => member(`media-${s}-margin`, 0x21, u32(0))), field(0x37, '', Buffer.alloc(0))];

function decode(b) {
  const out = { status: b.readUInt16BE(2), attrs: {} };
  let i = 8, last = null, depth = 0;
  while (i < b.length) {
    const tag = b[i++];
    if (tag === 3) break;
    if (tag < 0x10) { last = null; continue; }
    const nl = b.readUInt16BE(i), name = b.toString('utf8', i + 2, i + 2 + nl); i += 2 + nl;
    const vl = b.readUInt16BE(i), raw = b.subarray(i + 2, i + 2 + vl); i += 2 + vl;
    if (tag === 0x34) { depth++; if (name) last = null; continue; }
    if (tag === 0x37) { depth--; continue; }
    if (depth > 0 || tag === 0x4a) continue; // verschachtelte Angaben werden nicht gebraucht
    const v = tag === 0x21 || tag === 0x23 ? raw.readInt32BE(0) : tag === 0x22 ? raw[0] === 1 : raw.toString('utf8');
    if (name) { last = name; out.attrs[name] ??= []; }
    if (last) out.attrs[last].push(v);
  }
  return out;
}

/** Aus „192.168.1.50“ oder „ipp://drucker/ipp/print“ mögliche Adressen machen */
export function addresses(text) {
  const t = String(text || '').trim();
  if (!t) return [];
  const u = new URL(/^\w+:\/\//.test(t) ? t : `ipp://${t}`);
  if (!['ipp:', 'ipps:', 'http:', 'https:'].includes(u.protocol) || !u.hostname) throw new Error('Adresse');
  const secure = ['ipps:', 'https:'].includes(u.protocol), port = u.port || (u.protocol === 'http:' ? 80 : u.protocol === 'https:' ? 443 : 631);
  return (u.pathname && u.pathname !== '/' ? [u.pathname] : ['/ipp/print', '/ipp/printer', '/ipp', '/']).map((p) => `${secure ? 'ipps' : 'ipp'}://${u.hostname}:${port}${p}`);
}
let seq = 1;
function call(uri, op, groups, data, timeout = 10e3) {
  const u = new URL(uri), secure = u.protocol === 'ipps:';
  const head = Buffer.concat([u16(0x0200), u16(op), u32(seq++), Buffer.from([1]), ...attr('charset', 'attributes-charset', 'utf-8'), ...attr('lang', 'attributes-natural-language', 'de'), ...attr('uri', 'printer-uri', uri), ...groups, Buffer.from([3])]);
  return new Promise((ok, fail) => {
    const req = (secure ? https : http).request({
      // Drucker haben selbst ausgestellte Zertifikate
      hostname: u.hostname.replace(/^\[|\]$/g, ''), port: u.port, path: u.pathname, method: 'POST', rejectUnauthorized: false,
      headers: { 'Content-Type': 'application/ipp', 'Content-Length': head.length + (data?.length || 0) }, timeout,
    }, (res) => {
      const parts = []; let n = 0;
      res.on('data', (d) => { n += d.length; if (n > 4e6) req.destroy(new Error('Antwort zu groß')); else parts.push(d); });
      res.on('error', fail);
      res.on('end', () => { if (res.statusCode !== 200) return fail(new Error(`HTTP ${res.statusCode}`)); try { ok(decode(Buffer.concat(parts))); } catch { fail(new Error('Antwort nicht lesbar')); } });
    });
    req.on('timeout', () => req.destroy(new Error('Zeitüberschreitung')));
    req.on('error', fail);
    req.write(head); if (data) req.write(data);
    req.end();
  });
}
/** Papiergröße aus dem genormten Namen, z. B. jpn_hagaki_100x148mm oder na_index-4x6_4x6in, in Millimetern */
export function paper(name) {
  const m = /_([\d.]+)x([\d.]+)(mm|in)$/.exec(name || '');
  if (!m) return null;
  const k = m[3] === 'in' ? 25.4 : 1;
  return { name, x: Number(m[1]) * k, y: Number(m[2]) * k };
}
export async function probePrinter(text) {
  let last;
  for (const uri of addresses(text)) {
    try {
      const r = await call(uri, OP.printer, attr('keyword', 'requested-attributes', ['printer-make-and-model', 'printer-name', 'printer-state', 'printer-state-reasons', 'printer-is-accepting-jobs', 'document-format-supported', 'media-supported', 'media-ready', 'media-default', 'copies-supported', 'print-scaling-supported', 'print-color-mode-supported', 'media-bottom-margin-supported', 'media-left-margin-supported', 'media-right-margin-supported', 'media-top-margin-supported']));
      if (r.status >= 0x0400) { last = new Error(`IPP ${r.status.toString(16)}`); continue; }
      const a = r.attrs, seen = new Set(), list = [...(a['media-ready'] || []), ...(a['media-default'] || []), ...(a['media-supported'] || [])].filter((n) => paper(n) && !seen.has(n) && seen.add(n));
      // Ohne Vorgabe das eingelegte Papier, das 10 × 15 cm am nächsten kommt
      const near = (l) => l.map(paper).filter((p) => p && p.x < 230).sort((p, q) => Math.abs(p.x - 100) + Math.abs(p.y - 150) - Math.abs(q.x - 100) - Math.abs(q.y - 150))[0]?.name;
      return {
        uri, model: a['printer-make-and-model']?.[0] || a['printer-name']?.[0] || 'Drucker', state: a['printer-state']?.[0] || 3, reasons: a['printer-state-reasons'] || [],
        jpeg: (a['document-format-supported'] || []).includes('image/jpeg'), media: list, auto: near(a['media-ready'] || []) || near(a['media-default'] || []) || near(list) || null,
        scaling: a['print-scaling-supported'] || [], color: (a['print-color-mode-supported'] || []).includes('color'),
        rimless: ['bottom', 'left', 'right', 'top'].every((s) => (a[`media-${s}-margin-supported`] || []).includes(0)),
      };
    } catch (e) { last = e; if (['ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT'].includes(e.code) || /Zeit/.test(e.message)) break; }
  }
  throw last || new Error('Keine Adresse');
}
/** Schickt ein fertiges JPEG und liefert die Auftragsnummer */
export async function printJpeg(p, media, title, jpeg) {
  const size = paper(media), send = (rimless) => call(p.uri, OP.print, [
    ...attr('name', 'requesting-user-name', 'Knipsrunde'), ...attr('name', 'job-name', title.slice(0, 60)), ...attr('mime', 'document-format', 'image/jpeg'),
    Buffer.from([2]), ...(rimless ? borderless(Math.round(size.x * 100), Math.round(size.y * 100)) : media ? attr('keyword', 'media', media) : []),
    ...(p.scaling.includes('fill') ? attr('keyword', 'print-scaling', 'fill') : []), ...(p.color ? attr('keyword', 'print-color-mode', 'color') : []),
  ], jpeg, 120e3);
  let r = await send(size && p.rimless);
  if (r.status >= 0x0400 && r.status < 0x0500 && size && p.rimless) r = await send(false); // manche Drucker kennen nur den Papiernamen
  if (r.status >= 0x0400) throw Object.assign(new Error(`IPP ${r.status.toString(16)}`), { ipp: r.status });
  return r.attrs['job-id']?.[0];
}
export async function jobState(uri, id) {
  const r = await call(uri, OP.job, [...attr('int', 'job-id', id), ...attr('name', 'requesting-user-name', 'Knipsrunde')]);
  // Manche Drucker vergessen fertige Aufträge sofort
  if (r.status === 0x0406 || r.status === 0x0407) return 9;
  return r.attrs['job-state']?.[0] ?? 5;
}
export const cancelJob = (uri, id) => call(uri, OP.cancel, [...attr('int', 'job-id', id), ...attr('name', 'requesting-user-name', 'Knipsrunde')]);
const WHY = [[/media-empty|media-needed/, 'Das Papier ist leer.'], [/media-jam/, 'Papierstau.'], [/(marker-supply|toner|developer)-empty/, 'Die Farbe ist leer.'], [/cover-open|door-open|interlock-open/, 'Eine Klappe ist offen.'], [/input-tray-missing|input-manual/, 'Die Papierkassette fehlt.'], [/marker-supply-missing|cartridge/, 'Die Farbkassette fehlt.'], [/paused|shutdown|offline/, 'Der Drucker ist angehalten.']];
/** Was den Drucker gerade aufhält, in Worten. Reine Hinweise (…-report) und Warnungen zählen nicht. */
export function trouble(reasons, state) {
  const hard = reasons.filter((r) => r !== 'none' && !/-report$/.test(r));
  for (const [re, text] of WHY) if (hard.some((r) => re.test(r) && !(/-warning$/.test(r) && state !== 5))) return text;
  return state === 5 ? 'Der Drucker hat angehalten. Sieh bitte am Gerät nach.' : null;
}

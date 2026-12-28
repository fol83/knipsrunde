// Protokoll mit Messwerten: data/protokoll/<Tag>.jsonl, eine Zeile je Ereignis, 14 Tage lang.
// Es enthält keine Namen, Bilder, IP-Adressen, Codes oder Schlüssel und verlässt den Server nur, wenn du es selbst weitergibst.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { DATA } from './config.js';
import { ABOUT } from './info.js';

const DIR = path.join(DATA, 'protokoll'), DAYS = 14, MAX = 5e6, EVERY = 5 * 60e3;
let lines = [], timer = null, size = 0, today = '';
const day = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE');
/** Entfernt alles, was auf Personen oder Zugänge schließen lässt */
export const clean = (s) => String(s ?? '').replace(/https?:\/\/[^\s'"]+/g, '<Adresse>').replace(/([\\/](?:archiv|intern|tmp)[\\/])[^\s'":]+/g, '$1…').replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '<IP>').replace(/„[^“]*“/g, '„…“').replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, '<E-Mail>').replace(/\b[A-Za-z0-9_-]{16,}\b/g, '…').slice(0, 1500);

function write() {
  timer = null; const out = lines.join(''); lines = []; if (!out) return;
  const d = day(), f = path.join(DIR, `${d}.jsonl`);
  if (d !== today) {
    today = d; try { fs.mkdirSync(DIR, { recursive: true }); for (const x of fs.readdirSync(DIR)) if (/^\d{4}-\d\d-\d\d\.jsonl$/.test(x) && x < day(Date.now() - DAYS * 864e5)) fs.rmSync(path.join(DIR, x)); size = fs.existsSync(f) ? fs.statSync(f).size : 0; } catch { return; }
  }
  if (size > MAX) return; // Ein Tag füllt nie den Speicher
  size += Buffer.byteLength(out); fs.appendFile(f, out, () => {});
}
/** art: kurzes Stichwort, daten: Zahlen und kurze Texte */
export function note(art, daten = {}) {
  lines.push(`${JSON.stringify({ t: new Date().toISOString(), v: ABOUT.version, art, ...daten })}\n`); if (lines.length > 200) write(); else timer ??= setTimeout(write, 2000).unref();
}
export const flush = () => { clearTimeout(timer); timer = null; const out = lines.join(''); lines = []; if (out) try { fs.mkdirSync(DIR, { recursive: true }); fs.appendFileSync(path.join(DIR, `${day()}.jsonl`), out); } catch { /* beim Beenden */ } };
// Alles, was die App ohnehin meldet, landet zusätzlich im Protokoll
for (const [k, art] of [['error', 'fehler'], ['warn', 'warnung'], ['log', 'info']]) {
  const old = console[k].bind(console); console[k] = (...a) => { old(...a); try { note(art, { text: clean(a.map((x) => (x instanceof Error ? x.stack || x.message : typeof x === 'object' ? JSON.stringify(x) : x)).join(' ')) }); } catch { /* Protokoll darf nie stören */ } };
}

/* ---------- Messwerte alle fünf Minuten ---------- */
const lag = monitorEventLoopDelay({ resolution: 20 }); lag.enable();
let routes = new Map(), works = new Map(), cpu = process.cpuUsage(), since = Date.now(), extra = () => ({});
/** Wie lange Anfragen gerade warten müssen, bis der Server Zeit hat, in Millisekunden */
export const jam = () => Math.max(0, r1(lag.mean / 1e6 - 20)) || 0;
export const setExtra = (fn) => { extra = fn; };
const r1 = (n) => Math.round(n * 10) / 10, add = (map, k, ms, bytes = 0) => { const x = map.get(k) || { n: 0, sum: 0, max: 0, bytes: 0, all: [] }; x.n++; x.sum += ms; x.bytes += bytes; x.max = Math.max(x.max, ms); if (x.all.length < 500) x.all.push(ms); else x.all[Math.floor(Math.random() * 500)] = ms; map.set(k, x); };
const table = (map, max) => [...map].sort((a, b) => b[1].sum - a[1].sum).slice(0, max).map(([was, x]) => { x.all.sort((a, b) => a - b); return { was, anzahl: x.n, mittel: r1(x.sum / x.n), p95: r1(x.all[Math.floor(x.all.length * 0.95)]), max: r1(x.max), ...(x.bytes ? { mb: r1(x.bytes / 1e6) } : {}) }; });
/** Dauer einer Arbeit festhalten, zum Beispiel „Foto vorbereiten“ */
export const measure = (was, ms) => add(works, was, ms);
export async function timed(was, fn) { const t = performance.now(); try { return await fn(); } finally { measure(was, performance.now() - t); } }
export function sample() {
  const ms = Date.now() - since, c = process.cpuUsage(cpu), busy = routes.size || works.size;
  if (busy) note('messung', { sekunden: Math.round(ms / 1000), cpu: r1((c.user + c.system) / 10 / ms), speicherMB: Math.round(process.memoryUsage.rss() / 1e6), last: r1(os.loadavg()[0]), stau: { mittel: r1(lag.mean / 1e6 - 20), p99: r1(lag.percentile(99) / 1e6 - 20), max: r1(lag.max / 1e6 - 20) }, ...extra(), anfragen: table(routes, 15), arbeit: table(works, 15) });
  routes = new Map(); works = new Map(); cpu = process.cpuUsage(); since = Date.now(); lag.reset(); return Boolean(busy);
}
setInterval(sample, EVERY).unref();
/** Misst jede Anfrage unter ihrem Muster, also ohne Codes und Schlüssel */
export function watch(req, res, next) {
  const t = performance.now(); let got = t; req.on('end', () => { got = performance.now(); });
  res.on('finish', () => {
    // Wie lange ein Handy zum Hochladen braucht, liegt am Netz und nicht am Server. Gezählt wird ab dem letzten Stück.
    const ms = performance.now() - (req.method === 'PUT' ? got : t), was = `${req.method} ${req.route ? String(Array.isArray(req.route.path) ? req.route.path[0] : req.route.path) : 'Datei'}`, stream = /\/(live|zip|fotobuch)$|^GET \/(m|film|strom)\/|\/schirme\/(suche|:id\/koppeln)$/.test(was); // Suchen und Koppeln warten auf Geräte im Netz
    add(routes, was, ms, Number(res.get('Content-Length')) || 0); const ev = req.ev?.id; // nur die Nummer der Veranstaltung, kein Name
    if (res.statusCode >= 500) note('fehler', { ev, text: `${was} antwortet mit ${res.statusCode}`, ms: Math.round(ms) });
    else if (ms > 1500 && !stream) note('langsam', { ev, was, ms: Math.round(ms), status: res.statusCode, kb: Math.round((Number(req.get('content-length')) || 0) / 1024) || undefined });
  });
  next();
}

/* ---------- Übersicht und Diagnosedatei ---------- */
const read = (days) => { flush(); let l = []; try { l = fs.readdirSync(DIR).filter((f) => /^\d{4}-\d\d-\d\d\.jsonl$/.test(f)).sort().slice(-days).flatMap((f) => fs.readFileSync(path.join(DIR, f), 'utf8').split('\n')).filter(Boolean); } catch { /* noch leer */ } return l; };
export const machine = () => ({ system: `${os.type()} ${os.release()}`, prozessor: `${os.cpus()[0]?.model || os.arch()} (${os.cpus().length} CPU, ${os.arch()})`, speicherGB: r1(os.totalmem() / 1024 ** 3), node: process.version, laeuftSeitStunden: r1(process.uptime() / 3600) });
/** Das Wichtigste seit dem letzten Update, höchstens sieben Tage. Was ältere Versionen gemeldet haben, steht nur noch in der Diagnosedatei. */
export function digest() {
  const l = read(7).map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter((x) => x?.v === ABOUT.version), m = l.filter((x) => x.art === 'messung'), top = new Map();
  for (const x of l) if (['fehler', 'langsam', 'browser', 'geraet'].includes(x.art)) { const k = `${x.ev || 0}:${x.art}:${(x.text || x.was || '').split('\n')[0].slice(0, 160)}`, o = top.get(k) || { art: x.art, v: x.v, ev: x.ev, text: (x.text || x.was || '').split('\n')[0].slice(0, 160), anzahl: 0, max: 0 }; o.anzahl++; o.max = Math.max(o.max, x.ms || 0); o.zuletzt = x.t; top.set(k, o); }
  const peak = (f) => m.reduce((a, x) => Math.max(a, f(x) || 0), 0), photo = m.flatMap((x) => x.arbeit || []).filter((x) => x.was === 'Foto vorbereiten');
  return { version: ABOUT.version, machine: machine(), fehler: l.filter((x) => ['fehler', 'browser', 'geraet'].includes(x.art)).length, langsam: l.filter((x) => x.art === 'langsam').length, cpu: peak((x) => x.cpu), speicherMB: peak((x) => x.speicherMB), stau: peak((x) => x.stau?.max), gaeste: peak((x) => x.live?.gast), fotos: photo.reduce((a, x) => a + x.anzahl, 0), fotoMs: photo.length ? Math.round(photo.reduce((a, x) => a + x.mittel * x.anzahl, 0) / photo.reduce((a, x) => a + x.anzahl, 0)) : 0, liste: [...top.values()].sort((a, b) => b.anzahl - a.anzahl).slice(0, 200) };
}
export function report(info) { sample(); return [`Knipsrunde Diagnose vom ${new Date().toLocaleString('de-DE')}`, 'Enthält keine Namen, Bilder, IP-Adressen oder Schlüssel.', '', JSON.stringify({ ...info, ...machine() }, null, 2), '', JSON.stringify((() => { const d = digest(); return { ...d, liste: d.liste.slice(0, 40), machine: undefined }; })(), null, 2), '', ...read(7), ''].join('\n'); }

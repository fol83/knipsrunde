// Schneller Rauchtest ohne Browser: npm test
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'knipsrunde-')), PORT = 8497, U = `http://localhost:${PORT}`;
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
let srv, boss, eid, code, guest, pic;
const call = async (method, url, { cookie, body } = {}) => {
  const r = await fetch(U + url, { method, headers: { ...(cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch { /* Datei */ }
  return { status: r.status, json, cookie: r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
};

before(async () => {
  // Liegengebliebenes von gestern darf weder den Start noch die tägliche Sicherung aufhalten
  const old = path.join(dir, 'tmp', 'rest'), past = new Date(Date.now() - 864e5); fs.mkdirSync(old, { recursive: true }); fs.writeFileSync(path.join(old, 'x'), 'x'); fs.utimesSync(old, past, past);
  srv = spawn('node', ['--disable-warning=ExperimentalWarning', 'server/index.js'], { env: { ...process.env, DATA_DIR: dir, PORT, MIN_FREE_GB: 0.1, KARTEN_URL: 'aus' }, stdio: 'inherit' });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`${U}/api/health`)).ok) return; } catch { /* startet noch */ } await wait(250); }
  throw new Error('Der Server startet nicht.');
});
after(async () => { const end = new Promise((ok) => { srv.once('exit', ok); }); srv.kill(); await Promise.race([end, wait(5000)]); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });

test('Aufräumen kommt mit Ordnern zurecht, und die Sicherung entsteht', async () => {
  for (let i = 0; i < 20 && !fs.existsSync(path.join(dir, 'sicherung')); i++) await wait(250);
  assert.equal(fs.existsSync(path.join(dir, 'tmp', 'rest')), false); await wait(300);
  assert.equal(fs.readdirSync(path.join(dir, 'sicherung')).filter((f) => f.endsWith('.db')).length, 1);
});
test('Passwort festlegen und Veranstaltung anlegen', async () => {
  const r = await call('POST', '/api/admin/setup', { body: { password: 'nur-fuer-den-test' } });
  assert.equal(r.status, 200); boss = r.cookie;
  assert.equal((await call('GET', '/api/admin/events')).status, 401);
  const now = Date.now(), e = await call('POST', '/api/admin/events', { cookie: boss, body: { name: 'Testfest', starts: now - 36e5, ends: now + 36e5 } });
  eid = e.json.id; code = (await call('GET', `/api/admin/events/${eid}`, { cookie: boss })).json.event.code;
});
test('Gast macht mit und lädt ein Foto hoch', async () => {
  const j = await call('POST', `/api/e/${code}/join`, { body: { name: 'Mia' } });
  assert.equal(j.status, 200); guest = j.cookie;
  const raw = Buffer.from(Uint8Array.from({ length: 640 * 480 * 3 }, (_, i) => (i * 7919) % 251)), file = await sharp(raw, { raw: { width: 640, height: 480, channels: 3 } }).jpeg().toBuffer();
  const u = await call('POST', `/api/e/${code}/upload`, { cookie: guest, body: { size: file.length, taken: Date.now() } });
  const p = await fetch(`${U}/api/e/${code}/upload/${u.json.id}?offset=0`, { method: 'PUT', headers: { cookie: guest }, body: file });
  assert.equal(p.status, 200);
  for (let i = 0; i < 120 && pic?.st !== 'ready'; i++) { await wait(500); [pic] = (await call('GET', `/api/admin/events/${eid}`, { cookie: boss })).json.media; }
  assert.equal(pic.st, 'ready');
});
test('Bilder bekommt nur, wer dazugehört', async () => {
  const url = `/m/${pic.id}/thumb`;
  assert.equal((await call('GET', url)).status, 404);
  assert.equal((await call('GET', url, { cookie: guest })).status, 200);
  assert.equal((await call('GET', `${url}?s=${pic.s}`)).status, 200);
  assert.equal((await call('GET', `/m/${pic.id}/orig?s=${pic.s}`)).status, 404);
});

test('Laufzeit: pausieren, weiter, verlängern, beenden', async () => {
  const run = (body, cookie = boss) => call('POST', `/api/admin/events/${eid}/lauf`, { cookie, body }), up = () => call('POST', `/api/e/${code}/upload`, { cookie: guest, body: { size: 100 } });
  assert.equal((await run({ do: 'pause' }, guest)).status, 401);
  assert.ok((await run({ do: 'pause' })).json.event.paused); assert.equal((await up()).status, 423);
  assert.equal((await run({ do: 'weiter' })).json.event.paused, null); assert.equal((await up()).status, 200);
  const was = (await call('GET', `/api/admin/events/${eid}`, { cookie: boss })).json.event.ends;
  assert.equal((await run({ do: 'laenger', mins: 30 })).json.event.ends, was + 30 * 6e4);
  assert.equal((await run({ do: 'ende' })).json.event.phase, 'vorbei'); assert.equal((await run({ do: 'pause' })).status, 409);
  assert.equal((await run({ do: 'laenger', mins: 60 })).json.event.phase, 'laeuft');
});
test('Extrapunkte vergeben, abziehen und zurücknehmen', async () => {
  const g = (await call('GET', `/api/admin/events/${eid}`, { cookie: boss })).json.ranking.find((x) => x.name === 'Mia'), at = `/api/admin/events/${eid}/guests/${g.id}/punkte`, now = (x) => x.json.ranking.find((y) => y.id === g.id).points;
  assert.equal((await call('POST', at, { cookie: guest, body: { points: 10 } })).status, 401);
  const a = await call('POST', at, { cookie: boss, body: { points: 10, why: 'Bestes Kostüm' } }); assert.equal(now(a), g.points + 10);
  assert.equal((await call('POST', at, { cookie: boss, body: { points: -999 } })).status, 409);
  assert.equal(now(await call('POST', at, { cookie: boss, body: { points: -4 } })), g.points + 6);
  assert.equal(now(await call('DELETE', `${at}/${a.json.list[0].id}`, { cookie: boss })), Math.max(0, g.points - 4));
});
test('Ein Handy ist zugleich Gast und Fotobox, und nur die Hauptverwaltung sieht alle Geräte', async () => {
  const b = (await call('GET', `/api/admin/events/${eid}/box`, { cookie: boss })).json, r = await call('POST', '/api/box/login', { body: { code, pin: b.pin } }), both = `${guest}; ${r.cookie}`;
  assert.equal((await call('GET', `/api/e/${code}/box`, { cookie: both })).status, 200);
  assert.equal((await call('GET', `/api/e/${code}/state`, { cookie: both })).json.me.name, 'Mia');
  assert.equal((await call('GET', `/api/e/${code}/box`, { cookie: guest })).status, 401);
  assert.equal((await call('GET', '/api/admin/server/geraete', { cookie: guest })).status, 401);
  const p = (await call('POST', '/api/tv/pair', { body: {} })).json, wait1 = (await call('GET', '/api/admin/server/geraete', { cookie: boss })).json.devices.find((d) => d.code === p.code);
  assert.equal((await call('POST', `/api/admin/server/geraete/${wait1.id}/zuordnen`, { cookie: boss, body: { ev: eid } })).status, 200);
  assert.ok((await call('GET', `/api/tv/pair/${p.poll}`)).json.tv);
});

test('Diagnose zählt nur Meldungen der laufenden Version', async () => {
  const f = path.join(dir, 'protokoll', `${new Date().toLocaleDateString('sv-SE')}.jsonl`), t = new Date().toISOString(); fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.appendFileSync(f, `${JSON.stringify({ t, art: 'fehler', text: 'ohne Version' })}\n${JSON.stringify({ t, v: '0.0.1', art: 'fehler', text: 'alte Version' })}\n`);
  await call('POST', '/api/fehler', { cookie: boss, body: { text: 'neue Version', ev: eid } });
  const d = (await call('GET', '/api/admin/server/diagnose', { cookie: boss })).json, all = d.liste.map((x) => x.text);
  assert.ok(all.includes('neue Version')); assert.ok(!all.includes('alte Version') && !all.includes('ohne Version'));
  assert.equal(d.liste.find((x) => x.text === 'neue Version').v, d.version); assert.equal(d.liste.find((x) => x.text === 'neue Version').ev.id, eid);
});
test('Bericht: Verlauf, Blickwinkel und Tabellen', async () => {
  const at = `/api/admin/events/${eid}/bericht`; assert.equal((await call('GET', at, { cookie: guest })).status, 401);
  const r = (await call('GET', at, { cookie: boss })).json; assert.equal(r.media, 1); assert.equal(r.active, 1); assert.equal(r.curve.peak.n, 1); assert.deepEqual(r.moments, []);
  // Drei Leute innerhalb von zwei Minuten sind ein Moment, dieselbe Person dreimal nicht
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'knipsrunde-b-')); const { curve, moments, table } = await import('../server/bericht.js'), { run } = await import('../server/db.js'), shot = (g, s, hearts = 0) => ({ id: `${g}-${s}`, g, name: `G${g}`, taken: 1e12 + s * 1000, hearts, type: 'photo' });
  const [m, ...rest] = moments([shot(1, 0), shot(1, 10, 2), shot(2, 60), shot(3, 110), shot(4, 900), shot(4, 910), shot(4, 920)]);
  assert.equal(rest.length, 0); assert.equal(m.people, 3); assert.deepEqual(m.pics.map((p) => p.id), ['1-10', '2-60', '3-110']);
  const c = curve([shot(1, 0), shot(2, 30), shot(3, 7200)], { starts: 1e12, ends: 1e12 + 72e5 }); assert.equal(c.bars.reduce((a, b) => a + b.n, 0), 3); assert.ok(c.bars.length <= 49);
  // Namen von Gästen dürfen in Excel keine Formel werden
  run("INSERT INTO events (id, code, tv, name, starts, ends, created) VALUES (1, 'A', 'B', 'F', 1, 2, 1)");
  assert.match(table({ id: 1 }, 'gaeste', [{ id: 9, name: '=1+1', hearts: 0, extra: 0, points: 0 }], (k) => k, 'de'), /;?'=1\+1;/);
  const csv = await fetch(`${U}${at}/bilder.csv`, { headers: { cookie: boss, 'accept-language': 'de' } }); assert.equal(csv.status, 200); assert.match(await csv.text(), /Mia;Foto/); assert.equal((await call('GET', `${at}/anderes.csv`, { cookie: boss })).status, 404);
});
test('Seiten nennen alle ihre Bausteine im Voraus, und es gibt sie wirklich', async () => {
  for (const [url, cookie] of [['/admin', boss], [`/e/${code}`, guest], ['/tv'], ['/box']]) {
    const t = await (await fetch(U + url, { headers: cookie ? { cookie } : {} })).text(), l = [...t.matchAll(/modulepreload" href="([^"]+)"/g)].map((x) => x[1]); assert.ok(l.length > 2, url); assert.ok(l.includes('/sprache.js'));
    assert.equal(t.includes('name="dabei"'), Boolean(cookie)); for (const x of l) assert.equal((await fetch(U + x)).status, 200, x);
  }
});
test('Handbuch und Lizenzliste sind vollständig', async () => {
  const root = path.join(import.meta.dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8'), docs = fs.readdirSync(path.join(root, 'docs')).filter((f) => f.endsWith('.md')), files = [...docs.map((f) => `docs/${f}`), 'DRITTE.txt', 'public/lizenz/DRITTE.txt'], old = files.map(read);
  await import('../werkzeug/doku.mjs');
  files.forEach((f, i) => { const now = read(f); fs.writeFileSync(path.join(root, f), old[i]); assert.equal(now, old[i], `${f} ist veraltet, bitte „npm run doku“ ausführen`); });
});

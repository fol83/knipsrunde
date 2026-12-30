// Macht die Screenshots fürs Handbuch: node werkzeug/bilder.mjs [de|en] (braucht playwright, ffmpeg und openssl, hinter einem Proxy NO_PROXY=fest.example.org).
// Startet eine Demo-Knipsrunde mit gezeichneten Bildern und erfundenen Namen und fotografiert jeden Schritt.
import { execFileSync, execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.dirname(HERE), L = process.argv[2] === 'en' ? 'en' : 'de', only = process.argv[3]?.split(',');
const need = (n) => { try { return createRequire(`${APP}/`)(n); } catch { return createRequire(`${execSync('npm root -g').toString().trim()}/`)(n); } }, { chromium } = need('playwright'), sharp = need('sharp');
const OUT = path.join(APP, 'public/hilfe/bilder', L), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bilder-')), PORT = 8495, TLS = 8496, HOST = 'fest.example.org', U = `https://${HOST}`, sleep = (ms) => new Promise((r) => setTimeout(r, ms)); fs.mkdirSync(OUT, { recursive: true });
const W = L === 'de' ? { ev: 'Mias 30. Geburtstag', place: 'Seewiese 4', word: 'Sonnenblume', hi: 'Schön, dass du da bist!', task: ['Selfie mit dem Geburtstagskind', 'Der beste Tanzschritt', 'Jemand lacht Tränen'], buffet: 'Fotos vom Buffet', cap: ['Ausblasen!', 'Beste Truppe', 'Prost!'], trip: 'Zwei Wochen am Meer', notes: ['Angekommen! Erst mal ein Eis.', 'Den ganzen Tag auf dem Boot.'], towns: ['Heiligenhafen', 'Fehmarn'], names: ['Jonas', 'Lena', 'Emre', 'Oma Inge', 'Paul'], frame: 'Herz' }
  : { ev: 'Mia’s 30th birthday', place: '4 Lake Meadow', word: 'Sunflower', hi: 'Great to have you here!', task: ['Selfie with the birthday girl', 'The best dance move', 'Someone crying with laughter'], buffet: 'Photos of the buffet', cap: ['Make a wish!', 'Best crew', 'Cheers!'], trip: 'Two weeks by the sea', notes: ['We made it! Ice cream first.', 'All day on the boat.'], towns: ['Heiligenhafen', 'Fehmarn'], names: ['James', 'Emma', 'Emre', 'Grandma Joy', 'Paul'], frame: 'Heart' };

/* Server und davor ein kleiner https-Eingang, damit Adressen und Kamera wie im echten Betrieb aussehen */
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', `${TMP}/k`, '-out', `${TMP}/c`, '-days', '2', '-subj', `/CN=${HOST}`], { stdio: 'ignore' });
const srv = spawn('node', ['server/index.js'], { cwd: APP, env: { ...process.env, DATA_DIR: `${TMP}/data`, PORT, PUBLIC_URL: U, MIN_FREE_GB: 0.1, KARTEN_URL: 'aus' }, stdio: ['ignore', 'ignore', 'inherit'] });
const front = https.createServer({ key: fs.readFileSync(`${TMP}/k`), cert: fs.readFileSync(`${TMP}/c`) }, (q, r) => { const o = http.request({ host: '127.0.0.1', port: PORT, path: q.url, method: q.method, headers: { ...q.headers, 'x-forwarded-proto': 'https', 'x-forwarded-for': q.headers['x-demo'] || '192.168.1.20' } }, (s) => { r.writeHead(s.statusCode, s.headers); s.pipe(r); }); o.on('error', () => r.destroy()); q.pipe(o); }).listen(TLS);
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch { /* startet noch */ } await sleep(200); }
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-t', '3', '-i', path.join(HERE, 'bilder/gruppe.jpg'), '-vf', 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720', '-r', '5', '-pix_fmt', 'yuvj420p', '-q:v', '2', `${TMP}/cam.mjpeg`]);
const b = await chromium.launch({ args: [`--host-resolver-rules=MAP ${HOST}:443 127.0.0.1:${TLS}`, '--no-proxy-server', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${TMP}/cam.mjpeg`] });
const ctx = (w, h, dpr, more = {}) => b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, locale: L === 'de' ? 'de-DE' : 'en-GB', timezoneId: 'Europe/Berlin', ignoreHTTPSErrors: true, ...more });
const J = (p, m, u, d) => p.evaluate(async ([m, u, d]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d ? JSON.stringify(d) : undefined }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${m} ${u}: ${r.status} ${j.error}`); return j; }, [m, u, d]);
const up = (p, code, f, cap, taken, challenge) => p.evaluate(async ([code, s, cap, taken, challenge]) => { const x = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), r = await (await fetch(`/api/e/${code}/upload`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ size: x.length, caption: cap, taken, challenge }) })).json(); await fetch(`/api/e/${code}/upload/${r.id}?offset=0`, { method: 'PUT', body: x }); return r.id; }, [code, fs.readFileSync(path.join(HERE, 'bilder', `${f}.jpg`)).toString('base64'), cap || '', taken, challenge]);
/** Bildschirmfoto als WebP. o.el: nur dieses Element, o.width: Breite der Datei */
async function shot(p, name, o = {}) {
  if (only && !only.includes(name)) return; await p.addStyleTag({ content: 'dialog{border-radius:0!important}' }).catch(() => {}); await sleep(o.wait ?? 700); const raw = o.el ? await p.locator(o.el).first().screenshot() : await p.screenshot(o.clip ? { clip: o.clip } : {});
  const f = path.join(OUT, `${name}.webp`); await sharp(raw).resize({ width: o.width || (p.viewportSize().width < 600 ? 640 : 1360), withoutEnlargement: true }).webp({ quality: 80 }).toFile(f); console.log(name, Math.round(fs.statSync(f).size / 1024), 'KB');
}
const step = async (n, f) => { try { await f(); } catch (e) { console.log('FEHLER', n, e.message.split('\n')[0].slice(0, 200)); } };
const phone = { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' };
try {
  const c = await ctx(1280, 830, 1.5), p = await c.newPage(); p.on('pageerror', (e) => console.log('SEITE', e.message)); await p.goto(`${U}/admin`); await sleep(800);
  await step('einrichten', async () => { { const q = await c.newPage(); await q.goto(`http://127.0.0.1:${PORT}/admin`); await sleep(900); await shot(q, 'a-erststart'); await q.close(); } const who = JSON.stringify({ user: 'mia', password: 'Kamel-Wolke-Tanne-7' }), r = await fetch(`http://127.0.0.1:${PORT}/api/admin/setup`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: who }); if (!r.ok) throw new Error(await r.text()); await J(p, 'POST', '/api/admin/login', JSON.parse(who)); await p.goto('about:blank'); await p.goto(`${U}/admin#/einrichtung/name`); await sleep(1500); await shot(p, 'a-assistent'); await J(p, 'PATCH', '/api/admin/konto', { setup: 'fertig' }).catch(() => {}); });
  const now = Date.now(), H = 36e5, e = await J(p, 'POST', '/api/admin/events', { name: W.ev, place: W.place, welcome: W.hi, starts: now - 2 * H, ends: now + 5 * H, codeword: W.word, color: 'gelb', challenges: W.task.map((title, i) => ({ title, points: [10, 10, 15][i] })) }), A = `/api/admin/events/${e.id}`, code = (await J(p, 'GET', A)).event.code;
  await J(p, 'POST', '/api/admin/events', { name: L === 'de' ? 'Silvester am See' : 'New Year at the lake', place: W.place, starts: now + 9 * 24 * H, ends: now + 9 * 24 * H + 8 * H, color: 'blau', challenges: [] }).catch((x) => console.log(x.message));
  const ch = async (d) => J(p, 'POST', `${A}/challenges`, { state: 'active', points: 5, ...d }); await ch({ title: W.buffet, starts: now + 40 * 6e4, mins: 10, bonus: 5 }).catch((x) => console.log(x.message));
  /* Gäste */
  const g = []; for (const n of W.names) { const x = await (await ctx(390, 780, 2, phone)).newPage(); await x.goto(U); g.push(x); if (n !== W.names[0]) await J(x, 'POST', `/api/e/${code}/join`, { name: n, word: W.word }); }
  const G = g[0]; G.on('pageerror', (x) => console.log('GAST', x.message)); await G.addInitScript(() => { let s = 'default'; Object.defineProperty(Notification, 'permission', { get: () => s }); Notification.requestPermission = async () => (s = 'granted'); PushManager.prototype.getSubscription = async () => null; });
  await G.goto(`${U}/e/${code}`); await G.waitForSelector('[name=name]'); await G.fill('[name=codewort]', W.word); await G.fill('[name=name]', W.names[0]); await shot(G, 'g-mitmachen');
  await G.click('button[type=submit]'); await G.waitForSelector('dialog[open]'); await shot(G, 'g-push'); await G.locator('dialog[open] .btn').last().click();
  const ids = (await J(p, 'GET', A)).challenges.map((x) => x.id), plan = [[1, 'ballons'], [2, 'burger'], [3, 'gruppe', 1, 2], [4, 'torte', 0], [1, 'tanz', , 1], [2, 'prost', 2], [3, 'hund'], [1, 'sprung', , 1], [4, 'see']]; let t = now - 100 * 6e4;
  for (const [i, f, cap, k] of plan) await up(g[i], code, f, cap === undefined ? '' : W.cap[cap], t += 9 * 6e4, k === undefined ? undefined : ids[k]);
  for (let i = 0; i < 200; i++) { const m = (await J(p, 'GET', A)).media; if (m.length >= plan.length && m.every((x) => x.st === 'ready')) break; await sleep(300); }
  const M = (await J(p, 'GET', A)).media, chs = (await J(p, 'GET', A)).challenges;
  for (const [n, x] of g.entries()) for (const m of M.filter((_, k) => (k + n) % 2 || k < 2)) await J(x, 'POST', `/api/e/${code}/media/${m.id}/heart`, { on: true }).catch(() => {});
  for (const m of M.slice(0, 3)) await J(p, 'PATCH', `${A}/media/${m.id}`, { fav: true }).catch(() => {});
  /* Ansicht der Gäste */
  await G.goto('about:blank'); await G.goto(`${U}/e/${code}`); await G.waitForSelector('.dock'); await shot(G, 'g-galerie', { wait: 1500 });
  await step('g-teilen', async () => { await G.setInputFiles('#in-mediathek', [path.join(HERE, 'bilder/selfie.jpg')]); await sleep(1800); await shot(G, 'g-teilen'); await G.locator('dialog[open] .btn.main, .review .btn.main').first().click(); await sleep(2500); });
  await step('g-bild', async () => { await G.locator('.cell').nth(0).click(); await sleep(1500); await shot(G, 'g-bild'); await G.keyboard.press('Escape'); await sleep(500); });
  await step('g-challenges', async () => { await G.locator('.dock button, .dock a').filter({ hasText: 'Challenges' }).first().click(); await shot(G, 'g-challenges', { wait: 1200 }); });
  await step('g-daumen', async () => { await G.goto('about:blank'); await G.goto(`${U}/e/${code}`); await G.waitForSelector('.dock'); await sleep(1200); await G.locator('.shutter').click(); await G.locator('.sheet .thumb button').first().click(); await shot(G, 'g-daumen'); await G.locator('.sheet .thumb button').nth(1).click(); });
  await step('g-menue', async () => { await G.goto('about:blank'); await G.goto(`${U}/e/${code}`); await sleep(1200); await G.locator('header button, .top button').last().click(); await shot(G, 'g-menue', { wait: 900 }); });
  /* Verwaltung */
  const go = async (h, w = 1300) => { await p.goto('about:blank'); await p.goto(`${U}/admin#/${h}`); await sleep(w); }, tab = (x, w) => go(`e/${e.id}/${x}`, w);
  await step('a-planen', async () => { await go(''); await p.locator('button, a').filter({ hasText: L === 'de' ? /^Planen$|Veranstaltung planen/ : /^Plan$|Plan event|Plan an event/ }).first().click(); await sleep(600); await p.locator('dialog[open] input').first().fill(L === 'de' ? 'Gartenparty' : 'Garden party'); await shot(p, 'a-planen'); });
  await tab('start', 1800); await shot(p, 'a-uebersicht'); await tab('einladen'); await shot(p, 'a-einladen'); await tab('karte', 3500); await shot(p, 'a-karte');
  await step('a-editor', async () => { await p.click('.newcard'); await p.waitForSelector('.werk'); await sleep(2500); await p.locator('.wlayers button.grow').filter({ hasText: W.ev }).first().click(); await shot(p, 'a-editor', { wait: 1200 }); });
  await tab('bilder', 1800); await shot(p, 'a-galerie');
  for (const [i, ip] of [[1, '192.168.1.31'], [2, '93.184.215.14'], [3, '192.168.1.33']]) { await g[i].setExtraHTTPHeaders({ 'x-demo': ip }); await g[i].goto(`${U}/e/${code}`); await sleep(900); }
  await tab('gaeste', 1800); await shot(p, 'a-gaeste');
  await step('verbindungen', async () => { const el = p.locator('.panel').filter({ has: p.locator('h2', { hasText: L === 'de' ? 'Verbindungen' : 'Connections' }) }).first(); await el.scrollIntoViewIfNeeded(); await sleep(600); const bx = await el.boundingBox(); await shot(p, 'a-verbindungen', { clip: { x: bx.x, y: bx.y, width: bx.width, height: Math.min(bx.height, 830 - bx.y) }, width: 1100 }); });
  await step('gast', async () => { await tab('gaeste'); await p.locator(`[aria-label*="${W.names[4]}"]`).first().click(); await shot(p, 'a-gast', { el: 'dialog[open]', width: 800 }); });
  await tab('admins', 1600); await shot(p, 'a-admins'); await p.route('**/schirme', (r) => r.fulfill({ json: { boss: true, airplay: true, list: [{ id: 'a', kind: 'airplay', name: L === 'de' ? 'Wohnzimmer' : 'Living room', model: 'AppleTV14,1', paired: true, state: 'laeuft' }, { id: 'b', kind: 'cast', name: 'Google TV', model: 'Chromecast', paired: true, state: null }, { id: 'c', kind: 'airplay', name: L === 'de' ? 'Partykeller' : 'Basement', model: 'Smart TV', paired: false, state: null }] } })); await tab('slideshow', 1600); await shot(p, 'a-slideshow'); await step('senden', async () => { const el = p.locator('details[open]').filter({ hasText: 'Chromecast' }).first(); await el.scrollIntoViewIfNeeded(); await shot(p, 'a-senden', { el: 'details[open]:has-text("Chromecast")', width: 1000 }); }); await p.unroute('**/schirme'); await tab('challenges'); await shot(p, 'a-challenges'); await tab('fotobox', 1800); await shot(p, 'a-fotobox'); await tab('film'); await shot(p, 'a-film'); await tab('fotobuch', 3500); await shot(p, 'a-fotobuch');
  await step('buch', async () => { await p.locator('.btn').filter({ hasText: L === 'de' ? 'Im Editor selbst gestalten' : 'Design it yourself in the editor' }).click(); await p.waitForSelector('.werk'); await sleep(2000); await p.locator('.wstrip > button').nth(3).click(); await shot(p, 'a-buch', { wait: 2000 }); });
  await tab('einstellungen'); await shot(p, 'a-einstellungen');
  await go('server', 2000); await shot(p, 'a-server');
  await step('zugang', async () => { await p.locator('.times').scrollIntoViewIfNeeded(); await shot(p, 'a-zugang', { el: '.times', width: 1000 }); });
  await step('raspi', async () => { await p.locator('.rank').filter({ hasText: 'Raspberry Pi 5' }).locator('button').click(); await shot(p, 'a-raspi', { el: 'dialog[open]', width: 900 }); await p.keyboard.press('Escape'); });
  await go('konto', 1200); await shot(p, 'a-anmeldung');
  /* Bildschirm */
  const tv = await (await ctx(1280, 720, 1)).newPage(); await step('tv', async () => {
    await tv.goto(`${U}/tv`); await sleep(1500); await shot(tv, 'tv-code', { width: 1000 }); const cd = (await tv.locator('.code').innerText()).trim(); await J(p, 'PATCH', A, { settings: { duration: 4, ranking: false, challenges: false, order: 'time', transition: 'fade' } }); await J(p, 'POST', `${A}/tv`, { code: cd }); await tv.waitForURL(/\/tv\/.+/); await tv.addStyleTag({ content: '#hint{display:none!important}' }); await sleep(4500); await shot(tv, 'tv-slideshow', { width: 1000 });
    await J(p, 'PATCH', `${A}/challenges/${chs[1].id}`, { blitz: 10 }); await sleep(6200); await shot(tv, 'tv-challenge', { width: 1000 }); await G.goto('about:blank'); await G.goto(`${U}/e/${code}`); await G.waitForSelector('.dock'); await sleep(1500); await shot(G, 'g-countdown', { wait: 400 }); });
  /* Fotobox */
  await step('box', async () => { const bx = await J(p, 'GET', `${A}/box`), q = await (await ctx(1180, 820, 1.2)).newPage(); await q.goto(`${U}${new URL(bx.link).pathname}`); await sleep(2500); await q.locator('button').filter({ hasText: L === 'de' ? 'Fotobox starten' : 'Start' }).first().click(); await sleep(3500); await shot(q, 'box-live', { width: 1000, wait: 100 }); });
  /* Reise */
  await step('reise', async () => {
    const D = 24 * H, r = await J(p, 'POST', '/api/admin/events', { name: W.trip, trip: true, starts: now - 6 * D, ends: now + 7 * D, color: 'blau', challenges: [] }), rc = (await J(p, 'GET', `/api/admin/events/${r.id}`)).event.code; await J(G, 'POST', `/api/e/${rc}/join`, { name: W.names[0] }); let d = now - 6 * D + 2 * H; for (const f of ['fenster', 'eis', 'strand', 'boot', 'burg', 'paella', 'berge', 'abend']) { await up(G, rc, `r_${f}`, '', d); d += 11 * H; }
    for (let i = 0; i < 200; i++) { const m = (await J(p, 'GET', `/api/admin/events/${r.id}`)).media; if (m.length === 8 && m.every((x) => x.st === 'ready')) break; await sleep(300); }
    const day = (n) => new Date(now + n * D).toLocaleDateString('sv-SE'); for (const [n, k] of [[-6, 0], [-5, 1]]) await J(G, 'PUT', `/api/e/${rc}/day/${day(n)}`, { text: W.notes[k] }).catch((x) => console.log(x.message));
    await G.goto('about:blank'); await G.goto(`${U}/e/${rc}`); await sleep(2500); await G.keyboard.press('Escape'); await shot(G, 'g-reise', { wait: 1200 }); await go(`e/${r.id}/start`, 2000); await shot(p, 'a-reise'); });
} finally { await b.close(); srv.kill(); front.close(); front.closeAllConnections(); await sleep(500); fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
process.exit(0);

import { T, locale } from './i18n.js';
import { setLook } from './looks.js';
import { FILTERS, FRAMES, composeBox, css, filtered, loadOwn, ownFor, paintFrame, paper, slots } from './boxlook.js';
import { $, ApiError, api, attempt, btn, fill, h, icon, iconBtn, live, sheet, toast } from './common.js';

const app = $('#app'), m = location.pathname.match(/^\/e\/([^/]+)\/box/), code = m?.[1].toUpperCase(), root = `/api/e/${code}`;
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const store = { get(k) { try { return localStorage.getItem(`kr_box_${k}`); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(`kr_box_${k}`) : localStorage.setItem(`kr_box_${k}`, v); } catch { /* privater Modus */ } } };
let S, stream, video, turn = 0, busy = false, idle = false, shut = false; // shut: gerade geschlossen oder pausiert

/* ---------- Anmeldung ---------- */
function login() {
  document.title = T`Fotobox anmelden`;
  const c = h('input', { required: true, maxlength: 12, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: store.get('code') || new URLSearchParams(location.search).get('code') || '' });
  const p = h('input', { required: true, maxlength: 7, inputmode: 'numeric', autocomplete: 'off', class: 'pinf' }), err = h('p', { role: 'alert', hidden: true });
  fill(app, h('form', { class: 'welcome', onsubmit: async (e) => { e.preventDefault(); err.hidden = true; try { const r = await api('POST', '/api/box/login', { code: c.value, pin: p.value }); location.href = `/e/${r.code}/box`; } catch (x) { err.textContent = x.message; err.hidden = false; p.value = ''; p.focus(); } } },
    h('div', { class: 'stack' }, h('h1', {}, T`Fotobox`), h('p', {}, T`Melde dieses Gerät als Fotobox an. Code und PIN stehen in der Verwaltung deiner Veranstaltung unter „Fotobox“.`)),
    h('div', { class: 'stack glass' }, h('label', { class: 'f' }, T`Code der Veranstaltung`, c), h('label', { class: 'f' }, T`PIN der Fotobox`, p), err, btn(T`Anmelden`, null, { type: 'submit', cls: 'main wide' }))));
}

/* ---------- Kamera ---------- */
const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
/** Android gibt die Kamera nach einem Wechsel oft erst nach einem Moment frei, manche Geräte kennen die gewünschte Auflösung nicht */
async function camera(facing) {
  const size = { width: { ideal: 2560 }, height: { ideal: 1920 }, frameRate: { ideal: 30 } };
  // „Muss“ statt „soll“: Manche Android-Geräte öffnen sonst einfach die Rückkamera. Geräte ohne diese Angabe, zum Beispiel Laptops, bekommen danach ihre einzige Kamera.
  try { return await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { exact: facing }, ...size } }); } catch (e) { if (['NotAllowedError', 'SecurityError'].includes(e.name)) throw e; }
  for (let i = 0; ; i++) {
    try { return await navigator.mediaDevices.getUserMedia({ audio: false, video: i > 2 ? { facingMode: { ideal: facing } } : { facingMode: { ideal: facing }, ...size } }); } catch (e) {
      if (i > 3 || ['NotAllowedError', 'NotFoundError', 'SecurityError'].includes(e.name)) throw e; await pause(600);
    }
  }
}
/** Es beginnt immer mit der Kamera, die der Gastgeber vorgibt, normalerweise vorn. Ein Wechsel am Gerät gilt nur kurz. */
const preset = () => (S.box.cam === 'hinten' ? 'environment' : 'user'), other = () => (preset() === 'user' ? 'environment' : 'user'), BACK = 120e3;
let turned = 0;
async function openCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  if (!navigator.mediaDevices?.getUserMedia) throw new Error(T`Dieser Browser gibt die Kamera hier nicht frei. Öffne die Fotobox über die https-Adresse.`);
  const facing = turned ? other() : preset();
  try { stream = await camera(facing); } catch (e) {
    throw new Error(e.name === 'NotAllowedError' ? T`Die Kamera ist gesperrt. Erlaube sie in den Einstellungen des Browsers für diese Seite.` : e.name === 'NotFoundError' ? T`An diesem Gerät ist keine Kamera.` : T`Die Kamera startet nicht. Vielleicht nutzt sie gerade eine andere App.`);
  }
  const track = stream.getVideoTracks()[0], real = track.getSettings().facingMode || facing;
  track.addEventListener('ended', () => { if (stream?.getVideoTracks()[0] === track) setTimeout(() => restart(), 1500); });
  video = h('video', { autoplay: true, playsinline: true, muted: true, class: real === 'environment' ? '' : 'mirror' }); video.muted = true; video.srcObject = stream;
  await video.play().catch(() => {});
  for (let i = 0; i < 50 && !video.videoWidth; i++) await sleep(100);
}
let opening = false;
const restart = async () => { if (opening) return; opening = true; try { await openCamera(); if (!busy) home(); } catch (e) { problem(e.message, T`Noch einmal versuchen`, restart); } finally { opening = false; } };
/** Nach Standby oder einem Anruf liefert das iPhone manchmal nur noch ein stehendes oder schwarzes Bild, ohne es zu melden */
async function alive() {
  if (document.hidden || !stream || !video || opening || busy) return; if (turned && idle && Date.now() - turned > BACK) { turned = 0; return restart(); } const track = stream.getVideoTracks()[0], was = video.currentTime;
  if (track?.readyState !== 'live') return restart();
  video.play().catch(() => {}); await sleep(1500); if (document.hidden || opening || busy || !idle || stream.getVideoTracks()[0] !== track) return;
  if (track.muted || video.currentTime === was) restart();
}
setInterval(alive, 20e3);
let lock; const awake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {}); };
document.addEventListener('visibilitychange', () => { if (document.hidden) return; retry?.(); if (!stream) return; if (!lock || lock.released) awake(); alive(); });
addEventListener('online', () => retry?.());

/* ---------- Bild zusammensetzen ---------- */
// Was die Gäste gerade eingestellt haben. Nach jedem Bild geht es mit der Vorgabe des Gastgebers weiter.
let look = {};
const reset = () => { look = { frame: S.box.frame, filter: S.box.filter }; };
const allowed = () => { if (!S.box.frames.includes(look.frame)) look.frame = S.box.frame; if (!S.box.filters.includes(look.filter)) look.filter = S.box.filter; };
const wide = () => innerWidth > innerHeight;
const slotSize = (kind) => slots(kind, look.frame, paper(wide()))[0].slice(2);
function grab([w, hh]) {
  const vw = video.videoWidth, vh = video.videoHeight, k = Math.max(w / vw, hh / vh), sw = w / k, sh = hh / k;
  const c = h('canvas', { width: Math.round(w), height: Math.round(hh) });
  const x = c.getContext('2d'); if (video.classList.contains('mirror')) { x.translate(c.width, 0); x.scale(-1, 1); }
  x.imageSmoothingQuality = 'high'; x.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, c.width, c.height);
  return c;
}
const compose = (kind, shots) => composeBox(shots, kind, { ...look, ev: S.event, wide: wide() });
/** Kamerabild im gewählten Rahmen, damit man vorher sieht, was herauskommt */
function stageOf(kind) {
  video.style.filter = css(look.filter);
  if (kind === 'collage' || look.frame === 'ohne') { video.removeAttribute('width'); return [slotSize(kind), video]; }
  const size = paper(wide()), [x, y, w, hh] = slots(kind, look.frame, size)[0], c = h('canvas', { width: size[0] / 2, height: size[1] / 2 }), g = c.getContext('2d'), p = (a, b) => `${a / b * 100}%`;
  g.scale(0.5, 0.5); const own = look.frame === 'eigen' && ownFor(size); if (own) { g.drawImage(own.img, 0, 0, size[0], size[1]); c.style.cssText = 'position:relative;z-index:2;pointer-events:none'; } else paintFrame(g, look.frame, size, S.event);
  return [size, [c, h('div', { class: 'win', style: `left:${p(x, size[0])};top:${p(y, size[1])};width:${p(w, size[0])};height:${p(hh, size[1])}` }, video)]];
}
/** Zwei Knöpfe, die mit jedem Tipp weiterschalten. Hat der Gastgeber etwas fest vorgegeben, fehlt der Knopf. */
function looks(change) {
  const one = (key, list, all, label, ic) => list.length > 1 && h('button', { type: 'button', class: 'lookb', onclick: () => { look[key] = list[(list.indexOf(look[key]) + 1) % list.length]; change(); } }, icon(ic), h('span', {}, h('small', {}, label), h('b', {}, all(look[key]))));
  const l = [one('frame', S.box.frames, (k) => FRAMES[k].name, T`Rahmen`, 'frame'), one('filter', S.box.filters, (k) => FILTERS[k][0], T`Filter`, 'wand')].filter(Boolean);
  return l.length > 0 && h('div', { class: 'lookbs' }, l);
}

/* ---------- Hochladen im Hintergrund ---------- */
const queue = []; let sending = false, offline = false, retry = null;
/** Eine Anfrage, die nie antwortet, würde alle weiteren Bilder aufhalten. Das passiert auf iPhone und iPad nach Standby. */
const within = async (ms, fn) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { return await fn(c.signal); } finally { clearTimeout(t); } };
const nap = (ms) => new Promise((r) => { const t = setTimeout(r, ms); retry = () => { clearTimeout(t); r(); }; });
function share(blob) {
  const j = { blob, at: Date.now() }; j.done = new Promise((r) => { j.ok = r; }); queue.push(j); send(); return j;
}
async function send() {
  if (sending) return; sending = true;
  while (queue.length) {
    const j = queue[0]; let wait = 1500;
    for (;;) {
      try {
        const up = j.up || (j.up = await within(20e3, async (signal) => { const r = await fetch(`${root}/upload?box=1`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ size: j.blob.size, caption: '', taken: j.at }) }), d = await r.json().catch(() => null); if (!r.ok) throw new ApiError(r.status, d); return d; }));
        const [r, d] = await within(90e3, async (signal) => { const x = await fetch(`${root}/upload/${up.id}?offset=0&box=1`, { method: 'PUT', signal, headers: { 'Content-Type': 'application/octet-stream' }, body: j.blob }); return [x, await x.json().catch(() => null)]; });
        if (!r.ok) { if (r.status === 404 || r.status === 409) j.up = null; throw new ApiError(r.status, d); }
        offline = false; j.ok(d.id); break;
      } catch (e) {
        if (e instanceof ApiError && [401, 403, 410, 413, 415].includes(e.status)) { toast(e.message, true); j.ok(null); break; }
        if (!offline) { offline = true; note(); }
        await nap(wait); wait = Math.min(wait * 1.7, 15000);
      }
    }
    queue.shift(); note();
  }
  sending = false;
}
addEventListener('beforeunload', (e) => { if (queue.length) e.preventDefault(); });

/* ---------- Bildschirme ---------- */
const big = (label, ic, fn, go) => h('button', { type: 'button', class: `big1 ${go ? 'go' : ''}`, onclick: fn }, ic && icon(ic), h('span', {}, label));
function booth(size, inside, ...side) {
  return fill(app, h('div', { class: 'booth' }, h('div', { class: 'plate' }, h('div', { class: `print ${[inside].flat(3).some((x) => x?.className === 'win') ? 'framed' : ''}`, style: `--w:${size[0]};--h:${size[1]}` }, inside)), h('div', { class: 'panelx' }, side)));
}
function problem(text, label, fn) { idle = false; fill(app, h('div', { class: 'welcome' }, h('h1', {}, T`Fotobox`), h('div', { class: 'stack' }, h('p', {}, text), label && btn(label, fn, { cls: 'main wide' }), btn(T`Fotobox beenden`, leave, { cls: 'wide' })))); }
/** Hinweise für den Gastgeber: Drucker und Verbindung */
function note() {
  const el = $('#note'); if (!el) return;
  const l = [S.print.hint && T`Drucker: ${T(S.print.hint)}`, offline && T`Gerade keine Verbindung. Die Bilder werden nachgereicht.`].filter(Boolean);
  fill(el, l.map((t) => h('div', { class: 'boxnote' }, h('p', {}, t))));
}
function home() {
  const my = ++turn; busy = false; idle = true; shut = Boolean(S.event.paused || !S.event.uploads);
  if (S.event.paused) return problem(T`Kurze Pause. Gleich geht es weiter.`);
  if (!S.event.uploads) return problem(S.event.phase === 'geplant' ? T`Die Fotobox öffnet, sobald die Veranstaltung beginnt.` : T`Hochladen ist gerade geschlossen. Der Gastgeber kann es in der Verwaltung öffnen.`);
  allowed(); const mode = S.box.mode;
  booth(...stageOf(mode === 'collage' ? 'collage' : 'einzel'),
    h('div', { class: 'head' }, h('div', {}, h('h1', {}, S.event.name)), h('div', { class: 'row', style: 'gap:0;flex-wrap:nowrap' }, h('span', { id: 'flip' }), iconBtn('lock', T`Fotobox beenden`, leave))),
    h('div', { id: 'note', class: 'stack' }), looks(home),
    h('div', { class: 'acts' }, mode !== 'collage' && big(T`Foto machen`, 'camera', () => shoot('einzel'), true), mode !== 'einzel' && big(T`4er-Collage`, 'grid', () => shoot('collage'), mode === 'collage')));
  video.play().catch(() => {}); note();
  navigator.mediaDevices.enumerateDevices().then((l) => { if (my === turn && l.filter((d) => d.kind === 'videoinput').length > 1) fill($('#flip'), iconBtn('flip', T`Kamera wechseln`, () => { turned = turned ? 0 : Date.now(); restart(); })); }).catch(() => {});
}
async function shoot(kind) {
  if (busy) return; busy = true; idle = false; const my = ++turn;
  if (!video.videoWidth) { busy = false; return restart(); }
  const size = slotSize(kind), n = kind === 'collage' ? 4 : 1, shots = [];
  const count = h('div', { class: 'cdown', 'aria-live': 'assertive' }), strip = h('div', { class: 'shots' }), step = h('h1');
  const [plate, inside] = stageOf(kind);
  booth(plate, [inside, strip, count], h('div', { class: 'stack' }, step, h('p', {}, T`Schaut in die Kamera!`)), h('div', { class: 'acts' }, big(T`Abbrechen`, 'close', home)));
  video.play().catch(() => {});
  for (let i = 0; i < n; i++) {
    step.textContent = n > 1 ? T`Bild ${i + 1} von ${n}` : T`Gleich geht’s los`;
    for (let s = i ? Math.min(S.box.secs, 3) : S.box.secs; s > 0; s--) { fill(count, h('b', {}, s)); await sleep(1000); if (my !== turn) return; }
    fill(count); const c = grab(size); shots.push(c);
    const f = h('div', { class: 'flash' }); document.body.append(f); setTimeout(() => f.remove(), 700);
    if (n > 1) { strip.append(small(filtered(small(c), look.filter))); await sleep(900); if (my !== turn) return; }
  }
  review(kind, shots);
}
const small = (c) => { const s = h('canvas', { width: 240, height: Math.round(240 * c.height / c.width) }); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height); return s; };
/** Läuft die Zeit ab, geht es von allein weiter, damit die Box für die Nächsten frei wird */
function timer(secs, fn) { const my = turn; setTimeout(() => { if (my === turn) fn(); }, secs * 1000); return h('div', { class: 'bar1', style: `--t:${secs}s` }, h('i')); }
function review(kind, shots) {
  ++turn; const pic = compose(kind, shots);
  const can = S.print.on && S.print.left > 0, auto = can && S.box.print === 'auto', manual = can && !auto;
  let used = false; const keep = (print) => async () => { if (used) return; used = true; const blob = await new Promise((r) => { pic.toBlob(r, 'image/jpeg', 0.93); }) || await new Promise((r) => { pic.toBlob(r, 'image/jpeg', 0.8); }); if (!blob) { toast(T`Das Bild ließ sich nicht speichern. Bitte noch einmal knipsen.`, true); home(); return; } done(pic, share(blob), print, auto); };
  booth([pic.width, pic.height], pic, h('div', { class: 'stack' }, h('h1', {}, T`Gefällt es euch?`), S.print.on && !can && h('p', {}, T`Das Fotopapier für heute ist aufgebraucht.`)), looks(() => { if (!used) review(kind, shots); }),
    h('div', { class: 'acts' }, manual && big(T`Drucken`, 'printer', keep(true), true), big(auto ? T`Behalten und drucken` : T`Behalten`, auto ? 'printer' : 'check', keep(false), !manual), big(T`Nochmal`, 'flip', () => { busy = false; shoot(kind); })), timer(25, keep(false)));
}
async function done(pic, job, print, auto) {
  reset(); const my = ++turn, take = h('div', { class: 'take' }, h('p', {}, T`Dein Bild wird geteilt …`)), state = h('p', {}, T`Es erscheint gleich in der Galerie.`);
  busy = false;
  booth([pic.width, pic.height], pic, h('div', { class: 'stack' }, h('h1', {}, print || auto ? T`Wird gedruckt` : T`Gespeichert`), state, h('div', { id: 'note', class: 'stack' })), take, h('div', { class: 'acts' }, big(T`Fertig`, 'check', home, true)), timer(25, home));
  note();
  const id = await job.done;
  if (id && print) { try { S.print = await api('POST', `${root}/box/print`, { id }); } catch (e) { if (my === turn) state.textContent = e.message; else toast(e.message, true); } }
  if (my !== turn) return;
  if (!id) { take.remove(); state.textContent = T`Das Bild konnte nicht geteilt werden.`; return; }
  if (S.event.moderation) { take.remove(); state.textContent = T`Der Gastgeber gibt es noch frei, dann ist es in der Galerie.`; return; }
  const q = await api('GET', `${root}/box/qr/${id}`).catch(() => null);
  if (q?.held && my === turn) { take.remove(); state.textContent = T`Der Gastgeber gibt es noch frei, dann ist es in der Galerie.`; return; }
  if (q && my === turn) fill(take, h('img', { src: q.qr, alt: '' }), h('p', {}, T`Scannen und aufs Handy mitnehmen`)); else take.remove();
}
function leave() {
  const p = h('input', { required: true, maxlength: 7, inputmode: 'numeric', autocomplete: 'off', class: 'pinf' });
  const d = sheet(T`Fotobox beenden`, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); if (queue.length) throw new Error(T`Es werden noch Bilder hochgeladen. Bitte kurz warten.`); try { await api('POST', `${root}/box/exit`, { pin: p.value }); } catch (x) { p.value = ''; throw x; } store.set('code', null); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); location.href = '/box'; }) }, h('label', { class: 'f' }, T`PIN der Fotobox`, p), btn(T`Beenden`, null, { type: 'submit', cls: 'main wide' })));
  setTimeout(() => d.close(), 30000);
}

/* ---------- Start ---------- */
const load = async () => { S = await api('GET', `${root}/box`); if (!look.frame) reset(); await loadOwn(S.box.own, (k, v) => `${root}/box/rahmen/${k}?v=${v}`); setLook(S.event); document.title = T`Fotobox: ${S.event.name}`; };
async function start() {
  if (document.documentElement.requestFullscreen && !navigator.standalone) document.documentElement.requestFullscreen().catch(() => {});
  awake();
  await restart();
}
const emptied = async () => { for (let i = 0; i < 60 && queue.length; i++) await sleep(1000); };
async function boot() {
  if (!code) { const c = store.get('code'); if (c) { try { await api('GET', `/api/e/${c}/box`); location.replace(`/e/${c}/box`); return; } catch (e) { if (!e.status) { setTimeout(boot, 4000); } } } return login(); }
  try { await load(); } catch (e) { if ([401, 404].includes(e.status)) { location.replace(`/box?code=${encodeURIComponent(code)}`); return; } problem(e.message, T`Noch einmal versuchen`, () => location.reload()); return; }
  store.set('code', code); $('link[rel=manifest]')?.setAttribute('href', `${root}/box/app.webmanifest`);
  fill(app, h('div', { class: 'welcome' }, h('div', { class: 'stack' }, h('h1', {}, T`Fotobox`), h('p', {}, S.event.name)), h('div', { class: 'stack' }, h('p', {}, T`Stell das Tablet quer auf Augenhöhe und schließ es ans Ladekabel an. Beim Start fragt der Browser einmal nach der Kamera.`), btn(T`Fotobox starten`, attempt(start), { ic: 'camera', cls: 'main wide' }))));
  const again = async () => { try { const was = JSON.stringify([S.event, S.box]); await load(); if ((idle || (shut && stream)) && was !== JSON.stringify([S.event, S.box])) home(); else note(); } catch (e) { if (e.status === 401) location.replace(`/box?code=${encodeURIComponent(code)}`); } };
  live(`${root}/box/live`, { async box(b) { const cam = S.box.cam; S.box = b.box; await loadOwn(b.box.own, (k, v) => `${root}/box/rahmen/${k}?v=${v}`); S.print = b.print; if (idle) { reset(); if (cam !== S.box.cam && stream) { turned = 0; restart(); } else home(); } }, druck(p) { S.print = p; note(); }, event: again, raus: again,
    // Die Hauptverwaltung trennt dieses Gerät oder gibt es einer anderen Veranstaltung. Offene Bilder gehen vorher noch raus.
    async trennen({ frei }) { await emptied(); await api('POST', `${root}/box/exit`, { frei }).catch(() => {}); store.set('code', null); location.href = '/box'; }, async wechsel({ zu, frei }) { await emptied(); await api('POST', `${root}/box/exit`, { frei }).catch(() => {}); store.set('code', null); location.href = zu; } }, again);
  setInterval(again, 60000); // falls die Live-Verbindung unbemerkt weg ist
  let r; addEventListener('resize', () => { clearTimeout(r); r = setTimeout(() => { if (idle) home(); }, 250); });
}
boot();

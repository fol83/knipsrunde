import { setLook } from './looks.js';
import * as globe from '../../karte/globus.js';
import { T } from './i18n.js';
import { $, api, clock, fill, h, iconBtn, live, plural, serverClock, byShots, crown, topShots, stack, taskPhase, vitals } from './common.js';

// /tv/<Schlüssel> ist der Bildschirm, /e/<Code>/live dieselbe Slideshow in der Gäste-App
const [, area, token] = location.pathname.split('/');
const inApp = area === 'e', root = inApp ? `/api/e/${token}/show` : `/api/tv/${token}`;
const stage = $('#stage'), over = $('#over'), hint = $('#hint');
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

/* Der Bildschirm merkt sich seine Feier. So läuft sie nach einem Stromausfall ohne neuen Code weiter. „/tv?neu“ vergisst sie. */
const memory = { get() { try { return localStorage.getItem('tv') || ''; } catch { return ''; } }, set(v) { try { if (v) localStorage.setItem('tv', v); else localStorage.removeItem('tv'); } catch { /* ohne Speicher eben mit Code */ } } };
if (token) start(); else again();
async function again() {
  const t = memory.get(); if (new URLSearchParams(location.search).has('neu') || !t) { memory.set(''); pair(); return; }
  for (;;) { try { const s = await api('GET', `/api/tv/${t}/state`); if (Date.now() < s.event.ends + 12 * 36e5) { location.replace(`/tv/${t}`); return; } break; } catch (e) { if (e.status) break; await sleep(3000); } }
  memory.set(''); pair();
}

/* ---------- Verbinden per Zahlencode ---------- */
async function pair() {
  for (;;) {
    try {
      const p = await api('POST', '/api/tv/pair');
      fill(stage, p.first ? h('div', { class: 'scene card' }, h('h1', {}, T`Fast geschafft`), h('p', {}, T`Öffne auf dem Handy oder Computer im selben Netz diese Adresse und lege dein Passwort fest:`), h('div', { class: 'code', style: 'font-size:calc(5 * var(--u));letter-spacing:0' }, p.first.replace('http://', ''))) : h('div', { class: 'scene card' }, h('h1', {}, T`Bildschirm verbinden`), h('div', { class: 'code' }, p.code), h('p', {}, T`Öffne auf dem Handy deine Veranstaltung, tippe auf „Slideshow“ und gib diesen Code ein.`)));
      const since = Date.now();
      for (;;) {
        await sleep(2000);
        const r = await api('GET', `/api/tv/pair/${p.poll}`).catch((e) => { if (e.status === 404) throw e; return {}; });
        if (p.first && Date.now() - since > 15e3) break;
        if (r.tv) { memory.set(r.tv); location.replace(`/tv/${r.tv}`); return; }
      }
    } catch { await sleep(3000); }
  }
}

/* ---------- Slideshow ---------- */
let S, opt, timer, turn = 0, paused = false, sinceCard = 0, cardFlip = 0, pos = -1, history = [], back = 0;
const fresh = [], shown = new Map();
const find = (id) => S.media.find((m) => m.id === id);
const usable = () => S.media.filter((m) => (opt.videos || m.type === 'photo') && (!opt.onlyFav || m.fav));
// Von ähnlichen Fotos läuft nur das beste
const pool = () => (S.event.stack ? stack(usable()).map((s) => s[0]) : usable());
const same = (m) => (S.event.stack && m.type === 'photo' && m.grp) || m.id;
/** Ort eines Bildes, bei einer Reise */
const where = (m) => m.geo || S.trip?.places.find((p) => p.day === m.day) || null;
let at = null, flown = 0;
/** Bei einer Reise fliegt der Globus zum nächsten Ort, bevor dessen Bilder kommen */
async function flightTo(m, my) {
  const p = S.event.trip && !document.hidden && where(m), from = at;
  // Bei zufälliger Reihenfolge wäre sonst ständig Flugbetrieb
  if (!p || (opt.order === 'mix' && Date.now() - flown < 120e3)) return my;
  at = p; if (from && globe.km(from, p) < 30) return my;
  flown = Date.now();
  const c = h('canvas', { class: 'globe', width: Math.min(1920, innerWidth * devicePixelRatio), height: Math.min(1920, innerWidth * devicePixelRatio) * innerHeight / innerWidth });
  showCard(h('div', { class: 'scene' }, c), 30); tell({ secs: 6 }); my = turn;
  await globe.fly(c, from, p, { secs: from ? 4.5 : 4, color: S.event.color, alive: () => my === turn }).catch(() => {});
  if (my === turn) await sleep(500);
  return my;
}
const activeCh = () => S.challenges.filter((c) => ['timed', 'open'].includes(taskPhase(c)));
const worth = (c) => (c.bonus ? T`${plural(c.points, T`Punkt`, T`Punkte`)} und ${c.bonus} extra` : plural(c.points, T`Punkt`, T`Punkte`));

const setOpt = (s) => { opt = inApp ? { ...s, qr: false, sound: soundOn } : s; };
let soundOn = false;
async function load() {
  S = await api('GET', `${root}/state`); setOpt(S.event.settings); serverClock.set(S.now);
  setLook(S.event); document.title = T`${S.event.name}: Slideshow`;
  overlay();
}
async function start() {
  for (;;) { try { await load(); break; } catch (e) { if (inApp && [401, 410].includes(e.status)) { location.replace(`/e/${token}`); return; } fill(stage, h('div', { class: 'scene card' }, h('h1', {}, e.status === 404 ? T`Verbindung beendet` : T`Keine Verbindung`), h('p', {}, e.message))); if (e.status === 404) { await sleep(4000); location.replace(inApp ? '/' : '/tv'); return; } await sleep(4000); } }
  live(`${root}/live`, {
    now: follow,
    media(m) {
      const i = S.media.findIndex((x) => x.id === m.id);
      if (i >= 0) { const was = S.media[i]; S.media[i] = m; if (arena && [m.ch, was.ch].includes(arena.c.id)) arenaNews(was.ch !== m.ch && m); if (same(was) !== same(m) && shown.has(same(was))) shown.set(same(m), Math.max(shown.get(same(m)) || 0, shown.get(same(was)))); return; }
      S.media.push(m); S.media.sort((a, b) => a.at - b.at);
      if (arena?.c.id === m.ch) arenaNews(m);
      if (Date.now() + serverClock.off - m.created < 6 * 3600e3 && !shown.has(same(m))) fresh.push(m.id);
      if (waiting) next();
    },
    gone({ id }) { S.media = S.media.filter((m) => m.id !== id); if (arena) arenaNews(); else if (current?.ids.includes(id)) next(); },
    event(ev) { const was = JSON.stringify(opt), held = S.event.paused; S.event = ev; setOpt(ev.settings); setLook(ev); overlay(); if (Boolean(held) !== Boolean(ev.paused)) { if (ev.paused) { arena = null; clearTimeout(timer); breakCard(); } else next(); return; } if (JSON.stringify(opt) !== was && !paused && !following()) next(); },
    challenges(c) { S.challenges = c; overlay(); }, ranking(r) { S.ranking = r; },
    blitz(c) { sinceCard = 0; const k = S.challenges.findIndex((x) => x.id === c.id); if (k >= 0) S.challenges[k] = c; else S.challenges.push(c); skipped = null; if (opt.takeover) return direct(); tell({ secs: 14 }); showCard(h('div', { class: 'scene card red' }, h('p', {}, T`Nur jetzt: ${worth(c)}`), h('h1', {}, c.title), c.info && h('p', {}, c.info), h('div', { class: 'big', 'data-ends': c.ends }, clock((c.ends - serverClock.now()) / 1e3))), 12); },
    reise(t) { S.trip = t; }, reset() { location.replace('/tv'); }, remote,
    // Die Hauptverwaltung trennt diesen Bildschirm oder gibt ihn einer anderen Veranstaltung
    trennen() { memory.set(''); location.replace('/tv?neu'); }, wechsel({ tv }) { memory.set(tv); location.replace(`/tv/${tv}`); },
    zeigen({ text }) { const el = h('div', { class: 'whoami' }, h('b', {}, text)); document.body.append(el); setTimeout(() => el.remove(), 9000); },
  }, () => load().then(() => { if (inApp && S.playing) follow(S.playing); }).catch(() => {}));
  if (inApp) controls();
  tip(); if (S.playing && inApp) follow(S.playing); else next();
}
/* ---------- Gleichlauf: Der Bildschirm meldet, was er zeigt, die Gäste-App zieht mit ---------- */
const me = Math.random().toString(36).slice(2);
let last = {}, lead = 0;
function tell(x) {
  if (inApp) return;
  last = { ids: [], card: null, ...x };
  api('POST', `${root}/now`, { by: me, ...last, paused }).catch(() => {});
}
const following = () => inApp && (lead > Date.now() || paused);
function follow(n) {
  if (!inApp || S.event.paused) return;
  // Der Gastgeber hat am Bildschirm zur Slideshow zurückgeschaltet
  if (arena && n && n.card !== 'arena' && Date.now() - arena.since > 5000) { skipped = arena.key; arena = null; overlay(); }
  if (arena) { if (n && n.paused !== paused) { paused = n.paused; overlay(); } return; }
  if (n?.card === 'arena') return;
  if (!n) { lead = 0; if (paused) { paused = false; overlay(); } clearTimeout(timer); timer = setTimeout(next, 1500); return; }
  const was = paused; paused = n.paused; lead = Date.now() + (n.secs + 6) * 1000;
  if (was !== paused) { overlay(); const v = stage.lastChild?.querySelector('video'); if (paused) v?.pause(); else v?.play().catch(() => {}); }
  const set = n.ids.map(find).filter(Boolean), same = current && set.length && n.ids.join() === current.ids.join();
  if (same) return plan(n.secs);
  if (set.length) show(set, ++turn);
  else if (n.card === 'ranking') rankingCard(); else if (n.card === 'fleiss') shotCard(); else if (n.card === 'tasks') taskCard(); else if (n.card === 'wait') waitCard();
  else if (!current) next();
}
function controls() {
  const snd = iconBtn('mute', T`Ton einschalten`, () => { soundOn = !soundOn; opt.sound = soundOn; const v = stage.lastChild?.querySelector('video'); if (v) v.muted = !soundOn; const n = iconBtn(soundOn ? 'sound' : 'mute', soundOn ? T`Ton ausschalten` : T`Ton einschalten`, () => {}); snd.replaceChildren(...n.childNodes); snd.title = n.title; snd.setAttribute('aria-label', n.title); });
  const full = document.documentElement.requestFullscreen && iconBtn('full', T`Vollbild`, () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}));
  const bar = h('div', { class: 'ctl' }, snd, full, iconBtn('close', T`Slideshow schließen`, () => { location.href = `/e/${token}`; }));
  bar.addEventListener('click', (e) => e.stopPropagation());
  document.body.classList.add('inapp'); document.body.append(bar);
}
function remote({ cmd, id }) {
  if (cmd === 'score') { const c = S.challenges.find((x) => x.id === id); if (c) { forced = { c, until: serverClock.now() + (opt.score || 60) * 1000 }; direct(); } return; }
  if (arena && !['pause', 'play'].includes(cmd)) { skipped = arena.key; forced = null; arena = null; overlay(); }
  if (cmd === 'pause') { paused = true; clearTimeout(timer); stage.lastChild?.querySelector('video')?.pause(); overlay(); tell(last); }
  else if (cmd === 'play') { paused = false; overlay(); next(); }
  else if (cmd === 'next') next();
  else if (cmd === 'prev') { if (back < history.length - 1) back++; const ids = history[history.length - 1 - back]?.filter(find); if (ids?.length) show(ids.map(find), ++turn, true); }
  else if (cmd === 'ranking') rankingCard(); else if (cmd === 'challenges') taskCard();
  else if (cmd === 'show' && find(id)) show([find(id)], ++turn);
}

let waiting = false, current = null;
/** Die Veranstaltung ist pausiert */
function breakCard() { ++turn; waiting = true; tell({ card: 'wait', secs: 60 }); put(h('div', { class: 'scene card' }, h('h1', {}, T`Kurze Pause`), h('p', {}, T`Gleich geht es weiter.`))); overlay(); }
async function next() {
  clearTimeout(timer);
  if (S.event.paused) { breakCard(); return; }
  if (arena) return;
  if (inApp && paused) return;
  const my = ++turn;
  if (back > 0) { back--; const ids = history[history.length - 1 - back]?.filter(find); if (back > 0 && ids?.length) return show(ids.map(find), my, true); }
  const list = pool();
  if (!list.length) return waitCard();
  if (!fresh.length && ++sinceCard > opt.every && !paused) {
    const kinds = [opt.challenges && activeCh().length && taskCard, opt.ranking && S.ranking.some((r) => r.points) && rankingCard, opt.ranking && byShots(S.ranking).length > 1 && shotCard].filter(Boolean);
    if (kinds.length) { sinceCard = 0; kinds[cardFlip++ % kinds.length](); return; }
  }
  const set = pick(list), then = await flightTo(set[0], my);
  if (then === turn) await show(set, then);
}
const seen = (m) => shown.get(same(m)) || 0;
function pick(list) {
  let first, isNew = false;
  while (fresh.length && !first) { first = list.find((m) => m.id === fresh[0]); isNew = Boolean(first); fresh.shift(); }
  const rest = () => list.filter((m) => m !== first);
  let row;
  if (opt.order === 'mix') {
    // Zufällig, aber jedes Bild kommt dran, bevor sich eines wiederholt
    row = rest().map((m) => [seen(m) + Math.random() * 0.9, m]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  } else {
    const seq = opt.order === 'new' ? [...list].reverse() : list;
    if (!first) pos = (pos + 1) % seq.length;
    row = [...seq.slice(pos), ...seq.slice(0, pos)].filter((m) => m !== first);
  }
  if (!first) first = row.shift();
  const set = [first], ar = (m) => m.w / m.h || 1;
  // Hochkantbilder nebeneinander stellen, damit der Bildschirm gefüllt ist
  if (opt.layout === 'auto' && first.type === 'photo' && ar(first) < 0.95) {
    let sum = ar(first);
    const more = opt.order === 'mix' ? row.filter((m) => seen(m) <= Math.min(...list.map(seen)) + 1) : row.slice(0, 2);
    for (const m of more) {
      if (set.length >= 3 || sum >= 1.25) break;
      if (m.type !== 'photo' || ar(m) >= 0.95) { if (opt.order === 'mix') continue; break; }
      set.push(m); sum += ar(m); if (opt.order !== 'mix' && !isNew) pos++;
    }
  }
  if (isNew) set.isNew = first.id;
  return set;
}
const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}).then(() => ok(i)) : ok(i)); i.onerror = () => ok(null); i.src = src; i.alt = ''; });
function label(m, isNew) {
  const c = S.challenges.find((x) => x.id === m.ch);
  const line = opt.captions ? [m.cap, c && c.title].filter(Boolean).join(', ') : '';
  if (!opt.names && !line && !isNew) return null;
  return h('figcaption', { class: 'cap' }, (opt.names || isNew) && h('b', {}, isNew && h('span', { class: 'new' }, T`Neu`), opt.names && m.name), line);
}
async function show(set, my, replay) {
  if (S.event.paused) return;
  clearTimeout(timer); waiting = false;
  if (opt.layout === 'wall' && set[0].type === 'photo') return wall(set[0], my, set.isNew);
  const one = set.length === 1, m0 = set[0];
  let scene, secs = opt.duration;
  if (m0.type === 'video') {
    const v = h('video', { src: `/m/${m0.id}/web`, poster: `/m/${m0.id}/poster`, playsinline: true, muted: !opt.sound, preload: 'auto' });
    v.muted = !opt.sound; secs = Math.min(m0.dur || opt.videoMax, opt.videoMax) + 1;
    scene = h('div', { class: 'scene' }, h('div', { class: 'bg', style: `background-image:url(/m/${m0.id}/thumb)` }), h('div', { class: 'pics' }, h('figure', {}, v, label(m0, set.isNew))));
    v.onended = () => { if (my === turn && !paused) next(); };
    v.onerror = () => { if (my === turn) { clearTimeout(timer); timer = setTimeout(next, 1000); } };
    await new Promise((ok) => { v.oncanplay = ok; v.load(); setTimeout(ok, 6000); });
    if (my !== turn) { v.removeAttribute('src'); v.load(); return; }
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
  } else {
    const imgs = await Promise.all(set.map((m) => loadImg(`/m/${m.id}/web`)));
    if (my !== turn) return;
    if (!imgs[0]) { shown.set(same(m0), seen(m0) + 1); timer = setTimeout(next, 1500); return; }
    const parts = set.map((m, i) => [m, imgs[i]]).filter((x) => x[1]);
    const total = parts.reduce((s, [m]) => s + m.w / m.h, 0), tall = innerHeight > innerWidth && parts.length > 1;
    const u = Math.min(innerWidth / 100, innerHeight / 56.25), pad = 3.2 * u, gap = 0.8 * u * (parts.length - 1);
    const hgt = Math.min(innerHeight - pad, (innerWidth - pad - gap) / total);
    // Hochkant gehaltenes Handy: Bilder untereinander statt nebeneinander
    const wid = Math.min(innerWidth - pad, (innerHeight - pad - gap) / parts.reduce((s, [m]) => s + m.h / m.w, 0));
    scene = h('div', { class: 'scene' }, h('div', { class: 'bg', style: `background-image:url(/m/${m0.id}/thumb)` }),
      h('div', { class: `pics ${one ? '' : 'multi'} ${tall ? 'tall' : ''}` }, parts.map(([m, img]) => h('figure', { style: one ? '' : tall ? `width:${wid}px;height:${wid * m.h / m.w}px` : `height:${hgt}px;width:${hgt * m.w / m.h}px` }, img, label(m, m.id === set.isNew)))));
  }
  put(scene, set.map((m) => m.id)); tell({ ids: current.ids, secs });
  if (!replay) { set.forEach((m) => shown.set(same(m), seen(m) + 1)); history.push(set.map((m) => m.id)); if (history.length > 50) history.shift(); }
  plan(secs);
}
function plan(secs) { clearTimeout(timer); if (following()) secs = Math.max(secs, (lead - Date.now()) / 1000); if (!paused) timer = setTimeout(next, secs * 1000); }
const MIX = ['fade', 'zoom', 'blur', 'near', 'slide', 'up', 'wipe', 'diagonal', 'circle', 'blinds', 'flip']; let was;
function put(scene, ids = []) {
  current = { ids };
  // Zufällig heißt: nie zweimal derselbe Übergang hintereinander
  const t = opt.transition === 'zufall' ? (was = MIX.filter((k) => k !== was)[Math.floor(Math.random() * (MIX.length - 1))]) : opt.transition;
  scene.classList.add(`t-${t}`); if (turn % 2) scene.classList.add('alt');
  scene.style.setProperty('--d', `${opt.duration + 1.5}s`);
  const old = [...stage.children];
  stage.append(scene);
  setTimeout(() => old.forEach((o) => { o.querySelectorAll('video').forEach((v) => { v.onerror = v.onended = null; v.pause(); v.removeAttribute('src'); v.load(); }); o.remove(); }), t === 'none' ? 0 : 1300);
}
/* Fotowand: Sofortbilder sammeln sich an, die ältesten verschwinden */
let slot = 0;
async function wall(m, my, isNew) {
  const img = await loadImg(`/m/${m.id}/web`);
  if (my !== turn) return;
  shown.set(same(m), seen(m) + 1);
  if (!img) { timer = setTimeout(next, 1500); return; }
  let w = stage.lastChild;
  if (!w?.classList.contains('wall')) { w = h('div', { class: 'scene wall' }); put(w); slot = 0; }
  const cols = 4, i = [0, 5, 2, 7, 4, 1, 6, 3][slot++ % 8], rnd = (n) => (Math.random() - 0.5) * n;
  const ar = Math.min(1.35, Math.max(0.8, m.w / m.h)), wide = ar >= 1 ? 25 : 20;
  const x = 14 + (i % cols) * 23.5 + rnd(5), y = (i < cols ? 27 : 72) + rnd(8);
  w.append(h('figure', { class: 'pola', style: `left:${x}%;top:${y}%;width:calc(${wide} * var(--u));--h:calc(${(wide - 1.8) / ar} * var(--u));--r:${rnd(14).toFixed(1)}deg` }, h('div', { class: 'ph' }, img), h('span', {}, [isNew && T`Neu`, opt.names && m.name, opt.captions && m.cap].filter(Boolean).join(': '))));
  const polas = w.querySelectorAll('.pola'); if (polas.length > 14) polas[0].remove();
  current = { ids: [m.id] }; tell({ ids: [m.id], secs: Math.max(2, opt.duration * 0.7) });
  plan(Math.max(2, opt.duration * 0.7));
}
/* ---------- Zwischenkarten ---------- */
function showCard(scene, secs) { if (arena || S.event.paused) return; ++turn; waiting = false; put(scene); plan(secs); }
function rankingCard() {
  tell({ card: 'ranking', secs: 10 });
  const top = S.ranking.filter((r) => r.points > 0).slice(0, 6);
  showCard(h('div', { class: 'scene card' }, h('h1', {}, T`Rangliste`), top.length ? h('div', { class: 'list' }, top.map((r, i) => h('div', {}, h('span', {}, i + 1), h('span', {}, r.name), h('span', {}, r.points)))) : h('p', {}, T`Noch hat niemand Punkte. Schnapp dir die ersten.`)), 10);
}
function shotCard() {
  tell({ card: 'fleiss', secs: 10 });
  const top = byShots(S.ranking).slice(0, 6), first = topShots(S.ranking);
  showCard(h('div', { class: 'scene card' }, h('h1', {}, T`Wer knipst am meisten?`), h('div', { class: 'list' }, top.map((r) => h('div', {}, h('span', {}, first.has(r.id) ? crown() : top.filter((x) => x.media > r.media).length + 1), h('span', {}, r.name), h('span', {}, r.media))))), 10);
}
function taskCard() {
  tell({ card: 'tasks', secs: 10 });
  const c = activeCh().sort(() => Math.random() - 0.5).slice(0, 5);
  showCard(h('div', { class: 'scene card' }, h('h1', {}, T`Wer macht mit?`), c.length ? h('div', { class: 'list tasks' }, c.map((x) => h('div', {}, h('span', {}, x.title), h('span', {}, `${x.points + (taskPhase(x) === 'timed' ? x.bonus : 0)} P.`)))) : h('p', {}, T`Gerade gibt es keine Aufgabe.`)), 10);
}
function waitCard() {
  if (arena) return;
  waiting = true; tell({ card: 'wait', secs: 30 });
  const w = h('div', { class: 'scene card' }, h('div', { class: 'wait' }, h('div', { style: 'display:grid;gap:calc(2.4*var(--u))' }, h('h1', {}, S.event.name), h('p', {}, opt.onlyFav && S.media.length ? T`Noch keine Favoriten markiert.` : inApp ? T`Noch keine Bilder. Knips das erste, dann geht es los.` : T`Scannt den Code und schickt das erste Bild auf den Bildschirm.`)), !inApp && h('img', { class: 'qrbig', src: S.qr, alt: T`QR-Code zum Mitmachen` })));
  put(w); overlay();
  timer = setTimeout(next, 30000);
}
/* ---------- Challenge auf dem ganzen Bildschirm ---------- */
// Ankündigung, Countdown mit den Bildern der Aufgabe, Ergebnis. Erst danach läuft die Slideshow weiter.
let arena = null, skipped = null, forced = null;
function arenaNow() {
  const now = serverClock.now();
  if (forced && forced.until > now && S.challenges.some((c) => c.id === forced.c.id)) return { mode: 'score', c: S.challenges.find((c) => c.id === forced.c.id), until: forced.until };
  forced = null; if (!opt.takeover) return null;
  const run = S.challenges.filter((c) => taskPhase(c) === 'timed').sort((a, b) => a.ends - b.ends)[0]; if (run) return { mode: 'run', c: run, until: run.ends };
  const soon = opt.lead && S.challenges.filter((c) => taskPhase(c) === 'planned' && c.starts - now < opt.lead * 1000).sort((a, b) => a.starts - b.starts)[0];
  const over = opt.score && S.challenges.filter((c) => c.ends && c.state !== 'draft' && c.ends <= now && now - c.ends < opt.score * 1000).sort((a, b) => b.ends - a.ends)[0];
  return soon ? { mode: 'soon', c: soon, until: soon.starts } : over ? { mode: 'score', c: over, until: over.ends + opt.score * 1000 } : null;
}
/** Prüft zweimal je Sekunde, was dran ist, und blendet nur bei einem Wechsel über */
function direct() {
  if (S.event.paused) return;
  let a = arenaNow(); const key = a && `${a.mode}${a.c.id}/${a.until}`; if (key && key === skipped) a = null;
  if (!a) { if (arena) { arena = null; overlay(); if (paused) { paused = false; overlay(); } next(); } return; }
  if (arena?.key === key) { if (arena.title !== a.c.title) { arena = { ...arena, c: a.c, title: a.c.title }; drawArena(); } return; }
  clearTimeout(timer); ++turn; waiting = false; stage.lastChild?.querySelector?.('video')?.pause();
  arena = { ...a, key, title: a.c.title, since: Date.now(), at: 0 }; drawArena(); overlay();
}
const arenaPics = () => S.media.filter((m) => m.ch === arena.c.id && (!arena.c.starts || m.created >= arena.c.starts - 1000)).sort((a, b) => b.created - a.created);
/** Wer war dabei? Zuerst nach Punkten, bei Gleichstand gewinnt, wer schneller war */
function arenaScore() {
  const by = new Map(), c = arena.c;
  for (const m of arenaPics()) { const r = by.get(m.g) || { name: m.name, bonus: 0, first: Infinity }; r.bonus = Math.max(r.bonus, m.bo || 0); r.first = Math.min(r.first, m.created); by.set(m.g, r); }
  return [...by.values()].map((r) => ({ ...r, points: c.points + r.bonus })).sort((a, b) => b.points - a.points || a.first - b.first);
}
function drawArena() {
  const { mode, c, until } = arena, name = c.title || T`Überraschung`, left = () => clock((until - serverClock.now()) / 1e3), side = h('div', { class: 'aside' }), people = h('p', { class: 'acount' });
  arena.side = side; arena.people = people;
  if (mode === 'score') {
    const l = arenaScore(), top = l.slice(0, 6), pics = arenaPics().slice(0, 4);
    fill(side, pics.length > 0 && h('div', { class: `mosaic n${pics.length}` }, pics.map((m) => h('img', { src: `/m/${m.id}/${m.type === 'video' ? 'poster' : 'web'}`, alt: '' }))));
    put(h('div', { class: `scene card arena ${pics.length ? '' : 'solo'}` }, h('div', { class: 'amain' }, h('p', {}, T`Ergebnis`), h('h1', {}, name), top.length ? h('div', { class: 'list' }, top.map((r, i) => h('div', {}, h('span', {}, i + 1), h('span', {}, r.name, c.starts && r.first > c.starts && h('small', {}, T`nach ${clock((r.first - c.starts) / 1e3)}`)), h('span', {}, T`${r.points} P.`)))) : h('p', {}, T`Diesmal hat niemand mitgemacht.`), l.length > 6 && h('p', { class: 'acount' }, T`und ${l.length - 6} weitere`)), pics.length > 0 && side));
  } else {
    put(h('div', { class: `scene card arena ${mode}` }, h('div', { class: 'amain' }, h('p', {}, mode === 'soon' ? T`Gleich geht es los: ${worth(c)}` : T`Nur jetzt: ${worth(c)}`), h('h1', {}, name), c.info && h('p', { class: 'ainfo' }, c.info), h('div', { class: 'big', 'data-ends': until }, left()), people), side));
    turnPic();
  }
  tell({ card: 'arena', secs: Math.min(700, Math.max(1, (until - serverClock.now()) / 1e3)) });
}
/** Rechts laufen die Bilder der Aufgabe durch. Solange es keine gibt, steht dort der QR-Code. */
async function turnPic(now) {
  const a = arena; if (!a || a.mode === 'score') return; clearTimeout(a.timer);
  const l = arenaPics(), n = new Set(l.map((m) => m.g)).size; fill(a.people, n > 0 && T`${plural(n, T`Gast`, T`Gäste`)} dabei`);
  const m = now || l[a.at++ % (l.length || 1)];
  if (!m) { if (!a.side.querySelector('.qrbig')) fill(a.side, !inApp && h('div', { class: 'join' }, h('img', { class: 'qrbig', src: S.qr, alt: T`QR-Code zum Mitmachen` }), h('p', {}, T`Scannen und mitknipsen`))); return; }
  const img = await loadImg(`/m/${m.id}/${m.type === 'video' ? 'poster' : 'web'}`); if (arena !== a) return;
  if (img) { const old = [...a.side.children], f = h('figure', { class: 'apic' }, img, opt.names && h('figcaption', {}, m.name)); if (old[0]?.dataset.id !== m.id) { f.dataset.id = m.id; a.side.prepend(f); a.side.append(f); setTimeout(() => old.forEach((o) => o.remove()), 1000); } }
  a.timer = setTimeout(turnPic, Math.max(4, opt.duration) * 1000); if (l.length < 2) return;
  tell({ card: 'arena', secs: Math.min(700, Math.max(1, (a.until - serverClock.now()) / 1e3)) });
}
/** Neues oder entferntes Bild während der Challenge */
function arenaNews(m) { if (arena.mode === 'score') { clearTimeout(arena.redo); arena.redo = setTimeout(() => arena?.mode === 'score' && drawArena(), 800); } else { if (!arenaPics().length) fill(arena.side); arena.at = m ? 1 : 0; turnPic(m || undefined); } }
let blitzOn, nextOn;
const comingUp = () => opt?.challenges && S.challenges.filter((c) => taskPhase(c) === 'planned' && c.starts - serverClock.now() < 5 * 60e3).sort((a, b) => a.starts - b.starts)[0];
function overlay() {
  if (S.event.paused) { nextOn = undefined; blitzOn = null; fill(over); return; }
  if (arena) { nextOn = undefined; blitzOn = null; fill(over, paused && h('div', { class: 'paused' }, T`Pause`)); return; }
  const b = S.challenges.filter((c) => taskPhase(c) === 'timed').sort((x, y) => x.ends - y.ends)[0], n = !b && comingUp();
  blitzOn = b; nextOn = n?.id;
  fill(over, b && h('div', { class: 'blitz' }, h('span', {}, b.title), h('span', { class: 'big', 'data-ends': b.ends }, clock((b.ends - serverClock.now()) / 1e3))),
    n && h('div', { class: 'blitz soon' }, h('span', {}, T`Gleich: ${n.title || T`Überraschung`}`), h('span', { class: 'big', 'data-ends': n.starts }, clock((n.starts - serverClock.now()) / 1e3))),
    opt.qr && !waiting && h('div', { class: 'qr' }, h('img', { src: S.qr, alt: T`QR-Code zum Mitmachen` }), T`Mitknipsen`), paused && h('div', { class: 'paused' }, T`Pause`));
}
setInterval(() => {
  if (S && opt) direct();
  document.querySelectorAll('[data-ends]').forEach((el) => { el.textContent = clock((el.dataset.ends - serverClock.now()) / 1e3); });
  if (S && opt && !arena && ((blitzOn && blitzOn.ends < serverClock.now()) || (!blitzOn && (comingUp() || undefined)?.id !== nextOn))) overlay();
}, 500);
setInterval(() => { if (opt && $('.qr', over) ? waiting : opt?.qr && !waiting) overlay(); }, 1000);

/* Bilder je Sekunde: Bleibt die Zahl klein, ist das Gerät mit der Slideshow überfordert */
setInterval(() => { if (document.hidden) { delete vitals.fps; return; } let n = 0; const t0 = performance.now(), step = (t) => { n++; if (t - t0 < 2000) requestAnimationFrame(step); else vitals.fps = n / ((t - t0) / 1000); }; requestAnimationFrame(step); }, 15e3);

/* ---------- Vollbild, Ton, Bildschirm wach halten ---------- */
const wake = () => navigator.wakeLock?.request('screen').catch(() => {});
function tip() {
  wake();
  hint.textContent = inApp ? T`Dreh dein Handy quer, dann werden die Bilder größer.` : T`Tippen oder klicken für Vollbild.${navigator.wakeLock ? '' : T` Schalte an diesem Gerät die automatische Bildschirmsperre aus.`}`;
  hint.hidden = false; setTimeout(() => { hint.hidden = true; }, inApp ? 5000 : 12000);
  if (inApp && innerWidth > innerHeight) hint.hidden = true;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
document.addEventListener('click', () => {
  if (!token) return;
  hint.hidden = true; wake();
  if (inApp) { document.body.classList.toggle('bare'); return; }
  const v = stage.lastChild?.querySelector('video'); if (v && opt?.sound) v.muted = false;
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
});
document.addEventListener('keydown', (e) => { if (!S || following()) return; if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') remote({ cmd: 'prev' }); if (e.key === ' ') { e.preventDefault(); remote({ cmd: paused ? 'play' : 'pause' }); } });
let idle; document.addEventListener('mousemove', () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 2500); });

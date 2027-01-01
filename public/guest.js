import { locale, T } from './i18n.js';
import { $, alike, langPick, api, ApiError, ask, attempt, avatar, btn, byShots, castButton, crown, topShots, clock, copy, day, dayTime, fill, h, role, icon, iconBtn, live, plural, serverClock, sheet, stack, taskPhase, time, toast, viewer, legal } from './common.js';
import { downloads } from './download.js';
import { setLook } from './looks.js';
import { pushFor } from './push.js';
import { roaming, ways } from './weg.js';
import { canInstall, dismiss, dismissed, install, installed, onInstallChange } from './install.js';

const code = location.pathname.split('/')[2].toUpperCase().replace(/[^A-Z0-9]/g, '');
const root = `/api/e/${code}`;
const app = $('#app');
let bell, S, hearts, tab = 'bilder', filter = 'alle', open = null, limitShown = 90;

const setColor = (ev) => { setLook(ev); $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue(S ? '--paper' : '--wall').trim(); document.title = ev.name; };
const when = (ev) => (new Date(ev.starts).toDateString() === new Date(ev.ends).toDateString() || ev.ends - ev.starts < 864e5 ? T`${day(ev.starts)}, ${time(ev.starts)} Uhr` : T`${day(ev.starts)} bis ${day(ev.ends)}`);

/* ---------- Eintritt ---------- */
async function boot() {
  let r;
  // Ist das Gerät schon bekannt, kommen Begrüßung und Bilder gleichzeitig
  const early = !boot.done && $('meta[name=dabei]') ? api('GET', `${root}/state`).catch(() => null) : null; boot.done = true;
  try { r = await api('GET', root); } catch (e) {
    fill(app, h('div', { class: 'welcome' }, h('h1', {}, e.status === 404 ? T`Nicht gefunden` : T`Keine Verbindung`), h('div', { class: 'stack' }, h('p', {}, e.message), btn(T`Noch einmal versuchen`, () => location.reload(), { cls: 'main wide' }))));
    return;
  }
  setColor(r.event);
  appLinks(r.event);
  if (r.expired) { fill(app, h('div', { class: 'welcome' }, h('h1', {}, r.event.name), h('p', {}, T`Die Galerie ist geschlossen. Frag den Gastgeber, wenn du noch Bilder brauchst.`))); return; }
  // Der Browser wurde geleert, während die App noch offen war: Der persönliche Link steckt noch im Speicher der Seite
  if (!r.joined && S?.link && !r.name && !boot.tried) { boot.tried = true; location.replace(`/e/${code}?g=${encodeURIComponent(S.link.split('/').pop())}`); return; }
  if (!r.joined) return join(r.event, r.word, r.name, r.self);
  await load(early); bell = pushFor({ code, root, key: S.pushKey }); bell.renew(); bell.ask(); ways(code, () => ({ weg: S.weg, key: S.link.split('/').pop() }), () => busy > 0 || jobs.length > 0);
  live(`${root}/live`, {
    media(m) { const i = S.media.findIndex((x) => x.id === m.id); if (i < 0) { S.media.push(m); S.media.sort((a, b) => b.at - a.at); } else S.media[i] = m; open?.refresh?.(m); later(); },
    gone({ id }) { S.media = S.media.filter((m) => m.id !== id); later(); },
    hearts({ id, hearts: n }) { const m = S.media.find((x) => x.id === id); if (m) { m.hearts = n; open?.refresh?.(m); later(); } },
    ranking(x) { const was = topShots(S.ranking).has(S.me.id); S.ranking = x; if (!was && topShots(x).has(S.me.id)) { toast(T`Du hast die Krone! Keiner hat mehr Bilder gemacht.`); navigator.vibrate?.([60, 40, 60]); } later(); }, challenges(x) { S.challenges = x; later(); },
    async event(x) { if (x.trip) await travel(); S.event = x; setColor(x); if (x.age > S.me.age) return location.reload(); later(); }, punkte({ n, why }) { toast(n > 0 ? why ? T`+${n} Punkte vom Gastgeber: ${why}` : T`+${n} Punkte vom Gastgeber` : why ? T`${n} Punkte vom Gastgeber: ${why}` : T`${n} Punkte vom Gastgeber`); if (n > 0) navigator.vibrate?.([60, 40, 60]); }, doppelt() { toast(T`Dieses Bild war schon da und erscheint nur einmal.`); },
    blitz(c) { toast(T`Jetzt knipsen: ${c.title}`); navigator.vibrate?.([80, 60, 80]); },
    reise(t) { S.trip = t; later(); }, rolle({ on }) { load().then(() => toast(on ? T`Du bist jetzt Admin dieser Veranstaltung. Oben steht „Verwalten“.` : T`Du bist kein Admin mehr.`)).catch(lost); },
  }, () => load().catch(lost));
}
/** Wer über die Gästeliste Admin wurde, braucht kein Passwort: Sein Handy ist schon bekannt */
const manage = attempt(async (e) => { e.preventDefault(); const to = `/admin#/e/${S.me.manage}/start`; try { await api('POST', `${root}/verwalten`); } catch (x) { if (x.status !== 403) throw x; } location.href = to; });
const lost = (e) => { if (e.status === 401) return boot(); };
function join(ev, needsWord, known, self) {
  const word = needsWord && h('input', { required: true, maxlength: 40, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', name: 'codewort' });
  const name = h('input', { required: true, maxlength: 30, autocomplete: 'given-name', name: 'name', value: known || '' });
  const old = ev.age > 0 && h('input', { type: 'checkbox', required: true, name: 'alter' });
  const err = h('p', { role: 'alert', hidden: true }), back = h('div', { class: 'stack', hidden: true, style: 'gap:8px' }, h('p', {}, h('b', {}, T`Bist du das?`), T` Dann melde dich wieder an und behalte deine Bilder.`), btn(T`Ja, das bin ich`, () => claim(name.value, word?.value), { cls: 'wide' }));
  const b = btn(T`Mitmachen`, null, { cls: 'main wide', type: 'submit' });
  fill(app, h('form', { class: 'welcome', onsubmit: async (e) => {
    e.preventDefault(); b.disabled = true;
    try { await api('POST', `${root}/join`, { name: name.value, word: word?.value, age: old ? old.checked : undefined }); await boot(); } catch (x) { err.textContent = x.message; err.hidden = false; b.disabled = false; (x.data?.word ? word : name).focus(); back.hidden = !x.data?.taken; }
  } }, h('div', { class: 'stack' }, h('h1', { lang: 'de' }, ev.name), h('p', {}, when(ev), ev.place && h('br'), ev.place), ev.welcome && h('p', { style: 'white-space:pre-line' }, ev.welcome)),
  h('div', { class: 'stack glass' }, (self?.in || self?.free) && [btn(T`Weiter als ${self.name}`, attempt(async () => { await api('POST', `${root}/selbst`, self.in ? {} : { name: self.name }); await boot(); }), { cls: 'main wide' }), h('p', { class: 'small soft', style: 'text-align:center' }, T`oder mit anderem Namen`)], word && h('label', { class: 'f' }, T`Codewort von der Einladung`, word), h('label', { class: 'f' }, T`Dein Name`, name), old && h('label', { class: 'agree' }, old, h('span', { class: 'agebadge' }, ev.age), h('span', {}, T`Ich bin mindestens ${ev.age} Jahre alt.`)), err, back, b,
    h('p', { class: 'small' }, T`Bitte fotografiere nur, wer einverstanden ist.`), h('p', { class: 'small soft' }, T`Deine Bilder und dein Name sind für alle Gäste zu sehen und können auf dem Bildschirm laufen. Du kannst deine Bilder jederzeit löschen.`), langPick('langpick'), legal())));
}
/** Der Gastgeber bestätigt, dass es wirklich diese Person ist */
async function claim(name, word) {
  let key; try { key = (await api('POST', `${root}/claim`, { name, word })).key; } catch (e) { toast(e.message, true); return; }
  let on = true;
  const d = sheet(T`Der Gastgeber wird gefragt`, h('div', { class: 'spin', role: 'progressbar', 'aria-label': T`Bitte warten` }), h('p', {}, T`Sag kurz Bescheid: In der Verwaltung erscheint deine Anfrage. Sobald sie bestätigt ist, bist du wieder als ${name} dabei.`), h('p', { class: 'small soft' }, T`Lass die Seite bitte offen.`));
  d.addEventListener('close', () => { on = false; });
  while (on) {
    await sleep(2500); if (!on) return;
    try {
      const { state } = await api('GET', `${root}/claim/${key}`);
      if (state === 'ja') { d.close(); await boot(); if (installed()) sheet(T`Willkommen zurück, ${name}`, h('p', {}, T`Damit du künftig ohne Nachfrage erkannt wirst: Lösche das alte Symbol vom Home-Bildschirm, öffne den Link im Browser und lege es neu an. Das neue Symbol merkt sich, wer du bist.`), btn(T`Persönlichen Link kopieren`, () => copy(S.link), { ic: 'copy', cls: 'main wide' })); else toast(T`Willkommen zurück, ${name}`); return; }
      if (state === 'nein') { d.close(); toast(T`Der Gastgeber hat abgelehnt. Nimm einen anderen Namen.`, true); return; }
    } catch (e) { if (e.status === 404) { d.close(); toast(e.message, true); return; } }
  }
}
/** Name, Symbol und Startadresse für den Home-Bildschirm */
function appLinks(ev, token) {
  const put = (sel, tag, attrs) => { const el = $(sel) || document.head.appendChild(h(tag)); for (const [k, v] of Object.entries(attrs)) if (el.getAttribute(k) !== v) el.setAttribute(k, v); };
  put('link[rel=manifest]', 'link', { rel: 'manifest', href: `/e/${code}/app.webmanifest${token ? `?t=${token}` : ''}` });
  put('link[rel=apple-touch-icon]', 'link', { rel: 'apple-touch-icon', href: `/icons/${ev.icon}-180.png` });
  put('meta[name=apple-mobile-web-app-title]', 'meta', { name: 'apple-mobile-web-app-title', content: ev.name });
}
onInstallChange(() => S && draw());
// Kommt die App wieder nach vorn, wird kurz geprüft, ob das Gerät noch bekannt ist
document.addEventListener('visibilitychange', async () => { if (document.hidden || !S || boot.busy) return; boot.busy = true; try { const r = await api('GET', root); if (!r.joined && !r.expired) await boot(); } catch { /* kein Netz */ } boot.busy = false; });
/** Tagebuch und Landkarte braucht nur, wer verreist */
let journal = null;
async function load(early) { const first = !S?.event, now = await early || await api('GET', `${root}/state`); if (now.event.trip) await travel(); S = now; if (first && S.event.trip) tab = 'reise'; appLinks(S.event, S.link.split('/').pop()); serverClock.set(S.now); hearts = new Set(S.hearts); draw(); }

async function travel() {
  if (journal) return;
  if (!$('link[href*="leaflet.css"]')) document.head.prepend(h('link', { rel: 'stylesheet', href: '/karte/leaflet.css' }));
  ({ journal } = await import('./tagebuch.js'));
}

/* ---------- Zeichnen ---------- */
let pending;
const later = () => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; draw(); }); };
const mine = () => S.media.filter((m) => m.g === S.me.id);
const running = (c) => ['timed', 'open'].includes(taskPhase(c));
const SOON = 10 * 60e3, soon = () => S.challenges.filter((c) => taskPhase(c) === 'planned' && c.starts - serverClock.now() < SOON).sort((a, b) => a.starts - b.starts)[0];
const worth = (c, bonus = c.bonus) => (bonus ? T`${plural(c.points, T`Punkt`, T`Punkte`)} und ${bonus} extra` : plural(c.points, T`Punkt`, T`Punkte`));
const earned = (c) => c.points + Math.max(0, ...S.media.filter((m) => m.ch === c.id && m.g === S.me.id && !m.hid).map((m) => m.bo || 0));
const doneBy = (c) => S.media.some((m) => m.ch === c.id && m.g === S.me.id && !m.hid && m.st !== 'failed');
const badge = (n) => n > 0 && h('span', { class: 'dot' }, n);
const openTasks = () => S.challenges.filter((c) => running(c) && !doneBy(c));

function draw() {
  const ev = S.event, blitz = S.challenges.filter((c) => taskPhase(c) === 'timed').sort((a, b) => doneBy(a) - doneBy(b) || a.ends - b.ends)[0], next = !blitz && soon();
  if (!$('.dock')) {
    fill(app, h('div', { class: 'guest' }, h('div', { class: 'top' }), h('div', { id: 'blitz' }), h('div', { id: 'queue' }), h('main', { class: 'wrap' })),
      h('nav', { class: 'dock' }), h('div', { id: 'inputs', hidden: true }, input('foto', 'image/*', true), input('video', 'video/*', true), input('mediathek', 'image/*,video/*', false)));
  }
  fill($('.top'), h('div', {}, h('div', { class: 'grow' }, h('h1', {}, ev.name), h('p', { class: 'small soft', style: 'margin-top:5px' }, ev.phase === 'geplant' ? T`Beginnt ${when(ev)}` : when(ev))),
    h('button', { type: 'button', class: 'count', 'aria-label': `${T`So viele Bilder hast du geknipst`}: ${mine().length}`, onclick: menu }, topShots(S.ranking).has(S.me.id) && crown(), h('b', {}, mine().length), T`von dir`), S.me.manage && h('a', { class: 'btn small manage', href: `/admin#/e/${S.me.manage}/start`, onclick: manage, title: T`Veranstaltung verwalten` }, icon('gear'), h('span', {}, T`Verwalten`)), iconBtn('more', T`Menü`, menu, { style: 'margin:0 -8px 0 -6px' })));
  fill($('#blitz'), blitz && h('div', { class: 'blitz' }, h('div', { class: 'wrap' }, h('div', { class: 'grow' }, h('b', {}, blitz.title), h('p', { class: 'small' }, T`Nur jetzt: ${worth(blitz)}`)), h('span', { class: 'big', 'data-ends': blitz.ends }, clock((blitz.ends - serverClock.now()) / 1e3)),
    doneBy(blitz) ? icon('check') : btn(T`Los`, () => shoot(blitz.id), { cls: 'small' }))),
    next && h('div', { class: 'blitz soon' }, h('div', { class: 'wrap' }, h('div', { class: 'grow' }, h('b', {}, next.title || T`Überraschung`), h('p', { class: 'small' }, T`Um ${time(next.starts)} Uhr geht es los: ${worth(next)}`)), h('span', { class: 'big', 'data-ends': next.starts }, clock((next.starts - serverClock.now()) / 1e3)))));
  drawQueue();
  const t = (id, ic, label, n) => h('button', { type: 'button', 'aria-current': tab === id ? 'page' : null, onclick: () => { tab = id; scrollTo(0, 0); draw(); } }, icon(ic), label, badge(n));
  $('.dock').classList.toggle('three', Boolean(ev.trip));
  const l = [ev.trip && t('reise', 'globe', T`Reise`), t('bilder', 'images', T`Bilder`), t('challenges', 'flag', T`Challenges`, openTasks().length)].filter(Boolean), mid = side === 'mitte', tabs = (x) => h('div', { class: 'tabs glass' }, x);
  fill($('.dock'), tabs(mid ? l.slice(0, -1) : l), h('button', { type: 'button', class: 'shutter', 'aria-label': T`Foto oder Video aufnehmen`, disabled: !ev.uploads, onclick: () => shoot() }, icon('camera'), h('span', {}, T`Knipsen`)), mid && tabs(l.slice(-1)));
  fill($('main'), tab === 'bilder' ? pictures() : tab === 'reise' && ev.trip ? journal(S, { root, code, show, add: (day) => { task = null; wishDay = day; chosen = []; pickFrom('mediathek'); }, redraw: later }) : tasks());
}
function pictures() {
  const all = S.media;
  const list = filter === 'mir' ? mine() : filter === 'beliebt' ? all.filter((m) => m.hearts).sort((a, b) => b.hearts - a.hearts) : filter === 'videos' ? all.filter((m) => m.type === 'video') : all;
  const piles = S.event.stack && ['alle', 'mir'].includes(filter) ? stack(list) : list.map((m) => [m]);
  const chip = (id, label) => h('button', { type: 'button', 'aria-pressed': String(filter === id), onclick: () => { filter = id; limitShown = 90; draw(); } }, label);
  return [
    all.some((m) => m.st === 'ready') && h('div', { class: 'pad row', style: 'flex-wrap:nowrap;padding-bottom:0' }, h('a', { class: 'btn grow', href: `/e/${code}/live` }, icon('play'), T`Slideshow`), (S.event.download || mine().length > 0) && btn(T`Herunterladen`, download, { ic: 'download', cls: 'grow' })),
    S.event.film && h('div', { class: 'pad' }, btn(T`Erinnerungsfilm ansehen`, film, { ic: 'film', cls: 'box wide' })),
    canInstall() && !dismissed() && mine().length > 0 && h('div', { class: 'appcard' }, h('img', { src: `/icons/${S.event.icon}-192.png`, alt: '' }), h('div', { class: 'grow' }, h('b', {}, T`Als App behalten`), h('p', { class: 'small soft' }, T`Mit einem Tipp wieder hier.`)), btn(T`So geht’s`, attempt(install), { cls: 'small' }), iconBtn('close', T`Ausblenden`, () => { dismiss(); draw(); })),
    S.event.paused ? h('div', { class: 'pad' }, h('div', { class: 'note' }, h('b', {}, T`Kurze Pause`), h('p', { class: 'small' }, T`Knipsen geht gleich weiter. Was du schon ausgewählt hast, wird dann hochgeladen.`))) : !S.event.uploads && h('p', { class: 'pad soft' }, S.event.phase === 'geplant' ? T`Knipsen geht los, sobald die Veranstaltung beginnt.` : T`Hochladen ist geschlossen. Anschauen und Herunterladen geht weiter.`),
    all.length > 0 && h('div', { class: 'seg glass chips' }, chip('alle', T`Alle ${all.length.toLocaleString(locale)}`), chip('beliebt', T`Beliebt`), chip('mir', T`Von mir`), all.some((m) => m.type === 'video') && chip('videos', T`Videos`)),
    list.length ? h('div', { class: 'grid' }, (current = piles.flat(), piles).slice(0, limitShown).map((p) => cell(p[0], p.length)))
      : h('div', { class: 'empty' }, h('h2', {}, all.length ? T`Hier ist noch nichts` : T`Noch kein einziges Bild`), h('p', { class: 'soft' }, all.length ? T`Tippe auf ein Bild und gib ihm ein Herz, oder knipse selbst eins.` : S.event.uploads ? T`Drück unten auf den Auslöser. Das erste Bild gehört dir.` : T`Sobald jemand knipst, erscheinen die Bilder hier.`)),
    S.adult > 0 && filter === 'alle' && h('div', { class: 'pad' }, h('div', { class: 'note row' }, h('span', { class: 'agebadge' }, 18), h('p', { class: 'grow' }, T`Erst ab 18: ${plural(S.adult, T`Bild`, T`Bilder`)}`), btn(T`Ansehen`, grownUp, { cls: 'small' }))),
    piles.length > limitShown && h('div', { class: 'pad' }, btn(T`Weitere ${Math.min(90, piles.length - limitShown)} zeigen`, () => { limitShown += 90; draw(); }, { cls: 'wide' })),
  ];
}
// Kacheln wiederverwenden, damit beim Aktualisieren nichts flackert
const cells = new Map();
let current = [];
async function grownUp() {
  if (!await ask(T`Bist du 18 oder älter?`, T`Der Gastgeber hat diese Bilder erst ab 18 freigegeben.`, T`Ja, ich bin 18`, 'main')) return;
  try { await api('POST', `${root}/age`, { ok: true }); await load(); } catch (e) { toast(e.message, true); }
}
function cell(m, n = 1) {
  const key = [n, m.soft, m.adult, m.st, m.hearts, m.hid, m.ok, m.cap, m.name].join('|'), old = cells.get(m.id);
  if (old?.key === key) return old.el;
  const el = makeCell(m, () => { const i = current.findIndex((x) => x.id === m.id); if (i >= 0) show(current, i); }, n);
  cells.set(m.id, { key, el });
  return el;
}
function makeCell(m, onclick, n = 1) {
  const wait = m.st === 'processing' ? T`Wird vorbereitet` : m.st === 'failed' ? T`Nicht lesbar` : m.hid ? T`Ausgeblendet` : m.soft ? T`Unscharf, wartet auf Freigabe` : !m.ok ? T`Wartet auf Freigabe` : null;
  return h('button', { class: `cell ${n > 1 ? 'pile' : ''}`, type: 'button', onclick, 'aria-label': T`${m.type === 'video' ? T`Video` : T`Foto`} von ${m.name}${m.cap ? `: ${m.cap}` : ''}` },
    m.st === 'ready' && h('img', { src: `/m/${m.id}/thumb`, alt: '', loading: 'lazy', decoding: 'async' }), m.type === 'video' && m.st === 'ready' && h('span', { class: 'tag' }, clock(m.dur)),
    n > 1 && h('span', { class: 'tag many', 'aria-label': T`${n} ähnliche Bilder` }, icon('images'), n), m.adult && h('span', { class: 'tag agetag' }, '18'),
    m.hearts > 0 && h('span', { class: 'tag r' }, `♥ ${m.hearts}`), h('span', { class: 'who' }, m.name), wait && h('span', { class: 'wait' }, wait));
}
function show(list, i) {
  open = viewer([...list], i, (m, d, again) => {
    const on = hearts.has(m.id), c = S.challenges.find((x) => x.id === m.ch), own = m.g === S.me.id;
    const ready = m.st === 'ready' && m.ok && !m.hid;
    return [m.cap && h('p', {}, m.cap), S.event.stack && alike(m, current), h('p', { class: 'small soft' }, topShots(S.ranking).has(m.g) && crown(), role(S.ranking.find((r) => r.id === m.g)), `${m.name}, ${dayTime(m.at)}${c ? T`, Challenge „${c.title}“` : ''}`),
      h('div', { class: 'row' }, ready && btn(String(m.hearts), attempt(async () => {
        on ? hearts.delete(m.id) : hearts.add(m.id); m.hearts += on ? -1 : 1; again();
        try { m.hearts = (await api('POST', `${root}/media/${m.id}/heart`, { on: !on })).hearts; } catch (e) { on ? hearts.add(m.id) : hearts.delete(m.id); m.hearts += on ? 1 : -1; again(); throw e; }
        const x = S.media.find((y) => y.id === m.id); if (x) x.hearts = m.hearts; again(); later();
      }), { ic: 'heart', 'aria-pressed': String(on), 'aria-label': on ? T`Herz zurücknehmen` : T`Herz geben`, cls: on ? 'loved' : '' }),
      m.st === 'ready' && (S.event.download || own) && btn(T`Speichern`, attempt(() => save(m)), { ic: 'download' }),
      own && btn(T`Text`, () => retitle(m, d), { ic: 'edit' }),
      own && btn(T`Löschen`, attempt(async () => { if (await ask(T`Bild löschen?`, T`Es verschwindet für alle Gäste und lässt sich nicht wiederherstellen.`, T`Löschen`)) { await api('DELETE', `${root}/media/${m.id}`); d.close(); toast(T`Gelöscht`); } }), { ic: 'trash' }))];
  });
  open.addEventListener('close', () => { open = null; });
}
function retitle(m) {
  const t = h('input', { value: m.cap, maxlength: 140 });
  const d = sheet(T`Bildtext ändern`, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); await api('PATCH', `${root}/media/${m.id}`, { caption: t.value }); d.close(); }) }, t, btn(T`Speichern`, null, { type: 'submit', cls: 'main wide' })));
}
/** Auf dem Handy das Teilen-Menü nutzen, damit das Bild direkt in der Fotos-App landen kann */
async function save(m) {
  const url = `/m/${m.id}/web?dl=1&s=${m.s}`;
  if (navigator.canShare && matchMedia('(pointer: coarse)').matches && m.size < 60e6) {
    const b = await (await fetch(url)).blob();
    const f = new File([b], `${S.event.name.replace(/[^\p{L}\p{N} _-]/gu, '')}_${m.id.slice(0, 5)}.${m.type === 'video' ? 'mp4' : 'jpg'}`, { type: b.type });
    if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  }
  h('a', { href: url, download: '' }).click();
}
function film() {
  const v = h('video', { src: S.event.film, controls: true, playsinline: true, 'x-webkit-airplay': 'allow', style: 'width:100%;border-radius:12px;background:#000' });
  sheet(T`Erinnerungsfilm`, v, h('div', { class: 'row' }, castButton(v), h('a', { class: 'btn', href: `${S.event.film}&dl=1` }, icon('download'), T`Herunterladen`)));
}
function tasks() {
  const timed = (c) => taskPhase(c) === 'timed', list = S.challenges.filter((c) => running(c) || doneBy(c)).sort((a, b) => timed(b) - timed(a)), ahead = S.challenges.filter((c) => taskPhase(c) === 'planned').sort((a, b) => a.starts - b.starts), pts = S.ranking.find((r) => r.id === S.me.id);
  const top = S.ranking.filter((r) => r.points > 0);
  return h('div', { class: 'pad stack' }, h('div', { class: 'panel group' }, h('h2', {}, T`Aufgaben`),
    list.length ? list.map((c) => { const ok = doneBy(c); return h('div', { class: `task ${ok ? 'done' : ''}` }, h('h3', {}, c.title), c.info && h('p', { class: 'soft' }, c.info), h('p', { class: 'small soft' }, ok ? T`Geschafft, ${plural(earned(c), T`Punkt`, T`Punkte`)}` : timed(c) ? [T`${worth(c)}, noch `, h('b', { class: 'num', 'data-ends': c.ends }, clock((c.ends - serverClock.now()) / 1e3))] : worth(c, 0)),
      running(c) && S.event.uploads && btn(ok ? T`Noch eins` : T`Knipsen`, () => shoot(c.id), { cls: ok ? 'small' : 'box small', ic: ok ? null : 'camera' })); })
      : h('p', { class: 'soft', style: 'padding:14px 0' }, S.event.phase === 'geplant' ? T`Die Aufgaben erscheinen, sobald es losgeht.` : T`Gerade gibt es keine Aufgabe. Schau später wieder rein.`)),
  ahead.length > 0 && h('div', { class: 'panel group' }, h('h2', {}, T`Das kommt noch`), h('p', { class: 'small soft', style: 'margin:4px 0 6px' }, T`Zur Uhrzeit startet ein Countdown. Wer rechtzeitig knipst, bekommt die Extrapunkte.`), h('ol', { class: 'plan' }, ahead.map((c) => h('li', {}, h('span', { class: 'at num' }, S.event.ends - S.event.starts > 864e5 && h('small', {}, dayTime(c.starts).split(/,| um /)[0]), time(c.starts)), h('span', { class: 'grow' }, h('b', {}, c.title || T`Überraschung`), h('small', {}, `${T`${c.mins} Minuten`}, ${worth(c)}`)))))),
  shotList(),
  h('div', { class: 'panel group' }, h('h2', {}, T`Rangliste`), h('p', { class: 'small soft', style: 'margin:4px 0 6px' }, T`Punkte gibt es für gelöste Aufgaben und für jedes Herz von anderen.`),
    top.length ? top.slice(0, 20).map((r, i) => h('div', { class: `rank ${r.id === S.me.id ? 'me' : ''}` }, h('span', { class: 'pos num' }, i + 1), h('span', { class: 'grow' }, r.name, role(r)), h('span', { class: 'num' }, r.points)))
      : h('p', { class: 'soft', style: 'padding:10px 0' }, T`Noch hat niemand Punkte. Hol dir die ersten.`),
    pts?.points > 0 && top.indexOf(pts) >= 20 && h('div', { class: 'rank me' }, h('span', { class: 'pos num' }, top.indexOf(pts) + 1), h('span', { class: 'grow' }, pts.name), h('span', { class: 'num' }, pts.points))));
}
/** Wer hat wie viele Bilder gemacht? */
function shotList() {
  const l = byShots(S.ranking), first = topShots(S.ranking), max = l[0]?.media || 1, me = l.findIndex((r) => r.id === S.me.id);
  const row = (r) => h('div', { class: `rank ${r.id === S.me.id ? 'me' : ''}` }, avatar(r.name, first.has(r.id)), h('div', { class: 'grow' }, r.name, role(r), h('div', { class: 'meter' }, h('i', { style: `width:${Math.max(4, r.media / max * 100)}%` }))), h('span', { class: 'num' }, r.media));
  return h('div', { class: 'panel group' }, h('h2', {}, T`Wer hat wie viel geknipst?`), h('p', { class: 'small soft', style: 'margin:4px 0 6px' }, T`Die Krone trägt, wer die meisten Fotos und Videos geteilt hat.`),
    l.length ? l.slice(0, 20).map(row) : h('p', { class: 'soft', style: 'padding:10px 0' }, T`Noch kein einziges Bild`), me >= 20 && row(l[me]));
}
/** Übersicht: alles als ZIP oder einzelne Bilder. Ohne Freigabe des Gastgebers nur die eigenen. */
function download() {
  const all = S.event.download, items = (all ? S.media : mine()).filter((m) => m.st === 'ready');
  const film = S.event.film && all && h('a', { class: 'btn wide', href: `${S.event.film}&dl=1`, target: installed() ? '_blank' : null }, icon('film'), T`Erinnerungsfilm herunterladen`);
  downloads({ title: T`Herunterladen`, items, all: `${root}/zip?${all ? '' : 'mine=1&'}k=${S.zip}`, pick: `${root}/pick`, zip: (s) => `${root}/zip?sel=${s}&k=${S.zip}`, blank: installed(), extra: film,
    filters: { 'Von mir': (m) => all && m.g === S.me.id, 'Mit Herz von mir': (m) => hearts.has(m.id) } });
}
function menu() {
  const name = h('input', { value: S.me.name, maxlength: 30 });
  // Wer in der Verwaltung angemeldet ist, springt direkt zu dieser Veranstaltung
  const host = h('a', { class: 'small soft', href: '/admin' }, T`Du bist Gastgeber? Zur Verwaltung`);
  api('GET', '/api/admin/me').then(async (me) => {
    if (!me.in) return;
    const ev = (await api('GET', '/api/admin/events')).find((e) => e.code === S.event.code);
    host.className = 'btn'; host.textContent = T`Verwaltung öffnen`; if (ev) host.href = `/admin#/e/${ev.id}/bilder`;
  }).catch(() => {});
  const my = S.ranking.find((r) => r.id === S.me.id), shots = byShots(S.ranking), first = topShots(S.ranking).has(S.me.id), place = shots.filter((r) => r.media > (my?.media || 0)).length + 1;
  const d = sheet(S.event.name,
    h('div', { class: 'profile' }, avatar(S.me.name, first), h('div', { class: 'grow' }, h('h3', {}, S.me.name, S.me.manage && role({ adm: 1 })), h('p', { class: 'soft' }, my?.media ? T`${plural(my.media, T`Bild`, T`Bilder`)} geteilt, Platz ${place} von ${shots.length}` : T`Noch kein Bild geteilt`), first && h('p', { class: 'small' }, h('b', {}, T`Du trägst die Krone.`)))),
    S.me.manage && h('a', { class: 'btn wide', href: `/admin#/e/${S.me.manage}/start`, onclick: manage }, icon('gear'), T`Veranstaltung verwalten`),
    S.event.gallery_until && h('p', { class: 'note' }, T`Die Galerie ist bis ${day(S.event.gallery_until)} geöffnet.`),
    S.event.purge_at && h('p', { class: 'note' }, T`Am ${day(S.event.purge_at)} werden alle Bilder gelöscht. Lade deine Lieblinge vorher herunter.`),
    canInstall() && btn(T`Auf den Home-Bildschirm`, attempt(install), { ic: 'plus', cls: 'box wide' }),
    h('div', { class: 'stack' }, S.media.some((m) => m.st === 'ready') && h('a', { class: 'btn', href: `/e/${code}/live` }, icon('play'), T`Slideshow ansehen`), (S.event.download ? S.media.length : mine().length) > 0 && btn(T`Bilder herunterladen`, () => { d.close(); download(); }, { ic: 'download' })),
    h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); await api('POST', `${root}/join`, { name: name.value }); await load(); toast(T`Name geändert`); }) }, h('label', { class: 'f' }, T`Dein Name`, name), btn(T`Namen ändern`, null, { type: 'submit' })),
    h('div', { class: 'stack' }, h('h3', {}, T`Später wiederkommen`), h('p', { class: 'soft' }, T`Auf diesem Handy genügt der Link oder QR-Code. Mit deinem persönlichen Link machst du auf einem anderen Gerät unter deinem Namen weiter. Gib ihn nicht weiter.`), btn(T`Persönlichen Link kopieren`, () => copy(S.link), { ic: 'copy' })), bell?.panel(), h('div', { class: 'stack thumbs' }, h('h3', {}, T`Mit einer Hand knipsen`), h('p', { class: 'soft' }, T`Lege die Knöpfe zum Aufnehmen dorthin, wo dein Daumen sie gut erreicht.`), thumb()), !S.me.manage && host, langPick(), h('a', { class: 'small soft', href: '/hilfe?gast' }, T`Hilfe`));
}

/* ---------- Aufnehmen ---------- */
/** Auf welcher Seite die Knöpfe zum Aufnehmen liegen, damit ein Daumen genügt. Merkt sich dieses Gerät. */
const SIDES = ['links', 'mitte', 'rechts'];
let side = 'mitte'; try { const s = localStorage.getItem('daumen'); if (SIDES.includes(s)) side = s; } catch { /* dann gilt es nur bis zum Neuladen */ }
document.documentElement.dataset.daumen = side;
function thumb() {
  const el = h('div', { class: 'seg', role: 'group', 'aria-label': T`Knöpfe zum Aufnehmen` }, [T`Links`, T`Mitte`, T`Rechts`].map((label, i) => h('button', { type: 'button', 'aria-pressed': String(side === SIDES[i]), onclick: () => {
    document.documentElement.dataset.daumen = side = SIDES[i]; [...el.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    try { localStorage.setItem('daumen', side); } catch { /* gilt dann bis zum Neuladen */ }
    draw();
  } }, label)));
  return h('div', { class: 'thumb' }, h('span', { class: 'small soft' }, T`Knöpfe für den Daumen`), el);
}
let task = null, wishDay = null, chosen = [], fetching = null;
function input(id, accept, cam) {
  const el = h('input', { type: 'file', id: `in-${id}`, accept, capture: cam ? 'environment' : null, multiple: !cam });
  el.addEventListener('change', () => { const f = [...el.files]; el.value = ''; fetching?.close(); if (f.length) weigh(f).then((ok) => ok && review(f)); });
  el.addEventListener('cancel', () => fetching?.close());
  return el;
}
/**
 * Nach dem Auswählen holt das Handy die Bilder erst aus seiner Mediathek oder der Cloud und wandelt Videos um.
 * Die Seite erfährt davon nichts, bis alle da sind. Diese Karte liegt solange unter der Auswahl bereit.
 */
function pickFrom(id) {
  $(`#in-${id}`).click();
  const tip = h('p', { class: 'small soft', hidden: true }, T`Viele Bilder oder Videos auf einmal dauern länger. Kleinere Portionen gehen schneller.`), t = setTimeout(() => { tip.hidden = false; }, 9000);
  const d = fetching = sheet(id === 'mediathek' ? T`Dein Handy holt die Bilder` : T`Einen Moment`, h('div', { class: 'spin', role: 'progressbar', 'aria-label': T`Bitte warten` }), h('p', {}, id === 'mediathek' ? T`Liegen sie in der Cloud, werden sie erst auf dein Handy geladen. Danach geht es hier von selbst weiter.` : T`Die Aufnahme wird vorbereitet.`), tip, h('p', { class: 'small soft' }, T`Lass die Seite bitte offen.`));
  d.addEventListener('close', () => { clearTimeout(t); if (fetching === d) fetching = null; });
}
function shoot(ch = null) {
  task = ch; wishDay = null; chosen = [];
  const c = S.challenges.find((x) => x.id === ch);
  const d = sheet(c ? c.title : T`Was darf es sein?`, c?.info && h('p', {}, c.info), thumb(), picker(() => d.close()));
}
const picker = (after) => h('div', { class: 'pick' }, [['foto', 'camera', T`Foto`], ['video', 'video', T`Video`], ['mediathek', 'images', T`Aus der Mediathek`]].map(([id, ic, label]) => h('button', { type: 'button', onclick: () => { after(); pickFrom(id); } }, icon(ic), label)));
/** Das Vorladen beginnt gleich nach der Auswahl. Unterwegs fragt die App bei großen Mengen vorher. */
async function weigh(files) {
  const mb = files.reduce((n, f) => n + f.size, 0) / 1e6; if (mb < 50 || !roaming(S.weg)) return true;
  return ask(T`Über dein Datenvolumen hochladen?`, T`Das sind etwa ${Math.round(mb)} MB. Im WLAN kostet dich das nichts.`, T`Trotzdem hochladen`, 'main');
}
const isVideo = (f) => f.type.startsWith('video/') || /\.(mov|mp4|m4v|webm|3gp)$/i.test(f.name);
function review(files) {
  const day = wishDay; chosen.push(...files.map((file) => prepare(file)));
  const urls = [], text = h('input', { maxlength: 140, placeholder: T`Wer oder was ist zu sehen?` });
  const sel = h('select', {}, h('option', { value: '' }, T`Keine`), S.challenges.filter(running).map((c) => h('option', { value: c.id, selected: c.id === task }, c.title)));
  let sent = false;
  const box = h('div', { class: 'prev' }), bar = h('progress', { 'aria-label': T`Fortschritt` }), send = btn('', () => { const l = chosen; sent = true; chosen = []; l.forEach((j) => release(j, text.value, sel.value, day)); d.close(); }, { cls: 'main wide' });
  const paint = () => {
    fill(box, chosen.slice(0, 30).map((j) => { const f = j.file, u = URL.createObjectURL(f); urls.push(u); return h('figure', {}, isVideo(f) ? h('video', { src: `${u}#t=0.1`, muted: true, playsinline: true, preload: 'metadata' }) : h('img', { src: u, alt: '', onerror: (e) => e.target.replaceWith(h('div', { class: 'nopre' }, icon('images'), T`Ohne Vorschau`)) }), iconBtn('close', T`Entfernen`, () => { chosen.splice(chosen.indexOf(j), 1); drop(j); chosen.length ? paint() : d.close(); })); }));
    send.lastChild.textContent = chosen.length === 1 ? T`Mit allen teilen` : T`${chosen.length} mit allen teilen`;
  };
  const d = sheet(chosen.length === 1 ? T`Sieht gut aus?` : T`${chosen.length} ausgewählt`, box, h('div', { class: 'ahead' }, bar, h('p', { class: 'small soft' }, T`Lädt schon vor. Zu sehen ist erst etwas, wenn du auf Teilen tippst.`)), h('label', { class: 'f' }, T`Bildtext (freiwillig)`, text), sel.options.length > 1 && h('label', { class: 'f' }, T`Für eine Challenge`, sel), send);
  const tick = setInterval(() => { const l = chosen; bar.value = l.reduce((s, j) => s + (j.dup ? j.file.size : j.sent), 0) / (l.reduce((s, j) => s + j.file.size, 0) || 1); }, 250);
  d.addEventListener('close', () => { clearInterval(tick); urls.forEach((u) => URL.revokeObjectURL(u)); if (!sent) chosen.forEach(drop); chosen = []; });
  paint();
}

/* ---------- Hochladen: drei Dateien zugleich, in Stücken, mit Fortsetzen nach Funklöchern ----------
   Jede Datei wird sofort nach der Auswahl vorgeladen, bis auf den letzten Rest. Den schickt die App erst,
   wenn der Gast „teilen“ tippt. Ohne diesen Rest entsteht auf dem Server kein Bild. */
let jobs = [], busy = 0, lock = null, batch = { n: 0, ok: 0, dup: 0 };
const REST = 1024, sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
function prepare(file) { const j = { file, sent: 0, step: 'neu', go: false, off: 0 }; jobs.push(j); pump(); return j; }
function release(j, caption, challenge, day) { Object.assign(j, { go: true, caption, challenge, day }); batch.n++; drawQueue(); pump(); }
function drop(j) { j.gone = true; jobs = jobs.filter((x) => x !== j); if (j.up) api('DELETE', `${root}/upload/${j.up.id}`).catch(() => {}); }
function drawQueue(err) {
  const q = $('#queue'); if (!q) return;
  const l = jobs.filter((j) => j.go);
  if (!l.length) { fill(q); return; }
  const done = batch.n - l.length, p = (done + l.reduce((s, j) => s + (j.dup ? 1 : j.sent / j.file.size), 0)) / batch.n;
  fill(q, h('div', { class: 'queue' }, h('div', { class: 'row' }, h('b', { class: 'grow' }, err || (batch.n > 1 ? T`${Math.min(done + 1, batch.n)} von ${batch.n} wird hochgeladen` : T`Wird hochgeladen`)), h('span', { class: 'num' }, `${Math.floor(p * 100)} %`)), h('progress', { value: p, 'aria-label': T`Fortschritt` }), h('p', { class: 'small soft' }, err ? T`Es geht automatisch weiter, sobald wieder Netz da ist.` : T`Lass die Seite offen, bis alles oben ist.`)));
}
addEventListener('beforeunload', (e) => { if (jobs.some((j) => j.go)) e.preventDefault(); });
async function pump() {
  if (busy >= 3) return;
  const j = jobs.find((x) => x.go && x.step === 'bereit') || jobs.find((x) => x.step === 'neu');
  if (!j) return;
  busy++; if (!lock) { lock = true; navigator.wakeLock?.request('screen').then((l) => { if (lock) lock = l; else l.release(); }).catch(() => {}); }
  const next = j.step === 'neu' ? 'bereit' : 'fertig'; j.step = 'läuft'; pump();
  try {
    await (next === 'bereit' ? ahead(j) : finish(j)); j.step = next;
    if (next === 'fertig') { jobs = jobs.filter((x) => x !== j); batch[j.dup ? 'dup' : 'ok']++; }
  } catch (e) { if (!j.gone) { toast(e.message, true); jobs = jobs.filter((x) => x !== j); if (j.go) batch.n--; } }
  busy--; drawQueue();
  if (!busy && !jobs.length) { lock?.release?.(); lock = null; }
  if (batch.n && !jobs.some((x) => x.go)) {
    const { ok, dup } = batch; batch = { n: 0, ok: 0, dup: 0 };
    toast([ok && (ok === 1 ? T`Geteilt` : T`${ok} Bilder geteilt`), dup && (dup === 1 ? T`Ein Bild war schon da` : T`${dup} Bilder waren schon da`)].filter(Boolean).join(', '));
  }
  pump();
}
async function hash(file) {
  if (!crypto.subtle || file.size > 60e6) return undefined;
  try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join(''); } catch { return undefined; }
}
const checkGone = (j) => { if (j.gone) throw new Error('weg'); };
async function retry(j, fn) {
  for (let wait = 1500; ; wait = Math.min(wait * 1.7, 15000)) {
    checkGone(j);
    try { return await fn(); } catch (e) {
      if (e instanceof ApiError && e.status && ![408, 409, 423, 429, 500, 502, 503, 504].includes(e.status)) throw e;
      if (e.status === 409 && e.data?.offset !== undefined) return e.data;
      drawQueue(T`Kurz keine Verbindung`); await sleep(wait);
    }
  }
}
/** Schickt die Datei bis zur Stelle `end` */
async function push(j, end) {
  while (j.off < end) {
    const r = await retry(j, async () => {
      try { return await put(`${root}/upload/${j.up.id}?offset=${j.off}`, j.file.slice(j.off, Math.min(end, j.off + j.up.chunk)), (n) => { j.sent = j.off + n; drawQueue(); }); } catch (e) {
        if (!e.status || e.status >= 500) {
          const s = await api('GET', `${root}/upload/${j.up.id}`).catch((x) => { if (x.status === 404) return { offset: j.file.size, done: true }; throw x; });
          if (s.offset !== j.off) return s; // ein Teil kam trotz Abbruch an
        }
        throw e;
      }
    });
    j.off = r.offset; j.sent = j.off; j.dup = j.dup || Boolean(r.dup); drawQueue();
    if (r.done) return;
  }
}
/** Vorladen, bevor der Gast zugestimmt hat */
async function ahead(j) {
  const sum = await hash(j.file); checkGone(j);
  const r = await retry(j, () => api('POST', `${root}/upload`, { size: j.file.size, hash: sum, taken: j.file.lastModified }));
  if (r.dup) { j.dup = true; j.own = r.own; return; }
  j.up = r;
  if (j.gone) { drop(j); checkGone(j); }
  await push(j, j.file.size - REST);
}
/** Letzter Schritt nach „teilen“: Text und Challenge mitgeben, dann den Rest */
async function finish(j) {
  const late = (r) => { if (r?.late) toast(T`Die Challenge ist schon vorbei. Dein Bild wird trotzdem geteilt.`); };
  if (j.dup) { if (j.own && j.challenge) late(await retry(j, () => api('POST', `${root}/media/${j.own}/challenge`, { challenge: j.challenge }))); return; }
  late(await retry(j, () => api('PATCH', `${root}/upload/${j.up.id}`, { caption: j.caption, challenge: j.challenge, day: j.day })));
  await push(j, j.file.size);
}
function put(url, blob, progress) { // XMLHttpRequest, weil fetch keinen Upload-Fortschritt meldet
  return new Promise((ok, fail) => {
    const x = new XMLHttpRequest();
    x.open('PUT', url); x.setRequestHeader('Content-Type', 'application/octet-stream'); x.timeout = 180000;
    x.upload.onprogress = (e) => progress(e.loaded);
    x.onload = () => { let d = null; try { d = JSON.parse(x.responseText); } catch { /* Proxy-Fehlerseite */ } x.status < 300 ? ok(d) : fail(new ApiError(x.status, d)); };
    x.onerror = x.ontimeout = () => fail(new ApiError(0));
    x.send(blob);
  });
}
let phases = '';
setInterval(() => {
  // Beginnt oder endet eine Aufgabe, neu zeichnen, auch wenn gerade keine Verbindung besteht
  const p = S ? S.challenges.map(taskPhase).join() + (soon()?.id || '') : ''; if (p !== phases) { phases = p; if (S && $('.dock')) draw(); }
  document.querySelectorAll('[data-ends]').forEach((el) => { const s = (el.dataset.ends - serverClock.now()) / 1e3; if (s <= 0) draw(); else el.textContent = clock(s); }); }, 500);
boot();
// In der Vorschau der Verwaltung öffnen sich Links zur Verwaltung im großen Fenster, nicht im kleinen
if (window.parent !== window) addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="/admin"]'); if (a) { e.preventDefault(); window.parent.location.href = a.href; } }, true);

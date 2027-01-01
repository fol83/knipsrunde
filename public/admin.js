import { locale, T } from './i18n.js';
import { $, api, ask, langPick, role, avatar, byShots, topShots, attempt, btn, castButton, clock, copy, day, dayTime, fill, h, icon, iconBtn, inHa, live, plural, serverClock, sheet, time, toast, viewer, alike, stack } from './common.js';
import { TEMPLATES } from './templates.js';
import { OCCASIONS, findOccasions, guessOccasion } from './anlass.js';
import { dress } from './looks.js';
import { accountView, canPasskey, newPassword, passkeyLogin, pwField, userField, weakHint } from './konto.js';
import { connections } from './verbindungen.js';
import { ageTag, guestSheet, pointsSheet } from './gast.js';
import { adminsView, inviteView } from './admins.js';
import { downloads } from './download.js';
import { dateField, when } from './termin.js';
import { pickIdeas, program, schedule, timeline } from './zeitplan.js';
import { homeNav, setBrand, shell } from './rahmen.js';
import { guestPreview } from './vorschau.js';
import { blendenWahl } from './blenden.js';
import { screenPanel } from './bildschirme.js';
import { runBar, runPanel } from './lauf.js';
import { logPanel } from './diagnose.js';
import { selfRow } from './selbst.js';
import { shareSheet } from './teilen.js';
import { wlanHelp } from './wlan.js';
import { resumeTour, startTour, tourList, TOURS } from './touren.js';
import { canInstall, dismiss, dismissed, install } from './install.js';

const A = '/api/admin', app = $('#app');
const COLORS = { gelb: ['#FFCB1F', T`Gelb`], koralle: ['#FF8A73', T`Koralle`], minze: ['#5BDDB0', T`Minze`], himmel: ['#7CC4FF', T`Himmelblau`], flieder: ['#C4AEFF', T`Flieder`], rose: ['#FFABCB', T`Rosa`] };
const TABS = { start: T`Übersicht`, einladen: T`Einladen`, karte: T`Einladungskarte`, bilder: T`Galerie`, fotobuch: T`Fotobuch`, fotobox: T`Fotobox`, challenges: T`Challenges`, slideshow: T`Slideshow`, film: T`Film`, bericht: T`Bericht`, gaeste: T`Gästeliste`, admins: T`Admins`, einstellungen: T`Einstellungen` };
/* Fünf Bereiche statt elf Reiter */
const AREAS = [['start', T`Übersicht`, 'grid'], ['leute', T`Gäste`, 'people', ['einladen', 'karte', 'gaeste', 'admins']], ['medien', T`Bilder`, 'images', ['bilder', 'film', 'fotobuch', 'bericht']], ['programm', T`Programm`, 'tv', ['slideshow', 'challenges', 'fotobox']], ['einstellungen', T`Einstellungen`, 'gear']];
/* Passendes Hilfethema je Seite */
const TOPIC = { start: 'ueberblick', einladen: 'einladen', karte: 'einladungskarte', bilder: 'bilder-freigeben', fotobuch: 'fotobuch', fotobox: 'fotobox', challenges: 'challenges', slideshow: 'slideshow', film: 'film', bericht: 'bericht', gaeste: 'gaesteliste', admins: 'rollen', einstellungen: 'einstellungen' };
/* In einer Reise heißen manche Bereiche anders */
const TRIPNAMES = { leute: T`Mitreisende`, gaeste: T`Wer dabei ist`, karte: T`Reisekarte`, programm: T`Zeigen`, start: T`Reise` };
/* Passende Tour je Seite */
const TOUR = { start: 'planen', einladen: 'einladen', karte: 'einladen', bilder: 'bilder', gaeste: 'bilder', fotobuch: 'danach', film: 'danach', bericht: 'danach', fotobox: 'fotobox', challenges: 'challenges', slideshow: 'fernseher', admins: 'team', einstellungen: 'bilder' };
/* Große Seiten laden erst, wenn jemand sie öffnet. Danach liegen sie bereit. */
const LAZY = { karte: () => import('./karte.js'), fotobox: () => import('./fotobox.js'), fotobuch: () => import('./fotobuch.js'), bericht: () => import('./bericht.js'), reise: () => import('./reisen.js'), einrichtung: () => import('./einrichtung.js') }, M = {};
const need = async (...k) => { for (const x of k) if (LAZY[x]) M[x] ??= await LAZY[x](); };
/* Beim Start schon Geholtes: das Konto und die Veranstaltung aus der Adresse */
let known = null, early = null;
const last = {};
/* So viele Bilder zeichnet die Galerie auf einmal */
const PAGE = 120;
let shown = PAGE, shownFor = '';
let D, ME, sortBy = 'bilder', tab, liveFor, filter = 'alle', filmP = null, viewing, senders;
const url = (x = '') => `${A}/events/${D.event.id}${x}`;
const guardLogin = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { if (e.status === 401) return login(); throw e; } };

/* ---------- Anmeldung ---------- */
async function login() {
  if (/^#\/(einladung|geraet)\//.test(location.hash)) return route();
  // Ist das Gerät angemeldet, kommen Konto und Veranstaltung gleichzeitig
  const ev = !known && $('meta[name=dabei]') && Number(location.hash.match(/^#\/e\/(\d+)/)?.[1]); if (ev) { const p = api('GET', `${A}/events/${ev}`); p.catch(() => {}); early = { id: ev, p }; }
  ME = null; const me = await api('GET', `${A}/me`);
  if (me.in) { known = me; return route(); }
  early = null;
  if (me.setup && me.viaHa && !me.passkey) { fill(app, h('div', { class: 'welcome' }, h('h1', {}, T`Öffne die Knipsrunde in Home Assistant`), h('div', { class: 'stack glass' }, h('p', {}, T`Dort steht sie in der Seitenleiste, und du bist als Admin gleich angemeldet.`), h('p', { class: 'small soft' }, T`Willst du dich auch hier anmelden, lege dort unter „Anmeldung“ ein Passwort fest.`)))); return; }
  if (me.setup && !me.local && !me.passkey) { fill(app, h('div', { class: 'welcome' }, h('h1', {}, T`Erst zu Hause einrichten`), h('p', {}, T`Es ist noch kein Passwort festgelegt. Öffne diese Seite einmal direkt aus dem Heimnetz über die IP-Adresse des Servers und lege es fest.`))); return; }
  const err = h('p', { role: 'alert', hidden: true }), fail = (m) => { err.textContent = m; err.hidden = false; };
  const send = (fn, to) => async (e) => { e?.preventDefault?.(); err.hidden = true; try { await fn(); if (to) location.hash = to; else route(); } catch (x) { fail(x.message); } };
  if (me.setup && !me.passkey) {
    const user = userField(), pw = newPassword(() => [user.value]);
    fill(app, h('form', { class: 'welcome', onsubmit: send(async () => api('POST', `${A}/setup`, { user: user.value, password: pw.get() }), '#/einrichtung/name') }, h('div', { class: 'stack' }, h('h1', {}, T`Willkommen`), h('p', {}, T`Lege zuerst Benutzername und Passwort für die Verwaltung fest. Danach führt dich ein Assistent durch die Einrichtung.`)),
      h('div', { class: 'stack glass' }, h('label', { class: 'f' }, T`Benutzername`, h('small', {}, T`Frei wählbar, zum Beispiel dein Vorname.`), user), pw.el, err, btn(T`Zugang anlegen`, null, { type: 'submit', cls: 'main wide' }))));
    return;
  }
  const key = me.passkey && canPasskey(), user = me.user ? userField({ required: !me.blank, minlength: null, maxlength: 200 }) : null, pw = pwField('current-password');
  fill(app, h('form', { class: 'welcome', onsubmit: send(async () => { await api('POST', `${A}/login`, { user: user?.value, password: pw.input.value }); weakHint(pw.input.value, user?.value); }) }, h('div', { class: 'stack' }, h('h1', {}, me.title || T`Knipsrunde`), h('p', {}, T`Anmelden, um Veranstaltungen zu planen.`)),
    h('div', { class: 'stack glass' }, key && btn(T`Mit Passkey anmelden`, send(passkeyLogin), { ic: 'key', cls: 'main wide' }),
      me.only || me.setup ? [err, h('p', { class: 'small soft' }, key ? T`Über diese Adresse geht die Anmeldung nur mit Passkey.` : T`Über diese Adresse geht die Anmeldung nur mit Passkey, und dieser Browser unterstützt keine.`)]
        : [user ? h('label', { class: 'f' }, T`Benutzername`, me.blank ? h('small', {}, T`Hauptverwaltung: leer lassen.`) : me.mails && h('small', {}, T`Bisher mit E-Mail angemeldet? Sie gilt weiter.`), user) : h('input', { type: 'text', value: 'admin', autocomplete: 'username', hidden: true }), h('label', { class: 'f' }, T`Passwort`, pw.el), err, btn(T`Anmelden`, null, { type: 'submit', cls: `wide ${key ? 'host' : 'main'}` })], langPick('langpick'))));
}

/* ---------- Navigation ---------- */
const route = guardLogin(async () => {
  const [, kind, id, t] = location.hash.split('/');
  if (kind === 'einladung') return inviteView(app, id, async () => { ME = null; const l = await api('GET', `${A}/events`).catch(() => []); location.hash = l.length === 1 ? `#/e/${l[0].id}/start` : '#/'; });
  if (kind === 'geraet') { ME = null; await need('einrichtung'); return M.einrichtung.deviceView(app, id, t === 'weiter'); }
  if (!ME) { ME = known || await api('GET', `${A}/me`); known = null; setBrand(ME.title); if (!ME.in) return login(); if (ME.start && !kind) { location.hash = '#/einrichtung/name'; return; } }
  if (kind === 'tour') { history.replaceState(null, '', '#/'); startTour(id); return overview(); }
  resumeTour();
  if (kind === 'einrichtung') { if (!ME.boss) { location.hash = '#/'; return; } if (liveFor) { liveFor = null; location.reload(); return; } await need('einrichtung'); return M.einrichtung.wizard(app, id, ME); }
  if (kind === 'server' && !ME.boss) { location.hash = '#/'; return; }
  if (kind === 'konto' || kind === 'server') { if (liveFor) { liveFor = null; location.reload(); return; } document.documentElement.style.removeProperty('--box'); return accountView(app, kind, ME, attempt(async () => { await api('POST', `${A}/logout`); location.hash = '#/'; location.reload(); })); }
  if (kind === 'neu') { history.replaceState(null, '', '#/'); await overview(); if (ME.boss) create(false); return; }
  if (kind !== 'e') return overview(kind === 'reisen');
  const old = $('.adm main') && D && D.event.id === Number(id) && liveFor === id;
  const next = TABS[t] && (t !== 'admins' || ME.boss) ? t : 'start', here = location.hash;
  if (old) await need(next, D.event.trip && 'reise'); else { const [now] = await Promise.all([fetchEvent(id), need(next)]); if (now.event.trip) await need('reise'); take(now); }
  if (location.hash !== here) return; // inzwischen weitergetippt
  tab = next;
  for (const [k, , , subs] of AREAS) if (subs?.includes(tab)) last[k] = tab;
  frame(); scrollTo(0, 0);
  if (liveFor !== id) {
    if (liveFor) { location.reload(); return; } // alte Live-Verbindung sauber beenden
    liveFor = id;
    live(url('/live'), {
      media(m) { const i = D.media.findIndex((x) => x.id === m.id), was = D.media[i]; if (i < 0) { D.media.push(m); D.media.sort((a, b) => b.at - a.at); } else D.media[i] = m; if (m.sus && !(i >= 0 && was?.sus)) toast(T`Ein Bild wartet auf deine Freigabe`); viewing?.refresh?.(m); head(); paint('bilder', 'einladen', 'start'); },
      scan(s) { scan = s.done < s.total ? s : null; const el = $('#scan'); if (el) el.textContent = scanText(s); if (!scan) toast(s.found ? T`${plural(s.found, T`Bild wartet`, T`Bilder warten`)} auf deine Freigabe` : T`Alles unauffällig`); },
      boxen({ count }) { D.event.boxes = count; paint('start', 'fotobox'); }, reise(t) { D.trip = t; paint('start'); }, schirme() { senders?.load().catch(() => {}); }, druck(p) { D.prints = p; dispatchEvent(new CustomEvent('druck', { detail: p })); },
      gone({ id: x }) { D.media = D.media.filter((m) => m.id !== x); paint('bilder', 'einladen'); }, hearts({ id: x, hearts }) { const m = D.media.find((y) => y.id === x); if (m) { m.hearts = hearts; paint('bilder'); } },
      challenges(c) { D.challenges = c; paint('challenges', 'start', 'slideshow'); }, ranking(r) { D.ranking = r; paint('gaeste', 'einladen', 'start'); }, guests() {}, wieder(l) { const n = l.length > (D.claims?.length || 0); D.claims = l; if (n) toast(T`${l.at(-1).name} möchte wieder rein`); paint('start', 'gaeste'); },
      event(e) { D.event = e; if (e.rendering === null) filmP = null; head(); paint('film', 'einladen', 'start'); }, tv({ count }) { D.event.tvs = count; paint('start'); const el = $('#tvs'); if (el) el.replaceWith(tvState()); },
      film({ p, error }) { if (error) toast(T(error), true); else { filmP = p; const b = $('#filmp'); if (b) { b.value = p; b.nextSibling.textContent = `${p} %`; } else paint('film'); } },
      raus: check,
    }, check);
    function check() { load(id).then(() => { head(); paint(['einstellungen', 'slideshow', 'karte'].includes(tab) ? null : tab); }).catch((e) => { if ([401, 404].includes(e.status)) { location.hash = '#/'; location.reload(); } }); }
  }
});
const fetchEvent = async (id) => { const e = early; early = null; return e?.id === Number(id) ? e.p : api('GET', `${A}/events/${Number(id)}`); };
const take = (x) => { D = x; serverClock.set(D.now); filmP = D.event.rendering; };
async function load(id) { const x = await fetchEvent(id); if (x.event.trip) await need('reise'); take(x); }
addEventListener('hashchange', () => route().catch((e) => toast(e.message, true)));

async function overview(trips = false) {
  if (liveFor) { liveFor = null; location.reload(); return; }
  const [every] = await Promise.all([api('GET', `${A}/events`), trips && need('reise')]), list = every.filter((e) => Boolean(e.trip) === trips), others = every.length - list.length;
  document.body.classList.toggle('travel', trips); document.documentElement.style.removeProperty('--box');
  const card = (e) => h('a', { class: 'ev', href: `#/e/${e.id}/start`, style: `--box:${e.hex}` }, h('div', { class: 'pic' }, e.cover ? h('img', { src: `/m/${e.cover}/thumb`, alt: '' }) : icon('camera')), h('div', {}, h('h3', {}, e.name), h('p', { class: 'small soft' }, T`${day(e.starts)}, ${time(e.starts)} Uhr`), h('p', { class: 'small soft' }, `${plural(e.guests, T`Gast`, T`Gäste`)}, ${plural(e.media, T`Bild`, T`Bilder`)}`), e.wait > 0 && h('p', { class: 'small' }, h('b', { class: 'waits' }, T`${e.wait} zur Freigabe`)), e.admins.length > 0 && h('p', { class: 'small soft' }, T`Admins: ${e.admins.join(', ')}`)));
  const group = (title, p) => { const l = list.filter((e) => p.includes(e.phase)); return l.length > 0 && h('section', { class: 'stack' }, h('h2', {}, title), h('div', { class: trips ? 'trips' : 'evs' }, l.map((e) => h('div', { class: 'evwrap' }, (trips ? M.reise.tripCard : card)(e), runBar(e, () => overview(trips)))))); };
  document.title = trips ? T`Reisen` : T`Veranstaltungen`;
  const main = shell(app, { groups: homeNav(ME.boss), cur: trips ? 'reisen' : '', go: (k) => `#/${k}`, title: trips ? T`Urlaub und Ferien` : ME.ha?.name ? T`Hallo ${ME.ha.name}` : ME.name ? T`Hallo ${ME.name}` : T`Veranstaltungen`, role: rank(), action: ME.boss && btn(T`Planen`, () => create(trips), { ic: 'plus', cls: 'main', 'data-tour': 'planen' }) });
  const todo = h('div', { hidden: true });
  fill(main, !trips && todo, !trips && canInstall() && !dismissed() && h('div', { class: 'appcard' }, h('img', { src: '/icons/gelb-192.png', alt: '' }), h('div', { class: 'grow' }, h('b', {}, T`Verwaltung als App`), h('p', { class: 'small soft' }, T`Mit einem Tipp wieder hier.`)), btn(T`So geht’s`, attempt(install), { cls: 'small' }), iconBtn('close', T`Ausblenden`, (e) => { dismiss(); e.currentTarget.closest('.appcard').remove(); })),
    !ME.boss && list.length > 0 && !trips && h('p', { class: 'soft' }, T`Diese Veranstaltungen verwaltest du mit.`), group(trips ? T`Gerade unterwegs` : T`Läuft gerade`, ['laeuft']), group(T`Geplant`, ['geplant']), group(trips ? T`Erinnerungen` : T`Vorbei`, ['vorbei']),
    !list.length && others > 0 && !trips && !ME.boss && h('p', { class: 'soft' }, T`Deine Reisen findest du unter „Reisen“.`), !list.length && !others && !ME.boss && h('div', { class: 'empty' }, h('h2', {}, T`Keine Veranstaltung`), h('p', { class: 'soft' }, T`Dir ist gerade keine Veranstaltung zugeordnet.`)),
    !list.length && ME.boss && trips && h('div', { class: 'empty' }, h('img', { src: '/motiv/urlaub.svg', alt: '', class: 'emptyart' }), h('h2', {}, T`Wohin geht die Reise?`), h('p', { class: 'soft' }, T`Alle Mitreisenden füllen Tag für Tag ein gemeinsames Tagebuch mit Bildern, Orten und Notizen. Am Ende habt ihr ein Reisebuch.`), btn(T`Reise planen`, () => create(true), { ic: 'plus', cls: 'main' })),
    !list.length && ME.boss && !trips && h('div', { class: 'empty' }, h('h2', {}, T`Was wird gefeiert?`), h('p', { class: 'soft' }, T`Plane deine erste Veranstaltung. Danach bekommst du einen QR-Code für deine Gäste.`), btn(T`Veranstaltung planen`, () => create(false), { ic: 'plus', cls: 'main' }), h('a', { class: 'btn', href: '#/einrichtung' }, T`Einrichtungs-Assistent`)),
    ME.boss && list.length > 0 && logPanel({ trip: trips }),
    !trips && h('details', { class: 'panel tourbox', open: ME.boss && !list.length }, h('summary', {}, T`Schritt für Schritt erklärt`), h('p', { class: 'small soft' }, T`Kurze Touren zeigen dir direkt in der Verwaltung, wo du was findest.`), tourList(ME.boss)),
    !trips && canInstall() && dismissed() && h('div', {}, btn(T`Verwaltung auf den Home-Bildschirm`, attempt(install), { cls: 'small' })));
  if (ME.boss && !trips) api('GET', `${A}/server`).then((s) => {
    const open = [s.setup && s.setup !== 'fertig' && [T`Einrichtung fortsetzen`, T`Der Assistent macht dort weiter, wo du aufgehört hast.`, `#/einrichtung/${s.setup}`, 'gear'], !s.address && !s.soon && [T`Von unterwegs erreichbar machen`, T`Zurzeit geht es nur in deinem WLAN.`, '#/server', 'globe'], s.address && !s.passkey && !ME.ha && [T`Passkey anlegen`, T`Anmelden mit Gesicht oder Fingerabdruck statt Passwort.`, '#/konto', 'key'], s.free < s.min * 2 && [T`Speicher wird knapp`, T`Noch ${gb(s.free)} GB frei. Unter ${gb(s.min)} GB nimmt die App keine Bilder mehr an.`, '#/server', 'server']].filter(Boolean);
    if (!open.length || !todo.isConnected) return;
    todo.hidden = false; todo.className = 'panel steps2'; fill(todo, h('h2', {}, T`Noch zu erledigen`), open.map(([n, p, to, ic]) => stepRow(false, n, p, to, ic)));
  }).catch(() => {});
}

/* ---------- Formular ---------- */
function basics(ev, onlook, travel = Boolean(ev?.trip)) {
  const start = new Date(); start.setHours(18, 0, 0, 0); if (start < Date.now()) start.setDate(start.getDate() + 1);
  const f = {
    name: h('input', { required: true, maxlength: 80, value: ev?.name || '', placeholder: travel ? T`Zwei Wochen an der Ostsee` : T`Sommerfest bei uns` }), place: h('input', { maxlength: 80, value: ev?.place || '' }),
    word: h('input', { maxlength: 40, value: ev?.codeword || '', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }),
    welcome: h('textarea', { maxlength: 400, placeholder: T`Schön, dass du da bist! Knips drauflos.` }, ev?.welcome || ''),
  };
  const date = when(ev?.starts || +start, ev?.ends || +start + 7 * 36e5);
  // Eine Reise hat einen Zeitraum in ganzen Tagen
  let trip = travel;
  const d1 = dateField(ev?.starts || +start, { quick: false, onchange: (d) => { if (d2.get() < d) d2.set(+d + 7 * 864e5); } }), d2 = dateField(ev?.ends || +start + 7 * 864e5, { quick: false });
  const tripBox = h('input', { type: 'checkbox', onchange: () => { trip = tripBox.checked; span(); } });
  const range = h('div', { class: 'two' }, h('div', { class: 'f' }, h('b', {}, T`Erster Tag`), d1.el), h('div', { class: 'f' }, h('b', {}, T`Letzter Tag`), d2.el));
  const span = () => { tripBox.checked = trip; range.hidden = !trip; date.el.hidden = trip; };
  const times = () => (trip ? { starts: new Date(d1.get()).setHours(0, 0, 0, 0), ends: new Date(d2.get()).setHours(23, 59, 0, 0) } : date.get());
  const colors = h('div', { class: 'colors', role: 'radiogroup', 'aria-label': T`Farbe` }, Object.entries(COLORS).map(([k, [c, n]]) => h('input', { type: 'radio', name: 'color', value: k, 'aria-label': n, title: n, style: `--c:${c}`, checked: k === (ev?.color || 'gelb') })));
  // Der Anlass schlägt Farbe und Aufgaben vor, solange man sie nicht selbst gewählt hat. Er selbst richtet sich nach dem Namen, bis man einen aussucht.
  let look = OCCASIONS[ev?.look] ? ev.look : travel ? 'urlaub' : 'geburtstag', own = Boolean(ev) && ev.color !== OCCASIONS[look].color, fixed = Boolean(ev);
  const hex = (k) => COLORS[own ? colors.querySelector(':checked').value : OCCASIONS[k].color][0];
  const mini = (k) => { const m = h('span', { class: 'mini' }); dress(m, k, hex(k)); return m; };
  const now = h('div', { class: 'looknow' });
  const show = () => fill(now, mini(look), h('div', { class: 'stack', style: 'gap:10px' }, h('b', { 'aria-live': 'polite' }, OCCASIONS[look].name), btn(T`Anderen Anlass wählen`, choose, { cls: 'small' })));
  const take = (k) => { look = k; if (!own) colors.querySelector(`[value=${OCCASIONS[k].color}]`).checked = true; show(); onlook?.(OCCASIONS[k]); };
  span();
  function choose() {
    const list = h('div', {}), q = h('input', { type: 'search', placeholder: trip ? T`Suchen, zum Beispiel Camping oder Ostsee` : T`Suchen, zum Beispiel Grillen oder Jubiläum`, 'aria-label': T`Anlass suchen`, autocomplete: 'off', oninput: () => paintList() });
    const d = sheet(trip ? T`Was für eine Reise?` : T`Was wird gefeiert?`, h('div', { class: 'lookfind' }, q), list); d.classList.add('wide');
    const tile = (k) => h('button', { type: 'button', 'aria-pressed': String(k === look), onclick: () => { fixed = true; take(k); d.close(); } }, mini(k), h('b', {}, OCCASIONS[k].name));
    const paintList = () => {
      const keep = (g) => g.map(([t, keys]) => [t, keys.filter((k) => Boolean(OCCASIONS[k].trip) === trip)]).filter(([, k]) => k.length), found = keep(findOccasions(q.value, trip));
      fill(list, found.length ? found.map(([title, keys]) => h('section', { class: 'lookgroup' }, h('h3', {}, title), h('div', { class: 'looks' }, keys.map(tile)))) : h('div', { class: 'lookgroup' }, h('p', { class: 'soft', style: 'padding:18px 0 12px' }, trip ? T`Dafür gibt es noch kein eigenes Motiv. „Urlaub und Reise“ passt immer.` : T`Dafür gibt es noch kein eigenes Motiv. „Eigenes Fest“ passt zu allem.`), h('div', { class: 'looks' }, tile(trip ? 'urlaub' : 'eigen'))));
    };
    paintList();
  }
  colors.addEventListener('change', () => { own = true; show(); });
  f.name.addEventListener('input', () => { if (fixed) return; const k = guessOccasion(f.name.value); other.hidden = !k || Boolean(OCCASIONS[k].trip) === trip; if (k && k !== look && Boolean(OCCASIONS[k].trip) === trip) take(k); });
  show();
  // „Urlaub auf Mallorca“ bei den Festen? Dann dorthin, wo es hingehört
  const other = h('div', { class: 'note row', hidden: true }, h('p', { class: 'small grow' }, travel ? T`Das klingt nach einer Feier.` : T`Das klingt nach einer Reise. Dort gibt es Tagebuch, Landkarte und Reisebuch.`), btn(travel ? T`Als Veranstaltung planen` : T`Als Reise planen`, () => { const n = f.name.value; other.closest('dialog').close(); location.hash = travel ? '#/' : '#/reisen'; create(!travel, n); }, { cls: 'small' }));
  return {
    main: [h('label', { class: 'f' }, T`Name`, f.name), !ev && other, h('div', { class: 'f' }, h('b', {}, travel ? T`Art der Reise` : T`Anlass`), h('small', { class: 'soft' }, travel ? T`Bestimmt das Aussehen von Tagebuch und Reisebuch.` : T`Bestimmt das Aussehen für Gäste, Bildschirm und Fotobox.`), now), date.el, range, h('label', { class: 'f' }, travel ? T`Reiseziel` : T`Ort`, f.place), h('label', { class: 'f' }, T`Codewort`, h('small', {}, T`Wer mitmachen will, muss es eingeben. Leer lassen, wenn der Link genügt.`), f.word)],
    more: [h('label', { class: 'f' }, T`Begrüßung für die Gäste`, f.welcome), h('div', { class: 'f stack', style: 'gap:8px' }, h('b', {}, T`Farbe`), colors), ev && h('label', { class: 'switch' }, h('span', {}, T`Als Reise mit Tagebuch führen`, h('small', {}, T`Verschiebt sie in den Bereich „Reisen“ oder zurück zu den Veranstaltungen.`)), tripBox)],
    get: () => { const d = times(); if (d.ends <= d.starts) throw new Error(T`Das Ende liegt vor dem Beginn.`); return { name: f.name.value, place: f.place.value, welcome: f.welcome.value, codeword: f.word.value, ...d, color: colors.querySelector(':checked').value, look, trip }; },
  };
}
const fromTemplate = (n) => (TEMPLATES[n] || []).map(([title, info, points]) => ({ title, info, points }));
function create(trips = false, name = '') {
  const t = h('select', {}, h('option', { value: '' }, T`Keine, ich lege eigene an`), Object.keys(TEMPLATES).filter((n) => (n === 'Reise') === trips).map((n) => h('option', {}, n))), b = basics(null, (l) => { if (t.value) t.value = l.tasks; }, trips);
  const d = sheet(trips ? T`Reise planen` : T`Veranstaltung planen`, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); const r = await api('POST', `${A}/events`, { ...b.get(), challenges: fromTemplate(t.value) }); d.close(); location.hash = `#/e/${r.id}/einladen`; }) }, b.main, h('details', {}, h('summary', {}, T`Begrüßung, Farbe und Challenges`), h('div', { class: 'stack', style: 'padding-top:12px' }, b.more, h('label', { class: 'f' }, T`Challenges aus Vorlage`, h('small', {}, T`Du kannst sie später ändern und ergänzen.`), t))), btn(trips ? T`Reise anlegen` : T`Veranstaltung anlegen`, null, { type: 'submit', cls: 'main wide' })));
  if (name) { const n = d.querySelector('input'); n.value = name; n.dispatchEvent(new Event('input')); }
}

/* ---------- Veranstaltung ---------- */
const span1 = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }), short = (d) => span1.format(d);
const PHASE = { geplant: T`Geplant`, laeuft: T`Läuft gerade`, vorbei: T`Vorbei` };
const rank = () => (ME.boss ? T`Hauptverwaltung` : T`Admin dieser Veranstaltung`);
function frame() { head(); paint(tab); }
function head() {
  const e = D.event; document.documentElement.style.setProperty('--box', e.hex); document.title = T`${e.name}: Verwaltung`;
  document.body.classList.toggle('travel', Boolean(e.trip)); const say = (k) => (e.trip && TRIPNAMES[k]) || TABS[k];
  shell(app, { groups: AREAS.map(([key, name, ic, subs]) => ({ key, name: (e.trip && TRIPNAMES[key]) || name, ic, subs: subs?.filter((k) => (k !== 'admins' || ME.boss) && !(e.trip && k === 'fotobox')).map((k) => [k, say(k), k === 'bilder' ? waiting() : k === 'gaeste' ? (D.claims || []).length : 0]) })), cur: tab, last, go: (k) => `#/e/${e.id}/${k}`,
    title: e.name, sub: e.trip ? T`${short(e.starts)} bis ${short(e.ends)}` : T`${e.paused ? T`Pausiert` : PHASE[e.phase]}, ${dayTime(e.starts)} Uhr`, back: e.trip ? { href: '#/reisen', name: T`Alle Reisen` } : { href: '#/', name: T`Alle Veranstaltungen` }, role: rank(), action: h('div', { class: 'row', style: 'gap:8px;flex-wrap:nowrap' }, iconBtn('help', T`Hilfe zu dieser Seite`, helpSheet, { 'data-tour': 'hilfe' }), h('button', { type: 'button', class: 'btn small asguest', 'data-tour': 'vorschau', title: T`So sehen es die Gäste`, onclick: () => guestPreview(D) }, icon('show'), h('span', {}, T`Gästeansicht`))) });
}
/** Hilfe zur offenen Seite: zeigen lassen oder nachlesen */
function helpSheet() {
  const k = D.event.trip ? 'reise' : TOUR[tab], t = TOURS[k], d = sheet(T`Hilfe zu dieser Seite`, t && (ME.boss || !t.boss) && [h('p', {}, T`Die Tour „${t.name}“ zeigt dir Schritt für Schritt, wo du was findest.`), btn(T`Zeig es mir`, () => { d.close(); startTour(k); }, { cls: 'main wide' })], h('a', { class: 'btn wide', href: `/hilfe#${TOPIC[tab] || 'ueberblick'}` }, T`Im Handbuch nachlesen`));
}
/** Eine Aufgabe mit Haken, führt per Tipp zur passenden Seite */
const stepRow = (done, name, info, to, ic) => h('a', { class: `step ${done ? 'done' : ''}`, href: to }, h('span', { class: 'mark' }, icon(done ? 'check' : ic)), h('span', { class: 'grow' }, h('b', {}, name), h('small', {}, info)), !done && icon('next'));
/** Gäste, die sich nach dem Löschen ihrer Browserdaten wieder anmelden wollen */
const claims = () => (D.claims || []).map((c) => { const say = (ok) => attempt(async () => { D.claims = await api('POST', url(`/claims/${c.id}`), { ok }); paint('start', 'gaeste'); });
  return h('div', { class: 'note row' }, h('div', { class: 'grow' }, h('p', {}, h('b', {}, T`${c.name} möchte wieder rein`)), h('p', { class: 'small' }, T`Um ${time(c.at)} Uhr, ${c.device}. Sag nur Ja, wenn das wirklich ${c.name} ist. Frühere Geräte dieser Person werden dabei abgemeldet.`)), btn(T`Ja`, say(true), { ic: 'check', cls: 'main small' }), btn(T`Nein`, say(false), { cls: 'small' })); });
/** Bilder, über die noch jemand entscheiden muss */
const waiting = () => D.media.filter((m) => m.st === 'ready' && !m.ok && !m.hid).length;
let scan = null;
const scanText = (s) => (s.done < s.total ? T`${s.done} von ${s.total} geprüft` : T`${s.total} geprüft, ${s.found} zurückgehalten`);
function paint(...which) { if (which.includes(tab) && $('main')) fill($('main'), VIEWS[tab]()); }
const set = async (v) => { D.event = (await api('PATCH', url(), v)).event; };

/** Eine farbige Kachel je Funktion, mit dem Stand von gerade eben */
function tiles() {
  const e = D.event, s = [], on = D.challenges.filter((c) => ['active', 'planned'].includes(c.state)).length, ready = D.media.filter((m) => m.st === 'ready').length;
  const add = (to, ic, color, name, info, state, live) => s.push(h('button', { type: 'button', class: 'tile', 'data-tour': ic === 'download' ? 'laden' : null, style: `--c:${color}`, onclick: typeof to === 'function' ? to : () => { location.hash = `#/e/${e.id}/${to}`; } }, icon(ic), h('span', { class: 'grow' }, h('b', {}, name), h('span', {}, info)), h('span', { class: `state ${live ? 'on' : ''}` }, state)));
  if (!e.trip) add('fotobox', 'camera', '#FF8A73', T`Fotobox`, T`Ein Tablet knipst mit Countdown, auf Wunsch mit Ausdruck.`, e.boxes ? T`Verbunden` : T`Tablet verbinden`, e.boxes);
  add('slideshow', 'tv', '#7CC4FF', T`Slideshow`, T`Neue Bilder laufen sofort auf dem Bildschirm.`, e.tvs ? T`Läuft` : T`Bildschirm verbinden`, e.tvs);
  add('challenges', 'trophy', '#FFCB1F', T`Challenges`, T`Kleine Fotoaufgaben mit Punkten und Rangliste.`, on ? T`${on} aktiv` : T`Aufgaben anlegen`, on);
  add('karte', 'card', '#C4AEFF', T`Einladungskarte`, T`Karte mit QR-Code gestalten, drucken oder verschicken.`, T`Gestalten`);
  add('fotobuch', 'book', '#FFB36B', T`Fotobuch`, T`Bilder auswählen, Entwurf ansehen, als PDF sichern.`, T`Zusammenstellen`);
  add('bericht', 'grid', '#8FD3F4', T`Bericht`, T`Verlauf, Blickwinkel, Auszeichnungen und Zahlen, auch als PDF.`, ready ? T`Ansehen` : T`Noch leer`, ready && e.phase === 'vorbei');
  add('film', 'film', '#5BDDB0', T`Erinnerungsfilm`, T`Alle Bilder als fertiger Film zum Abspielen.`, e.film ? T`Fertig` : T`Erstellen`, e.film);
  add(ready ? download : 'bilder', 'download', '#FFABCB', T`Bilder herunterladen`, T`Alles als ZIP oder nur eine Auswahl.`, ready ? plural(ready, T`Bild`, T`Bilder`) : T`Noch leer`);
  return h('div', { class: 'tiles', 'data-tour': 'kacheln' }, s);
}

/** Die drei wichtigsten Zahlen, jede führt zur passenden Seite */
function facts(ok) {
  const e = D.event, w = waiting(), go = (to, n, label, cls = '') => h('a', { class: `fact ${cls}`, href: `#/e/${e.id}/${to}` }, h('b', { class: 'num' }, n), h('span', {}, label));
  const check = go('bilder', w, w === 1 ? T`Bild wartet auf Freigabe` : T`warten auf Freigabe`, w ? 'warn' : '');
  check.addEventListener('click', () => { if (w) filter = D.media.some((m) => (m.sus === 2 || m.sus === 3) && !m.hid) ? 'sus' : D.media.some((m) => m.sus === 5 && !m.hid) ? 'scharf' : 'offen'; });
  return h('div', { class: 'facts', 'data-tour': 'zahlen' }, go('gaeste', D.ranking.length, D.ranking.length === 1 ? T`Gast` : T`Gäste`), go('bilder', ok.length.toLocaleString(locale), ok.length === 1 ? T`Bild` : T`Bilder`), check);
}
/** Vor und während der Feier: Was fehlt noch? */
function nextSteps() {
  const e = D.event, to = (x) => `#/e/${e.id}/${x}`, guests = D.ranking.filter((g) => !g.adm).length;
  if (e.phase === 'vorbei') return h('div', { class: 'panel steps2' }, h('h2', {}, T`Als Nächstes`), D.media.length > 0 && stepRow(false, T`Bericht ansehen`, T`So lief es: Höhepunkt, Blickwinkel und Auszeichnungen.`, to('bericht'), 'grid'), !e.film && stepRow(false, T`Erinnerungsfilm erstellen`, T`Alle Bilder als fertiger Film zum Abspielen.`, to('film'), 'film'));
  const all = [[guests > 0, T`Gäste einladen`, guests ? T`${plural(guests, T`Gast`, T`Gäste`)} dabei` : T`Link teilen oder QR-Code aufhängen.`, 'einladen', 'share'], [D.challenges.length > 0, T`Challenges anlegen`, D.challenges.length ? T`${D.challenges.length} angelegt` : T`Kleine Fotoaufgaben bringen Schwung rein.`, 'challenges', 'trophy'], [e.tvs > 0, T`Bildschirm verbinden`, e.tvs ? T`Slideshow läuft` : T`Neue Bilder laufen sofort auf dem Bildschirm.`, 'slideshow', 'tv']];
  const open = all.filter((x) => !x[0]).length;
  return open > 0 && h('div', { class: 'panel steps2' }, h('h2', {}, T`Als Nächstes`), all.map(([d, n, i, k, ic]) => stepRow(d, n, i, to(k), ic)));
}
/** Nach Start, Pause oder Ende sofort neu zeichnen */
const ran = async (e) => { D.event = e; await load(e.id); head(); paint('start'); };
const gb = (n) => ((n || 0) / 1024 ** 3).toLocaleString(undefined, { maximumFractionDigits: 1 });
const VIEWS = {
  start() {
    const e = D.event, ok = D.media.filter((m) => m.st === 'ready');
    if (e.trip && D.trip) return M.reise.tripStart(D, { show: look, invite: () => shareSheet(D), tiles: tiles(), notes: [claims(), runPanel(e, ran), selfRow(D)], end: ME.boss && logPanel({ id: e.id }) });
    return [claims(), e.purge_at && e.purge_at - Date.now() < 30 * 864e5 && h('p', { class: 'note' }, T`Diese Veranstaltung wird am ${day(e.purge_at)} automatisch gelöscht. Lade die Originale vorher herunter oder ändere das Datum in den Einstellungen.`), ...(e.phase === 'vorbei' ? [facts(ok), nextSteps(), h('h2', {}, T`Das kann deine Knipsrunde`), tiles(), runPanel(e, ran), selfRow(D)] : [runPanel(e, ran), facts(ok), selfRow(D), nextSteps(), h('h2', {}, T`Das kann deine Knipsrunde`), tiles()]), ME.boss && logPanel({ id: e.id })];
  },
  fotobox: () => M.fotobox.boxView(D, url),
  fotobuch: () => M.fotobuch.bookView(D, url),
  bericht: () => M.bericht.reportView(D, url),
  einladen() {
    const e = D.event, ok = D.media.filter((m) => m.st === 'ready');
    return [h('div', { class: 'cols' }, h('div', { class: 'qr', 'data-tour': 'qr' }, h('img', { src: D.qr, alt: T`QR-Code zur Veranstaltung` }), h('code', {}, `${e.code.slice(0, 4)} ${e.code.slice(4)}`), h('p', { class: 'link small' }, D.join),
      h('div', { class: 'row', style: 'justify-content:center' }, btn(T`Verschicken`, () => shareSheet(D), { ic: 'share', 'data-tour': 'teilen', style: 'background:#1c1c1e;color:#fff;border-color:#1c1c1e' }), btn(T`Einladung gestalten`, () => { location.hash = `#/e/${e.id}/karte`; }, { style: 'background:none;border-color:#1b1f3b' }))),
    h('div', { class: 'stack' }, h('div', { class: 'panel', 'data-tour': 'codewort' }, h('h2', {}, T`Codewort`), e.codeword ? [h('p', { class: 'big', style: 'font-size:1.6rem' }, e.codeword), h('p', { class: 'small soft' }, T`Gäste geben es einmal ein, bevor sie mitmachen. Es steckt nicht im Link, also teil es ihnen dazu mit. Wer schon dabei ist, bleibt dabei.`)] : h('p', { class: 'soft' }, T`Zurzeit genügt der Link oder QR-Code.`), h('div', {}, btn(e.codeword ? T`Codewort ändern` : T`Codewort festlegen`, wordSheet, { ic: 'key', cls: 'small' }))), D.lanOnly && h('div', { class: 'note stack', style: 'gap:6px' }, h('b', {}, T`Dieser Link geht nur in deinem WLAN`), h('p', { class: 'small' }, T`Vor Ort reicht das, wenn die Gäste im WLAN sind. Damit sie auch später und mobil an die Bilder kommen, braucht die App eine öffentliche Adresse.`), ME.boss && btn(T`Hier einrichten`, () => { location.hash = '#/einrichtung/erreichbar'; }, { ic: 'globe', cls: 'small' }), wlanHelp()),
      h('div', { class: 'panel' }, h('p', {}, h('b', {}, plural(D.ranking.length, T`Gast`, T`Gäste`)), T`, ${plural(ok.filter((m) => m.type === 'photo').length, T`Foto`, T`Fotos`)} und ${plural(ok.filter((m) => m.type === 'video').length, T`Video`, T`Videos`)}`), h('p', { class: 'soft' }, e.open ? T`Gäste können gerade hochladen.` : T`Hochladen ist gerade geschlossen.`),
        D.media.length > 0 && btn(T`Bilder herunterladen`, download, { ic: 'download' }), h('p', { class: 'small soft link' }, T`Auf dem Server: ${inHa ? '/share/knipsrunde' : 'data'}/archiv/${e.folder}`)),
      btn(T`So sehen es die Gäste`, () => guestPreview(D), { ic: 'show' })))];
  },
  karte: () => M.karte.cardView(D, url, set),
  bilder() {
    const L = D.media, F = { alle: [T`Alle`, () => true], sus: [T`Auffällig`, (m) => (m.sus === 2 || m.sus === 3) && !m.hid], scharf: [T`Unscharf`, (m) => m.sus === 5 && !m.hid], offen: [T`Freigeben`, (m) => !m.ok && !m.hid && !m.sus], fav: [T`Favoriten`, (m) => m.fav], ab18: [T`Ab 18`, (m) => m.adult], hid: [T`Ausgeblendet`, (m) => m.hid] };
    const n = (k) => L.filter(F[k][1]).length; if (!F[filter] || (filter !== 'alle' && !n(filter))) filter = 'alle';
    const list = L.filter(F[filter][1]), piles = filter === 'alle' && D.event.stack ? stack(list) : list.map((m) => [m]), flat = piles.flat(); let pos = 0;
    if (shownFor !== `${D.event.id}${filter}`) { shownFor = `${D.event.id}${filter}`; shown = PAGE; }
    const cells = piles.slice(0, shown).map((p) => { const x = [p[0], pos, p.length]; pos += p.length; return x; });
    if (!L.length) return h('div', { class: 'empty', 'data-tour': 'galerie' }, h('h2', {}, T`Noch keine Bilder`), h('p', { class: 'soft' }, T`Sobald deine Gäste knipsen, erscheinen die Bilder hier.`));
    return [h('div', { class: 'seg', 'data-tour': 'galerie' }, Object.keys(F).filter((k) => k === 'alle' || n(k)).map((k) => h('button', { type: 'button', 'aria-pressed': String(k === filter), onclick: () => { filter = k; paint('bilder'); } }, `${F[k][0]} ${n(k).toLocaleString(locale)}`))),
      filter === 'sus' && h('p', { class: 'note small' }, T`Der Filter hat diese Bilder zurückgehalten. Nur Admins und wer sie hochgeladen hat, können sie sehen. Tippe ein Bild an, um es ohne Unschärfe zu sehen.`),
      filter === 'scharf' && h('p', { class: 'note small' }, T`Diese Fotos sind unscharf oder verwackelt. Gib frei, was trotzdem schön ist.`),
      ['offen', 'scharf'].includes(filter) && btn(T`Alle ${list.length} freigeben`, attempt(async () => { for (const m of list) await api('PATCH', url(`/media/${m.id}`), { approved: true }); }), { ic: 'check', cls: 'main' }),
      h('div', { class: 'row' }, h('p', { class: 'small soft grow' }, T`Favoriten kannst du für Slideshow und Film auswählen.`), btn(T`Herunterladen`, download, { ic: 'download', cls: 'small' })),
      h('div', { class: 'grid' }, cells.map(([m, i, n]) => h('div', { class: `cell ${m.sus === 5 ? '' : m.sus ? 'sus' : m.hid || !m.ok ? 'off' : ''} ${n > 1 ? 'pile' : ''}` }, h('button', { type: 'button', class: 'cell', 'aria-label': T`Ansehen: ${m.name}`, onclick: () => look(flat, i) }, m.st === 'ready' && h('img', { src: `/m/${m.id}/thumb`, alt: '', loading: 'lazy', decoding: 'async' }), m.type === 'video' && m.st === 'ready' && h('span', { class: 'tag' }, clock(m.dur)), m.hearts > 0 && h('span', { class: 'tag r' }, `♥ ${m.hearts}`), n > 1 && h('span', { class: 'tag many', 'aria-label': T`${n} ähnliche Bilder` }, icon('images'), n), m.adult && h('span', { class: 'tag agetag' }, '18'), m.sus === 5 && h('span', { class: 'tag blurtag' }, T`Unscharf`), m.sus > 0 && m.sus < 5 && h('span', { class: 'veil' }, icon('hide'), m.sus === 3 ? T`Nicht geprüft` : T`Auffällig`), m.st !== 'ready' && h('span', { class: 'wait' }, m.st === 'failed' ? T`Nicht lesbar` : T`Wird vorbereitet`)),
        h('div', { class: 'ctools' }, m.sus > 0 && !m.hid && iconBtn('trash', T`Löschen`, remove(m), { style: 'background:#0b0d1ca6;width:38px;height:38px;color:#fff' }), !m.ok && !m.hid ? iconBtn('check', T`Freigeben`, attempt(() => api('PATCH', url(`/media/${m.id}`), { approved: true })), { style: 'background:#1f9d62;width:38px;height:38px' }) : iconBtn('star', m.fav ? T`Kein Favorit mehr` : T`Als Favorit`, attempt(() => api('PATCH', url(`/media/${m.id}`), { fav: !m.fav })), { filled: m.fav, style: `background:#0b0d1ca6;width:38px;height:38px;color:${m.fav ? '#ffcb1f' : '#fff'}` }))))),
      piles.length > shown && btn(T`Weitere ${Math.min(PAGE, piles.length - shown)} zeigen`, () => { shown += PAGE; paint('bilder'); }, { cls: 'wide' })];
  },
  challenges() {
    const st = { draft: T`Entwurf, für Gäste unsichtbar`, active: T`Läuft`, closed: T`Beendet`, planned: T`Geplant` }, free = D.challenges.filter((c) => !c.starts);
    const guests = (c) => new Set(D.media.filter((m) => m.ch === c.id && !m.hid).map((m) => m.g)).size;
    return [h('div', { class: 'row' }, btn(T`Neue Challenge`, () => edit(), { ic: 'plus', cls: 'main', 'data-tour': 'neu' }), btn(T`Aus Vorlage`, pickTemplate), btn(T`Ideen mit Uhrzeit`, () => pickIdeas(D.event, D.challenges, attempt(async (list) => { await api('POST', url('/challenges'), { list }); toast(T`Der Zeitplan steht`); return true; })), { ic: 'clock', 'data-tour': 'ideen' })),
      timeline(D.challenges, D.event, edit, blitzSheet, guests),
      D.challenges.length ? free.length > 0 && h('div', { class: 'panel', style: 'gap:0' }, free.map((c) => { const n = guests(c), blitz = c.state === 'active' && c.ends > serverClock.now(); return h('div', { class: 'rank' }, h('div', { class: 'grow' }, h('h3', {}, c.title), c.info && h('p', { class: 'small' }, c.info), h('p', { class: 'small soft' }, T`${plural(c.points, T`Punkt`, T`Punkte`)}, ${plural(n, T`Gast`, T`Gäste`)} dabei. `, blitz ? h('span', {}, T`Blitz, noch `, h('span', { 'data-ends': c.ends }, clock((c.ends - serverClock.now()) / 1e3))) : st[c.state])),
        iconBtn('bolt', T`Als Blitz-Challenge starten`, () => blitzSheet(c)), iconBtn('edit', T`Bearbeiten`, () => edit(c))); }))
        : h('div', { class: 'empty' }, h('h2', {}, T`Bring Bewegung rein`), h('p', { class: 'soft' }, T`Challenges sind kleine Fotoaufgaben mit Punkten. Nimm eine Vorlage oder denk dir eigene aus.`)),
      D.challenges.length > 0 && h('p', { class: 'small soft' }, T`Mit dem Blitz startest du eine Aufgabe gegen die Uhr. Sie erscheint groß auf dem Bildschirm und bei allen Gästen.`)];
  },
  slideshow() {
    const s = D.event.settings, codeIn = h('input', { inputmode: 'numeric', maxlength: 5, placeholder: '12345', autocomplete: 'off', style: 'font-size:1.3rem;letter-spacing:.15em' });
    const save = (k) => attempt(async (v) => { await set({ settings: { [k]: v } }); });
    const choice = (label, k, o) => h('label', { class: 'f' }, label, h('select', { onchange: (e) => save(k)(e.target.value) }, Object.entries(o).map(([v, n]) => h('option', { value: v, selected: s[k] === v }, n))));
    const num = (label, k, min, max, unit) => { const out = h('span', { class: 'soft num', style: 'font-weight:400' }, `${s[k]} ${unit}`); return h('label', { class: 'f' }, h('span', { class: 'row' }, h('span', { class: 'grow' }, label), out), h('input', { type: 'range', min, max, value: s[k], oninput: (e) => { out.textContent = `${e.target.value} ${unit}`; }, onchange: (e) => save(k)(Number(e.target.value)) })); };
    const sw = (label, k, info) => h('label', { class: 'switch' }, h('span', {}, label, info && h('small', {}, info)), h('input', { type: 'checkbox', checked: s[k], onchange: (e) => save(k)(e.target.checked) }));
    const cmd = (c, id) => attempt(async () => { const r = await api('POST', url('/remote'), { cmd: c, id }); if (!r.tvs) toast(T`Es ist kein Bildschirm verbunden.`, true); else if (r.soon) toast(T`Kommt in etwa 15 Sekunden auf den Bildschirm.`); });
    const secs = (label, k, l, info) => h('label', { class: 'f' }, label, info && h('small', {}, info), h('select', { onchange: (e) => save(k)(Number(e.target.value)) }, l.map((n) => h('option', { value: n, selected: s[k] === n }, !n ? T`Gar nicht` : n < 120 ? T`${n} Sekunden` : T`${n / 60} Minuten`))));
    const plan = program(D.challenges, D.event, { blitz: blitzSheet, score: (c) => cmd('score', c.id)(), back: cmd('next'), plan: () => { location.hash = `#/e/${D.event.id}/challenges`; } });
    return h('div', { class: 'cols' }, h('div', { class: 'stack' }, h('div', { class: 'panel', 'data-tour': 'verbinden' }, h('h2', {}, T`Bildschirm`), tvState(), (senders ??= screenPanel(url)).browsers,
      h('ol', { class: 'steps' }, h('li', {}, T`Öffne auf dem Bildschirm oder dem Gerät, das du spiegelst: `, h('b', { class: 'link' }, D.tv)), h('li', {}, T`Gib hier den Code ein, der dort erscheint.`)),
      h('form', { class: 'row', onsubmit: attempt(async (e) => { e.preventDefault(); await api('POST', url('/tv'), { code: codeIn.value }); codeIn.value = ''; toast(T`Bildschirm verbunden`); }) }, h('div', { class: 'grow' }, codeIn), btn(T`Verbinden`, null, { type: 'submit', cls: 'main' })),
      h('a', { class: 'btn', href: D.tvDirect, target: '_blank' }, icon('play'), T`Auf diesem Gerät starten`),
      h('details', { open: true }, h('summary', {}, T`Chromecast, Apple TV und AirPlay`), h('div', { style: 'padding-top:10px' }, (senders ??= screenPanel(url)).el,
        window.WebKitPlaybackTargetAvailabilityEvent && h('p', { class: 'small' }, T`Dein Fernseher fehlt in der Liste?`, ' ', h('a', { class: 'link', href: `/strom/${D.event.tv}/seite`, target: '_blank', onclick: () => { api('POST', url('/strom'), { lang: document.documentElement.lang }).catch(() => {}); } }, T`Über dieses Gerät per AirPlay senden`)))),
      h('details', {}, h('summary', {}, T`Beamer, Monitor oder älterer Fernseher`), h('div', { class: 'stack small', style: 'padding-top:10px' }, h('p', {}, T`Jeder Bildschirm mit HDMI passt. Es fehlt nur ein Gerät mit aktuellem Browser:`), h('ul', { class: 'plain' }, h('li', {}, h('b', {}, T`Laptop: `), T`per HDMI anschließen, Slideshow starten, Vollbild. Bildschirmsperre so lange ausschalten.`), h('li', {}, h('b', {}, T`Raspberry Pi: `), T`zeigt die Slideshow von selbst, sobald er Strom bekommt. Anleitung im Handbuch.`), h('li', {}, h('b', {}, T`Fire TV Stick: `), T`den Silk-Browser aus dem App-Store öffnen, die Adresse oben eintippen und den Code hier eingeben. AirPlay und Chromecast können die Sticks nicht.`)))),
      btn(T`Alle Bildschirme trennen`, attempt(async () => { if (await ask(T`Bildschirme trennen?`, T`Bisherige Slideshow-Links gelten dann nicht mehr.`, T`Trennen`)) { await api('POST', url('/tv/reset')); await load(D.event.id); paint('slideshow'); } }), { cls: 'small' })),
    h('div', { class: 'panel', 'data-tour': 'fernbedienung' }, h('h2', {}, T`Fernbedienung`), h('div', { class: 'remote' }, btn(T`Zurück`, cmd('prev')), btn(T`Pause`, cmd('pause')), btn(T`Weiter`, cmd('play')), btn(T`Nächstes`, cmd('next'))), h('div', { class: 'two' }, btn(T`Rangliste zeigen`, cmd('ranking')), btn(T`Challenges zeigen`, cmd('challenges'))), h('p', { class: 'small soft' }, T`Ein bestimmtes Bild schickst du aus der Bildansicht auf den Bildschirm.`))),
    h('div', { class: 'stack' }, plan, h('div', { class: 'panel', 'data-tour': 'countdown' }, h('h2', {}, T`Challenges mit Countdown`), sw(T`Ganzer Bildschirm bis zum Ende`, 'takeover', T`Die Slideshow macht Pause und läuft danach weiter. Aus zeigt nur einen kleinen Countdown über den Bildern.`), s.takeover && [secs(T`Vorher groß ankündigen`, 'lead', [0, 15, 30, 60]), secs(T`Danach das Ergebnis zeigen`, 'score', [0, 30, 60, 120, 180], T`Nur für diese Challenge: wer dabei war, mit Punkten und Zeit.`)]),
    h('div', { class: 'panel', 'data-tour': 'aussehen' }, h('h2', {}, T`Aussehen`), h('p', { class: 'small soft' }, T`Änderungen sind sofort auf dem Bildschirm zu sehen.`), choice(T`Anordnung`, 'layout', { auto: T`Automatisch, Hochkantbilder nebeneinander`, single: T`Immer ein Bild`, wall: T`Fotowand mit Sofortbildern` }), choice(T`Reihenfolge`, 'order', { mix: T`Gemischt`, new: T`Neueste zuerst`, time: T`Von Anfang bis Ende` }), blendenWahl(s.transition, save('transition')),
      num(T`Dauer pro Bild`, 'duration', 3, 30, T`Sek.`), sw(T`Videos zeigen`, 'videos'), num(T`Videos höchstens`, 'videoMax', 5, 120, T`Sek.`), sw(T`Ton bei Videos`, 'sound', T`Dafür einmal auf den Bildschirm tippen oder klicken.`), sw(T`Nur Favoriten`, 'onlyFav'), sw(T`Namen zeigen`, 'names'), sw(T`Bildtext zeigen`, 'captions'), sw(T`QR-Code zum Mitmachen`, 'qr'), sw(T`Challenges einblenden`, 'challenges'), sw(T`Rangliste einblenden`, 'ranking'), num(T`Einblendung alle`, 'every', 3, 30, T`Bilder`))));
  },
  film() {
    const e = D.event, r = filmP; let blend = e.film?.blend || 'zufall';
    const secs = h('input', { type: 'number', min: 2, max: 15, value: 4 }), vid = h('input', { type: 'number', min: 3, max: 300, value: 15 }), names = h('input', { type: 'checkbox', checked: true }), fav = h('input', { type: 'checkbox', checked: D.media.some((m) => m.fav) });
    const v = e.film && h('video', { src: e.film.url, controls: true, playsinline: true, preload: 'metadata', 'x-webkit-airplay': 'allow', style: 'width:100%;aspect-ratio:16/9;border-radius:12px;background:#000' });
    return h('div', { class: 'cols' }, h('div', { class: 'panel' }, h('h2', {}, T`Erinnerungsfilm`), v ? [v, h('p', { class: 'small soft' }, T`${clock(e.film.dur)} Minuten, ${plural(e.film.count, T`Bild`, T`Bilder`)}, erstellt am ${dayTime(e.film.at)} Uhr`), h('div', { class: 'row' }, castButton(v), h('a', { class: 'btn', href: `${e.film.url}&dl=1` }, icon('download'), T`Herunterladen`)), h('label', { class: 'switch' }, h('span', {}, T`Für Gäste freigeben`), h('input', { type: 'checkbox', checked: Boolean(e.film_public), onchange: attempt(async (x) => { await set({ film_public: x.target.checked }); }) }))] : h('p', { class: 'soft' }, T`Alle Fotos und Videos in der richtigen Reihenfolge, zusammengefügt zu einem Film. Den kannst du direkt per AirPlay senden, ohne den Bildschirm zu spiegeln.`)),
    h('div', { class: 'panel', 'data-tour': 'film' }, h('h2', {}, v ? T`Neu erstellen` : T`Erstellen`), r !== null ? h('div', { class: 'stack' }, h('div', { class: 'row' }, h('progress', { id: 'filmp', max: 100, value: r, style: 'flex:1;width:auto' }), h('span', { class: 'num' }, `${r} %`)), h('p', { class: 'small soft' }, T`Du kannst die Seite schließen, der Server arbeitet weiter.`))
      : h('form', { class: 'stack', onsubmit: attempt(async (x) => { x.preventDefault(); await api('POST', url('/film'), { secs: secs.value, videoMax: vid.value, names: names.checked, fav: fav.checked, blend }); }) }, h('div', { class: 'two' }, h('label', { class: 'f' }, T`Sekunden pro Foto`, secs), h('label', { class: 'f' }, T`Sekunden pro Video`, vid)), blendenWahl(blend, (k) => { blend = k; }, true), h('label', { class: 'switch' }, T`Namen und Bildtexte zeigen`, names), h('label', { class: 'switch' }, T`Nur Favoriten`, fav), btn(T`Film erstellen`, null, { type: 'submit', cls: 'main', ic: 'film' }))));
  },
  admins: () => adminsView(url, D.event),
  gaeste() {
    const first = topShots(D.ranking), list = sortBy === 'bilder' ? [...byShots(D.ranking), ...D.ranking.filter((g) => !g.media)] : D.ranking;
    const by = (k, n) => h('button', { type: 'button', 'aria-pressed': String(sortBy === k), onclick: () => { sortBy = k; paint('gaeste'); } }, n);
    return [claims(), D.ranking.length ? h('div', { class: 'panel', style: 'gap:0', 'data-tour': 'liste' }, h('div', { class: 'row listhead' }, h('h2', { class: 'grow' }, sortBy === 'bilder' ? T`Wer hat wie viel geknipst?` : T`Rangliste`), h('div', { class: 'seg' }, by('bilder', T`Nach Bildern`), by('punkte', T`Nach Punkten`))), list.map((g, i) => h('div', { class: 'rank' }, h('span', { class: 'pos num' }, i + 1), avatar(g.name, first.has(g.id)), h('div', { class: 'grow' }, h('b', {}, g.name), role(g), ageTag(g), h('p', { class: 'small soft' }, `${plural(g.media, T`Bild`, T`Bilder`)}, ${plural(g.hearts, T`Herz`, T`Herzen`)}`)), h('button', { type: 'button', class: 'btn small num', 'aria-label': T`Punkte von ${g.name} ändern`, title: T`Punkte vergeben oder abziehen`, onclick: attempt(() => pointsSheet(url, g, (r) => { D.ranking = r; paint('gaeste'); })) }, icon('trophy'), h('span', {}, g.points.toLocaleString(locale))),
      iconBtn('edit', T`${g.name} bearbeiten`, () => guestSheet(url, g, D.event, ME.boss, (r) => { if (r) { D.ranking = r; paint('gaeste'); } }, attempt(async () => { if (await ask(T`${g.name} entfernen?`, T`Auch alle ${plural(D.media.filter((m) => m.g === g.id).length, T`Bild`, T`Bilder`)} von ${g.name} werden endgültig gelöscht.`, T`Entfernen`)) await api('DELETE', url(`/guests/${g.id}`)); }))))))
      : h('div', { class: 'empty', 'data-tour': 'liste' }, h('h2', {}, T`Noch keine Gäste`), h('p', { class: 'soft' }, T`Teile den Link oder häng den QR-Code auf.`)), D.ranking.length > 0 && connections(url)];
  },
  einstellungen() {
    const e = D.event, b = basics(e);
    const up = h('select', {}, Object.entries({ auto: T`Automatisch, passend zum Termin`, open: T`Immer offen`, closed: T`Geschlossen` }).map(([v, n]) => h('option', { value: v, selected: e.uploads === v }, n)));
    const days = h('input', { type: 'number', min: 0, max: 365, value: e.upload_days }), until = dateField(e.gallery_until, { empty: T`Unbegrenzt`, quick: false }), purge = dateField(e.purge_at, { empty: T`Nie`, quick: false });
    const quota = h('input', { type: 'number', min: 0, step: 'any', value: e.quota_gb || '', placeholder: T`Unbegrenzt` }), most = h('input', { type: 'number', min: 0, value: e.guest_max || '', placeholder: T`Unbegrenzt` });
    const mod = h('input', { type: 'checkbox', checked: Boolean(e.moderation) }), dl = h('input', { type: 'checkbox', checked: Boolean(e.download) });
    const fil = h('select', {}, Object.entries({ normal: T`An`, streng: T`Streng, auch freie Oberkörper`, aus: T`Aus` }).map(([v, n]) => h('option', { value: v, selected: e.filter === v }, n)));
    const age = h('select', {}, [0, 12, 16, 18].map((n) => h('option', { value: n, selected: e.age === n }, n ? T`Ab ${n} Jahren` : T`Ohne`)));
    const blur = h('input', { type: 'checkbox', checked: Boolean(e.blurry) }), pile = h('input', { type: 'checkbox', checked: Boolean(e.stack) });
    const old = btn(T`Vorhandene Bilder prüfen`, attempt(async () => { if (fil.value === 'aus') throw new Error(T`Der Filter ist ausgeschaltet.`); if (fil.value !== D.event.filter) await set({ filter: fil.value }); const r = await api('POST', url('/scan')); scan = r.total ? { done: 0, total: r.total, found: 0 } : null; $('#scan').textContent = r.total ? scanText(scan) : T`Alles schon geprüft`; }), { cls: 'small' });
    return [h('form', { class: 'cols', onsubmit: attempt(async (x) => { x.preventDefault(); await set({ ...b.get(), uploads: up.value, upload_days: days.value, gallery_until: until.get() ? new Date(until.get()).setHours(23, 59, 59) : null, quota_gb: quota.value || 0, guest_max: most.value || 0, ...(ME.boss ? { purge_at: purge.get() ? new Date(purge.get()).setHours(23, 59, 59) : null } : {}), moderation: mod.checked, filter: fil.value, age: Number(age.value), blurry: blur.checked, stack: pile.checked, download: dl.checked }); head(); toast(T`Gespeichert`); }) }, h('div', { class: 'panel' }, h('h2', {}, T`Veranstaltung`), b.main, b.more),
      h('div', { class: 'stack' }, h('div', { class: 'panel' }, h('h2', {}, T`Hochladen und Galerie`), h('label', { class: 'f' }, T`Hochladen`, h('small', {}, T`Automatisch heißt: ab 12 Stunden vor Beginn.`), up), h('label', { class: 'f' }, T`Nachträglich hochladen, Tage nach Ende`, days), h('div', { class: 'f' }, h('b', {}, T`Galerie für Gäste offen bis`), until.el), h('label', { class: 'switch' }, h('span', {}, T`Gäste dürfen herunterladen`), dl), e.age !== undefined && h('label', { class: 'switch' }, h('span', {}, T`Ähnliche Fotos zusammenfassen`, h('small', {}, T`Serienbilder liegen als Stapel in der Galerie. In Slideshow und Film läuft nur das beste.`)), pile)),
        h('div', { class: 'panel', 'data-tour': 'schutz' }, h('h2', {}, T`Freigabe und Schutz`), h('label', { class: 'switch' }, h('span', {}, T`Bilder erst freigeben`, h('small', {}, T`Neue Bilder sehen die anderen erst nach deinem Okay.`)), mod), e.filter && h('div', { class: 'stack', style: 'gap:10px' }, h('label', { class: 'f' }, T`Filter für anstößige Bilder`, h('small', {}, T`Nacktaufnahmen bleiben unsichtbar, bis ein Admin sie freigibt. Geprüft wird auf deinem Server, kein Bild geht ins Internet.`), fil), D.media.length > 0 && h('div', { class: 'row' }, old, h('span', { id: 'scan', class: 'small soft', role: 'status' }, scan ? scanText(scan) : ''))), e.age !== undefined && [h('label', { class: 'switch' }, h('span', {}, T`Unscharfe Fotos erst freigeben`, h('small', {}, T`Verwackelte und unscharfe Fotos warten auf dein Okay.`)), blur), h('label', { class: 'f' }, T`Altersfreigabe`, h('small', {}, T`Gäste bestätigen ihr Alter, bevor sie mitmachen. Einzelne Bilder gibst du in der Großansicht „ab 18“ frei.`), age)]),
        h('div', { class: 'panel', 'data-tour': 'aufraeumen' }, h('h2', {}, T`Speicher und Aufräumen`), h('label', { class: 'f' }, T`Speicher höchstens, in GB`, h('small', {}, T`Belegt sind zurzeit ${gb(D.used)} GB.`), quota), h('label', { class: 'f' }, T`Bilder je Gast höchstens`, most), ME.boss && h('div', { class: 'f' }, h('b', {}, T`Veranstaltung automatisch löschen am`), h('small', {}, T`Löscht an diesem Tag alles endgültig, auch die Originale. Frühestens sieben Tage nach heute und nach dem Ende.`), purge.el))),
      h('div', { class: 'savebar' }, btn(T`Speichern`, null, { type: 'submit', cls: 'main' }))),
    ME.boss && h('div', { class: 'panel' }, h('h2', {}, T`Veranstaltung löschen`), h('p', { class: 'soft' }, T`Löscht alle Bilder, Gäste und Challenges vom Server. Lade vorher die Originale herunter.`), btn(T`Endgültig löschen`, attempt(async () => { if (await ask(T`„${e.name}“ löschen?`, T`${plural(D.media.length, T`Bild`, T`Bilder`)} und ${plural(D.ranking.length, T`Gast`, T`Gäste`)} werden endgültig gelöscht.`, T`Endgültig löschen`)) { await api('DELETE', url()); location.hash = '#/'; } }), { cls: 'danger', ic: 'trash' }))];
  },
};
const tvState = () => h('p', { id: 'tvs', class: D.event.tvs ? '' : 'soft' }, D.event.tvs ? T`${plural(D.event.tvs, T`Bildschirm`, T`Bildschirme`)} verbunden` : T`Noch kein Bildschirm verbunden`);

/** Fragt nach und löscht dann */
const remove = (m, then) => attempt(async () => { if (await ask(T`Bild löschen?`, T`Es wird endgültig vom Server gelöscht.`, T`Löschen`)) { await api('DELETE', url(`/media/${m.id}`)); then?.(); } });
function look(list, i) {
  viewing = viewer([...list], i, (m, d) => { const c = D.challenges.find((x) => x.id === m.ch), p = (v) => attempt(() => api('PATCH', url(`/media/${m.id}`), v)); return [m.cap && h('p', {}, m.cap), D.event.stack > 0 && alike(m, D.media), h('p', { class: 'small soft' }, `${m.name}, ${dayTime(m.at)}${c ? T`, Challenge „${c.title}“` : ''}`),
    h('div', { class: 'row' }, !m.ok && btn(T`Freigeben`, p({ approved: true }), { ic: 'check' }), !m.ok && btn(T`Ab 18 freigeben`, p({ approved: true, adult: true })), btn(T`Favorit`, p({ fav: !m.fav }), { ic: 'star', cls: m.fav ? 'loved' : '', 'aria-pressed': String(m.fav) }), m.st === 'ready' && m.ok && !m.hid && !m.adult && btn(T`Auf den Bildschirm`, attempt(async () => { const r = await api('POST', url('/remote'), { cmd: 'show', id: m.id }); toast(r.tvs ? T`Wird gezeigt` : T`Es ist kein Bildschirm verbunden.`, !r.tvs); }), { ic: 'tv' }), btn(m.hid ? T`Einblenden` : T`Ausblenden`, p({ hidden: !m.hid }), { ic: m.hid ? 'show' : 'hide' }),
      D.event.printer && m.st === 'ready' && !m.sus && btn(T`Drucken`, attempt(async () => { await need('fotobox'); return M.fotobox.printNow(url, m); }), { ic: 'printer' }),
      m.ok && btn(m.adult ? T`Für alle` : T`Nur ab 18`, p({ adult: !m.adult })), m.grp && D.event.stack > 0 && btn(T`Aus dem Stapel lösen`, p({ single: true })),
      h('a', { class: 'btn', href: `/m/${m.id}/orig` }, icon('download'), T`Original`), btn(T`Löschen`, remove(m, () => d.close()), { ic: 'trash' }))]; });
  viewing.addEventListener('close', () => { viewing = null; });
}
function wordSheet() {
  const w = h('input', { maxlength: 40, value: D.event.codeword, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const d = sheet(T`Codewort`, h('form', { class: 'stack', onsubmit: attempt(async (x) => { x.preventDefault(); await set({ codeword: w.value }); d.close(); paint('einladen'); toast(T`Gespeichert`); }) }, h('p', {}, T`Nimm etwas, das deine Gäste leicht tippen. Groß- und Kleinschreibung sind egal.`), h('label', { class: 'f' }, T`Codewort`, h('small', {}, T`Leer lassen, wenn der Link genügt.`), w), btn(T`Speichern`, null, { type: 'submit', cls: 'main wide' })));
}
function edit(c) {
  const plan = schedule(c, D.event);
  const t = h('input', { required: true, maxlength: 80, value: c?.title || '' }), info = h('textarea', { maxlength: 300 }, c?.info || ''), p = h('input', { type: 'number', min: 1, max: 100, value: c?.points || 10 });
  const st = h('select', {}, Object.entries({ active: T`Läuft`, draft: T`Entwurf, für Gäste unsichtbar`, closed: T`Beendet` }).map(([v, n]) => h('option', { value: v, selected: (c?.state === 'planned' ? 'active' : c?.state || 'active') === v }, n)));
  const label = () => { st.options[0].textContent = plan.on() ? T`Nach Zeitplan` : T`Läuft`; }; label(); plan.watch(label);
  const d = sheet(c ? T`Challenge bearbeiten` : T`Neue Challenge`, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); const v = { title: t.value, info: info.value, points: p.value, ...plan.get() }; if (!c || st.value !== (c.state === 'planned' ? 'active' : c.state)) v.state = st.value; await api(c ? 'PATCH' : 'POST', url(`/challenges${c ? `/${c.id}` : ''}`), v); d.close(); }) }, h('label', { class: 'f' }, T`Aufgabe`, t), h('label', { class: 'f' }, T`Beschreibung`, info), h('div', { class: 'two' }, h('label', { class: 'f' }, T`Punkte`, p), h('label', { class: 'f' }, T`Status`, st)), plan.el, btn(T`Speichern`, null, { type: 'submit', cls: 'main wide' }),
    c && btn(T`Löschen`, attempt(async () => { if (await ask(T`Challenge löschen?`, T`Die Bilder bleiben, die Punkte dafür fallen weg.`, T`Löschen`)) { await api('DELETE', url(`/challenges/${c.id}`)); d.close(); } }), { cls: 'danger wide', ic: 'trash' })));
}
function blitzSheet(c) {
  const extra = h('select', {}, [...new Set([0, 5, 10, 20, 50, c.bonus || 0])].sort((a, b) => a - b).map((n) => h('option', { value: n, selected: n === (c.bonus || 0) }, n ? T`${n} extra` : T`Keine`)));
  const d = sheet(T`Blitz-Challenge starten`, h('p', {}, T`„${c.title}“ erscheint sofort bei allen. Wie viel Zeit bekommen sie?`), D.event.phase === 'geplant' && h('p', { class: 'note small' }, T`Gäste sehen Challenges erst ab Beginn der Veranstaltung.`), h('label', { class: 'f' }, T`Extrapunkte`, extra), h('div', { class: 'two' }, [2, 5, 10, 20].map((n) => btn(T`${n} Minuten`, attempt(async () => { await api('PATCH', url(`/challenges/${c.id}`), { blitz: n, bonus: extra.value }); d.close(); toast(T`Die Zeit läuft`); }), { cls: 'box' }))));
}
function pickTemplate() {
  const d = sheet(T`Vorlage übernehmen`, h('p', { class: 'soft' }, T`Alle Aufgaben kommen dazu und lassen sich danach ändern.`), h('div', { class: 'stack' }, Object.entries(TEMPLATES).map(([n, l]) => btn(T`${n}, ${l.length} Aufgaben`, attempt(async () => { await api('POST', url('/challenges'), { list: fromTemplate(n).filter((x) => !D.challenges.some((c) => c.title === x.title)) }); d.close(); }), { cls: 'wide' }))));
}
/** Alles oder eine Auswahl der Originale herunterladen */
function download() {
  downloads({ title: T`Bilder herunterladen`, items: D.media.filter((m) => m.st === 'ready'), all: url('/zip'), pick: url('/pick'), zip: (s) => url(`/zip?sel=${s}`), kind: 'orig', sizes: true,
    filters: { Favoriten: (m) => m.fav, 'Mit Herz': (m) => m.hearts > 0 } });
}
setInterval(() => document.querySelectorAll('[data-ends]').forEach((el) => { const s = (el.dataset.ends - serverClock.now()) / 1e3; if (s <= -1) load(D.event.id).then(() => paint('challenges', 'slideshow')); else el.textContent = clock(s); }), 1000);
login().catch((e) => toast(e.message, true));

// Verwaltung: Anmeldung und Konto (Benutzername, Passwort, Passkeys, Geräte)
import { strength } from './staerke.js';
import { homeNav, shell } from './rahmen.js';
import { T } from './i18n.js';
import { $, api, ApiError, ask, attempt, btn, day, dayTime, fill, h, icon, iconBtn, langPick, plural, sheet, toast } from './common.js';
import { reachPanel } from './erreichbar.js';
import { managers, pairDevice } from './koppeln.js';
import { devicePanel } from './topologie.js';
import { issues } from './diagnose.js';

const A = '/api/admin', K = `${A}/konto`;
const enc = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const canPasskey = () => Boolean(window.isSecureContext && window.PublicKeyCredential && navigator.credentials);

/** Abbruch am Gerät ist kein Fehler, den man erklären muss */
const device = async (fn) => {
  try { return await fn(); } catch (e) {
    if (e.name === 'InvalidStateError') throw new ApiError(0, { already: true, error: T`Auf diesem Gerät gibt es schon einen Passkey für die Knipsrunde.` });
    if (e.name === 'NotAllowedError' || e.name === 'AbortError') throw new ApiError(0, { error: T`Abgebrochen. Versuch es einfach noch einmal.` });
    throw new ApiError(0, { error: T`Das Gerät hat den Passkey abgelehnt.` });
  }
};
async function prove() {
  const o = await api('GET', `${A}/passkey`);
  const c = await device(() => navigator.credentials.get({ publicKey: { challenge: dec(o.challenge), rpId: o.rpId, userVerification: 'required', timeout: 120000 } }));
  return { id: c.id, clientDataJSON: enc(c.response.clientDataJSON), authenticatorData: enc(c.response.authenticatorData), signature: enc(c.response.signature) };
}
export const passkeyLogin = async () => api('POST', `${A}/passkey`, await prove());

/** Passwortfeld mit Knopf zum Anzeigen */
export function pwField(autocomplete, props = {}) {
  const input = h('input', { type: 'password', required: true, autocomplete, name: 'password', ...props });
  const eye = h('button', { type: 'button', class: 'ibtn', 'aria-label': T`Passwort anzeigen`, onclick: () => { const on = input.type === 'password'; input.type = on ? 'text' : 'password'; eye.setAttribute('aria-label', on ? T`Passwort verbergen` : T`Passwort anzeigen`); eye.replaceChildren(icon(on ? 'hide' : 'show')); input.focus(); } }, icon('show'));
  return { el: h('div', { class: 'pwbox' }, input, eye), input };
}
/** Feld für den Benutzernamen, ohne Autokorrektur und automatische Großschreibung */
export const userField = (props = {}) => h('input', { type: 'text', name: 'username', autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', required: true, minlength: 3, maxlength: 60, ...props });
/** Schwaches Passwort beim Anmelden: Nur hier im Browser ist es kurz lesbar, gespeichert wird es verschlüsselt */
export const weakHint = (pw, user) => { if (pw && strength(pw, [user]).level < 2) toast(T`Dein Passwort ist leicht zu erraten. Ändere es unter „Anmeldung“.`); };
/** Neues Passwort zweimal eingeben, mit Anzeige der Stärke. own liefert Namen, die nicht darin stehen sollten */
export function newPassword(own = () => []) {
  const a = pwField('new-password', { minlength: 8, maxlength: 200 }), b = pwField('new-password', { name: 'password2', maxlength: 200 });
  const bar = h('div', { class: 'force', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(() => h('i'))), word = h('b'), tip = h('span'), hint = h('p', { class: 'small soft', 'aria-live': 'polite' }, word, ' ', tip);
  const say = () => {
    const pw = a.input.value, n = pw.length, s = strength(pw, own()), lv = n ? s.level : -1;
    bar.dataset.level = lv; word.textContent = n ? [T`Sehr schwach.`, T`Schwach.`, T`Gut.`, T`Sehr stark.`][lv] : '';
    tip.textContent = !n ? T`Am besten vier Wörter, die nichts miteinander zu tun haben. Mindestens 8 Zeichen.` : n < 8 ? T`Noch ${8 - n} Zeichen` : lv > 2 ? '' : lv > 1 ? T`Mit einem weiteren Wort wird es noch besser.`
      : { eigen: T`Dein Name oder Benutzername gehört nicht ins Passwort.`, reihe: T`Reihen wie 1234 und Wiederholungen machen es kaum sicherer.`, wort: T`Häufige Wörter und Namen werden zuerst ausprobiert.`, datum: T`Jahreszahlen und Geburtstage werden zuerst ausprobiert.` }[s.why] || T`Häng noch ein oder zwei Wörter an.`;
  };
  a.input.addEventListener('input', say); say();
  return {
    el: [h('div', { class: 'f' }, h('label', { class: 'f' }, T`Neues Passwort`, a.el), bar, hint), h('label', { class: 'f' }, T`Passwort wiederholen`, b.el)],
    get: () => { if (a.input.value !== b.input.value) throw new ApiError(0, { error: T`Die beiden Passwörter sind nicht gleich.` }); return a.input.value; },
  };
}

/** Führt eine heikle Änderung aus und fragt bei Bedarf vorher nach Passwort oder Passkey */
export async function sure(fn, hasKey = true) {
  try { return await fn(); } catch (e) { if (!e.data?.confirm) throw e; }
  const ok = await new Promise((done) => {
    let yes = false; const p = pwField('current-password'), pass = (body) => attempt(async (e) => { e?.preventDefault?.(); await api('POST', `${K}/confirm`, await body()); yes = true; d.close(); });
    const d = sheet(T`Kurz bestätigen`, h('p', {}, T`Damit niemand an einem offenen Gerät etwas ändert, bestätige bitte, dass du es bist.`),
      hasKey && canPasskey() && btn(T`Mit Passkey bestätigen`, pass(prove), { ic: 'key', cls: 'main wide' }),
      h('form', { class: 'stack', onsubmit: pass(async () => ({ password: p.input.value })) }, h('label', { class: 'f' }, T`Dein jetziges Passwort`, p.el), btn(T`Bestätigen`, null, { type: 'submit', cls: `wide ${hasKey && canPasskey() ? '' : 'main'}` })));
    d.addEventListener('close', () => done(yes));
  });
  if (!ok) throw new ApiError(0, { error: T`Nichts geändert.` });
  return fn();
}

/** Legt auf diesem Gerät einen Passkey an. Geht nur unter der öffentlichen Adresse. */
export async function createPasskey(hasKey) {
  const r = await sure(async () => {
    const o = await api('POST', `${K}/passkeys/start`);
    const k = await device(() => navigator.credentials.create({ publicKey: {
      challenge: dec(o.challenge), rp: o.rp, user: { ...o.user, id: dec(o.user.id) }, timeout: 120000, attestation: 'none',
      pubKeyCredParams: [-7, -257, -8].map((alg) => ({ type: 'public-key', alg })), excludeCredentials: o.exclude.map((id) => ({ type: 'public-key', id: dec(id) })),
      authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
    } }));
    const x = k.response;
    if (!x.getPublicKey) throw new ApiError(0, { error: T`Dieser Browser ist zu alt für Passkeys. Bitte aktualisiere ihn.` });
    return { id: k.id, clientDataJSON: enc(x.clientDataJSON), authenticatorData: enc(x.getAuthenticatorData()), publicKey: enc(x.getPublicKey()), alg: x.getPublicKeyAlgorithm() };
  }, hasKey);
  await api('POST', `${K}/passkeys`, r); toast(T`Passkey angelegt`);
}

export async function accountView(app, part, ME, logout) {
  let c;
  const again = async () => { c = await api('GET', K); draw(); };
  const act = (fn, done) => attempt(async () => { await sure(fn, c.can && c.passkeys.length > 0); if (done) toast(done); await again(); });
  const server = part === 'server', name = server ? T`Server` : ME.boss ? T`Anmeldung` : T`Mein Konto`;
  const main = shell(app, { groups: homeNav(ME.boss), cur: part, go: (k) => `#/${k}`, title: name, role: ME.boss ? T`Hauptverwaltung` : T`Admin` });
  document.title = name; document.body.classList.remove('travel');

  function rename(p) {
    const n = h('input', { value: p.name, maxlength: 40, required: true });
    const d = sheet(T`Passkey umbenennen`, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); await api('PATCH', `${K}/passkeys/${p.id}`, { name: n.value }); d.close(); await again(); }) }, h('label', { class: 'f' }, T`Name`, n), btn(T`Speichern`, null, { type: 'submit', cls: 'main wide' })));
  }
  const about = h('div', { class: 'panel' });
  api('GET', '/api/ueber').then((a) => fill(about, h('h2', {}, T`Über die Knipsrunde`), h('p', { class: 'small soft' }, T`Version ${a.version}. Kostenlos und quelloffen unter der AGPL-3.0, ohne Gewähr.`), h('p', { class: 'small soft' }, T`Privates Hobbyprojekt, mit Hilfe von KI programmiert (Vibecoding). Es steht keine Firma dahinter.`),
    h('div', { class: 'row' }, h('a', { class: 'btn small', href: '/hilfe#projekt' }, T`Wie es dazu kam`), h('a', { class: 'btn small', href: '/ueber' }, T`Lizenzen`), a.source && h('a', { class: 'btn small', href: a.source, target: '_blank', rel: 'noopener' }, T`Projekt auf GitHub`), a.support && h('a', { class: 'btn small', href: a.support, target: '_blank', rel: 'noopener' }, T`Projekt unterstützen`)))).catch(() => about.remove());
  let refresh = () => {}, reach;
  /* Impressum und Datenschutz */
  const law = h('form', { class: 'panel' });
  api('GET', '/api/rechtliches').then((r) => {
    const imp = h('textarea', { rows: 6, maxlength: 20000 }, r.impressum), dat = h('textarea', { rows: 8, maxlength: 20000 }, r.datenschutz);
    law.addEventListener('submit', attempt(async (e) => { e.preventDefault(); if (/\[[^\]]+\]/.test(imp.value + dat.value)) throw new Error(T`Bitte fülle zuerst alle Angaben in eckigen Klammern aus.`); await api('PUT', `${K}/rechtliches`, { impressum: imp.value, datenschutz: dat.value }); toast(T`Gespeichert`); }));
    fill(law, h('h2', {}, T`Impressum und Datenschutz`), h('p', { class: 'small soft' }, T`Wichtig, wenn die App über das Internet erreichbar ist und nicht nur Familie und Freunde mitmachen. Beides ist für alle Besucher zu sehen. Rein private Feiern brauchen es meist nicht.`), h('a', { class: 'btn', href: '#/einrichtung/recht' }, icon('edit'), T`Mit ein paar Fragen erstellen`),
      h('label', { class: 'f' }, T`Impressum`, imp), h('label', { class: 'f' }, T`Datenschutzhinweise`, dat), btn(T`Speichern`, null, { type: 'submit', cls: 'main' }));
  }).catch(() => law.remove());
  /** Passkeys: auch wer über Home Assistant angemeldet ist, kann hier sein Gerät koppeln */
  function keyPanel() {
    const list = h('div', {}), only = h('div', {}), el = h('div', { class: 'panel', 'data-tour': 'passkey' });
    const paint = () => {
      fill(list, c.passkeys.map((p) => h('div', { class: 'rank' }, icon('key'), h('div', { class: 'grow' }, h('b', {}, p.name), h('p', { class: 'small soft' }, p.used ? T`Zuletzt benutzt: ${dayTime(p.used)} Uhr` : T`Angelegt am ${day(p.created)}`)), iconBtn('edit', T`Umbenennen`, () => rename(p)),
        iconBtn('trash', T`${p.name} löschen`, attempt(async () => { if (await ask(T`Passkey löschen?`, T`„${p.name}“ gilt dann nicht mehr. Lösche ihn danach auch auf dem Gerät selbst.`, T`Löschen`)) await act(() => api('DELETE', `${K}/passkeys/${p.id}`), T`Gelöscht`)(); })))));
      fill(only, c.boss && c.passkeys.length > 0 && h('label', { class: 'switch' }, h('span', {}, T`Über das Internet nur mit Passkey`, h('small', {}, T`Das Passwort gilt dann nur noch im Heimnetz über die IP-Adresse des Servers mit ?lokal=1 am Ende.`)), h('input', { type: 'checkbox', checked: c.only, onchange: async (e) => { const on = e.target.checked; await act(() => api('PUT', `${K}/only`, { on }), T`Gespeichert`)(); e.target.checked = c.only; } })));
    };
    paint(); const pair = c.address && !c.closed && pairDevice(c, paint);
    return fill(el, h('h2', {}, c.boss ? T`Passkey für die Hauptverwaltung` : T`Passkeys`), h('p', { class: 'small soft' }, T`Anmelden mit Gesicht, Fingerabdruck oder Geräte-PIN, ganz ohne Passwort. Ein Passkey lässt sich nicht erraten und nicht abfischen.`),
      c.ha && h('p', { class: 'small soft' }, T`In Home Assistant bist du schon angemeldet. Mit einem Passkey öffnest du die Verwaltung auch direkt auf diesem Gerät und unterwegs.`), list,
      pair ? [h('h3', {}, T`Dieses Gerät koppeln`), pair.here, h('h3', {}, T`Handy oder anderes Gerät koppeln`), pair.phone, managers(false)]
        : c.address ? h('p', { class: 'note small' }, T`Die Verwaltung ist über die Internetadresse gerade geschlossen. Ein Passkey gilt nur dort.`, ' ', c.boss && h('a', { href: '#/server' }, T`Zugang öffnen`))
          : h('div', { class: 'note stack small', style: 'gap:8px' }, h('p', {}, T`Passkeys brauchen eine öffentliche https-Adresse. Ist sie eingerichtet, koppelst du hier mit einem Tipp dieses Gerät.`), c.boss && h('a', { class: 'btn small', href: '#/server' }, icon('globe'), T`Adresse einrichten`)), only);
  }
  function draw() {
    const user = userField({ value: c.user, required: !c.boss, maxlength: 200 }), pw = newPassword(() => [c.user, c.name]), others = c.devices.length - 1;
    fill(main, h('div', { class: 'cols' }, h('div', { class: 'stack' },
      h('form', { class: 'panel', onsubmit: (e) => { e.preventDefault(); act(() => api('PUT', `${K}/user`, { user: user.value }), T`Gespeichert`)(); } }, h('h2', {}, T`Benutzername`), h('p', { class: 'small soft' }, c.user ? c.user.includes('@') ? T`Deine bisherige E-Mail-Adresse gilt weiter als Benutzername. Du kannst sie hier durch einen kürzeren Namen ersetzen.` : c.boss ? T`Beim Anmelden brauchst du Benutzername und Passwort.` : T`Damit meldest du dich an.` : T`Zurzeit genügt das Passwort. Mit Benutzername muss ein Fremder beides kennen.`),
        h('label', { class: 'f' }, T`Benutzername`, h('small', {}, T`Groß- und Kleinschreibung ist egal.`), user), btn(T`Speichern`, null, { type: 'submit' })),
      h('div', { class: 'panel' }, h('h2', {}, T`Sprache`), langPick('f', T`Gilt für dieses Gerät. Die Verwaltung gibt es auf Deutsch und Englisch, Gästeseiten, Hilfe und Touren in allen Sprachen.`)),
      c.fixed ? h('div', { class: 'panel', 'data-tour': 'passwort' }, h('h2', {}, T`Passwort`), h('p', { class: 'soft' }, T`Das Passwort steht in der Compose-Datei und lässt sich nur dort ändern.`))
        : h('form', { class: 'panel', 'data-tour': 'passwort', onsubmit: (e) => { e.preventDefault(); act(async () => { await api('PUT', `${K}/password`, { password: pw.get() }); }, T`Passwort geändert. Alle anderen Geräte sind abgemeldet.`)(); } }, h('h2', {}, c.pw ? T`Passwort ändern` : T`Passwort festlegen`), h('input', { type: 'text', value: c.user || 'admin', autocomplete: 'username', hidden: true }), pw.el, btn(c.pw ? T`Passwort ändern` : T`Passwort festlegen`, null, { type: 'submit' }),
          !c.boss ? h('p', { class: 'small soft' }, T`Falls du es einmal vergisst, schickt dir die Hauptverwaltung einen Link für ein neues.`) : h('details', {}, h('summary', {}, T`Falls du es einmal vergisst`), h('p', { class: 'small soft', style: 'padding-top:8px' }, T`Lege im Datenordner der Knipsrunde eine Textdatei namens neues-passwort.txt an, in der nur dein neues Passwort steht. Melde dich dann damit an. Die Datei verschwindet von selbst, der Benutzername wird dabei entfernt.`)))),
    h('div', { class: 'stack' }, c.ha && h('div', { class: 'panel' }, h('h2', {}, T`Über Home Assistant angemeldet`), h('p', { class: 'soft' }, T`Alle Admins von Home Assistant sind hier Hauptverwaltung. Benutzer ohne Adminrechte kommen nicht hinein.`), h('p', { class: 'small soft' }, c.pw ? T`Zusätzlich kannst du dich ohne Home Assistant mit Passwort anmelden.` : T`Ein Passwort brauchst du nur, wenn du die Verwaltung auch ohne Home Assistant öffnen willst, zum Beispiel direkt aus der Gäste-App.`)),
      keyPanel(),
      c.devices.length > 0 && h('div', { class: 'panel' }, h('h2', {}, T`Angemeldete Geräte`), h('div', {}, c.devices.map((d) => h('div', { class: 'rank' }, h('div', { class: 'grow' }, h('b', {}, d.agent || T`Unbekanntes Gerät`), h('p', { class: 'small soft' }, d.me ? T`Dieses Gerät` : d.seen ? T`Zuletzt aktiv: ${dayTime(d.seen)} Uhr` : T`Vor dem Update angemeldet`)),
        !d.me && btn(T`Abmelden`, act(() => api('DELETE', `${K}/devices/${d.id}`), T`Abgemeldet`), { cls: 'small' })))),
      h('div', { class: 'row' }, others > 0 && btn(T`Alle anderen abmelden`, act(() => api('DELETE', `${K}/devices/andere`), T`Abgemeldet`)), !c.ha && btn(T`Hier abmelden`, logout, { cls: 'danger' }))))));
  }
  if (server) {
    c = await api('GET', K);
    const state = h('div', { class: 'panel' }), diag = h('div', { class: 'panel' }), topo = devicePanel();
    reach = reachPanel(c, () => refresh()); const out = reach.el;
    fill(main, topo.el, h('div', { class: 'cols' }, h('div', { class: 'stack' }, state, out), h('div', { class: 'stack' }, diag, law, about)));
    const gb = (n) => (n / 1024 ** 3).toLocaleString(undefined, { maximumFractionDigits: n < 1024 ** 3 * 10 ? 1 : 0 });
    const showDiag = attempt(async () => {
      const x = await api('GET', '/api/admin/server/diagnose'), shown = x.liste.slice(0, 15);
      fill(diag, h('h2', {}, T`Protokoll und Diagnose`), h('p', { class: 'small soft' }, T`Gezählt wird seit dem Update auf Version ${x.version}, höchstens sieben Tage.`, ' ', T`Server: ${x.machine.prozessor}. Das Protokoll enthält keine Namen, Bilder oder Zugänge und bleibt auf deinem Server.`),
        h('p', {}, x.fehler + x.langsam ? T`Fehler: ${x.fehler}, langsame Anfragen: ${x.langsam}` : T`Alles unauffällig`), x.fotos > 0 && h('p', { class: 'small soft' }, T`${x.fotos} Fotos vorbereitet, im Schnitt ${(x.fotoMs / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} Sekunden je Foto`),
        shown.length > 0 && h('details', {}, h('summary', {}, T`Auffälliges ansehen`), h('div', { style: 'padding-top:10px' }, issues(shown))),
        h('a', { class: 'btn small', href: '/api/admin/server/diagnose.txt', download: '' }, icon('download'), T`Diagnose herunterladen`));
    });
    const line = (ic, n, v, act) => h('div', { class: 'rank' }, icon(ic), h('div', { class: 'grow' }, h('b', {}, n), h('p', { class: 'small soft link' }, v)), act);
    refresh = attempt(async () => {
      const s = await api('GET', '/api/admin/server'), printer = attempt(async () => { const [p, { printerSheet }] = await Promise.all([api('GET', '/api/admin/drucker'), import('./fotobox.js')]); printerSheet(p.config, p.status, refresh); });
      fill(state, h('h2', {}, T`Auf einen Blick`), h('div', {}, line('images', T`Bilder und Videos`, T`${gb(s.used)} GB in ${plural(s.events, T`Veranstaltung`, T`Veranstaltungen`)}`), h('div', { class: 'rank' }, icon('server'), h('div', { class: 'grow' }, h('b', {}, T`Speicherplatz`), h('p', { class: 'small soft' }, T`${gb(s.free)} von ${gb(s.total)} GB frei`), h('div', { class: 'meter' }, h('i', { style: `width:${Math.round((1 - s.free / s.total) * 100)}%` })))),
        line('globe', T`Adresse für Gäste`, s.address || (s.soon ? T`${s.soon}, wird gerade freigeschaltet` : T`Nur im Heimnetz`), btn(s.address ? T`Ändern` : s.soon ? T`Anzeigen` : T`Einrichten`, () => { out.scrollIntoView({ behavior: 'smooth', block: 'center' }); $('button, input', out)?.focus({ preventScroll: true }); }, { cls: 'small' })),
        line('printer', T`Fotodrucker`, s.printer ? T`Eingerichtet` : T`Noch keiner eingerichtet`, btn(s.printer ? T`Ändern` : T`Einrichten`, printer, { cls: 'small' })),
        line('tv', T`Raspberry Pi 5`, T`Als Anzeige am Bildschirm oder als eigener Server`, btn(T`Einrichten`, async () => (await import('./raspi.js')).piSheet(s.address), { cls: 'small' })),
        line('check', T`Einrichtungs-Assistent`, T`Führt dich durch Name, Zugang, Passkeys, Schutz und Rechtliches.`, h('a', { class: 'btn small', href: '#/einrichtung', 'data-tour': 'assistent' }, T`Öffnen`))));
    });
    await Promise.all([refresh(), showDiag(), attempt(topo.load)(), reach.load().catch((e) => { fill(out, h('h2', {}, T`Von unterwegs erreichbar`), h('p', { class: 'note' }, e.message)); })]);
    return;
  }
  await again();
}

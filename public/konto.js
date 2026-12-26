// Verwaltung: Anmeldung und Konto (E-Mail, Passwort, Passkeys, Geräte)
import { homeNav, shell } from './rahmen.js';
import { T } from './i18n.js';
import { api, ApiError, ask, attempt, btn, copy, day, dayTime, fill, h, icon, iconBtn, plural, sheet, toast } from './common.js';
import { IMPRINT, PRIVACY } from './vorlagen-recht.js';

const A = '/api/admin', K = `${A}/konto`;
const enc = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const canPasskey = () => Boolean(window.isSecureContext && window.PublicKeyCredential && navigator.credentials);

/** Abbruch am Gerät ist kein Fehler, den man erklären muss */
const device = async (fn) => {
  try { return await fn(); } catch (e) {
    if (e.name === 'InvalidStateError') throw new ApiError(0, { error: T`Auf diesem Gerät gibt es schon einen Passkey für die Knipsrunde.` });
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
/** Neues Passwort zweimal eingeben, mit Hinweis zur Länge */
export function newPassword() {
  const a = pwField('new-password', { minlength: 8, maxlength: 200 }), b = pwField('new-password', { name: 'password2', maxlength: 200 });
  const hint = h('p', { class: 'small soft', 'aria-live': 'polite' });
  const say = () => { const n = a.input.value.length; hint.textContent = n > 0 && n < 8 ? T`Noch ${8 - n} Zeichen` : n >= 8 && n < 12 ? T`Reicht aus. Ab 12 Zeichen ist es deutlich sicherer.` : n >= 12 ? T`Gute Länge.` : T`Mindestens 8 Zeichen, am besten ein ganzer Satz.`; };
  a.input.addEventListener('input', say); say();
  return {
    el: [h('div', { class: 'f' }, h('label', { class: 'f' }, T`Neues Passwort`, a.el), hint), h('label', { class: 'f' }, T`Passwort wiederholen`, b.el)],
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

export async function accountView(app, part, ME, logout) {
  let c;
  const again = async () => { c = await api('GET', K); draw(); };
  const act = (fn, done) => attempt(async () => { await sure(fn, c.can && c.passkeys.length > 0); if (done) toast(done); await again(); });
  const server = part === 'server', name = server ? T`Server` : ME.boss ? T`Anmeldung` : T`Mein Konto`;
  const main = shell(app, { groups: homeNav(ME.boss), cur: part, go: (k) => `#/${k}`, title: name, role: ME.boss ? T`Hauptverwaltung` : T`Admin` });
  document.title = name;

  async function addKey() {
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
    }, c.can && c.passkeys.length > 0);
    await api('POST', `${K}/passkeys`, r); toast(T`Passkey angelegt`); await again();
  }
  function rename(p) {
    const n = h('input', { value: p.name, maxlength: 40, required: true });
    const d = sheet(T`Passkey umbenennen`, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); await api('PATCH', `${K}/passkeys/${p.id}`, { name: n.value }); d.close(); await again(); }) }, h('label', { class: 'f' }, T`Name`, n), btn(T`Speichern`, null, { type: 'submit', cls: 'main wide' })));
  }
  const about = h('div', { class: 'panel' });
  api('GET', '/api/ueber').then((a) => fill(about, h('h2', {}, T`Über die Knipsrunde`), h('p', { class: 'small soft' }, T`Version ${a.version}. Kostenlos und quelloffen unter der AGPL-3.0, ohne Gewähr.`),
    h('div', { class: 'row' }, h('a', { class: 'btn small', href: '/ueber' }, T`Lizenzen`), a.source && h('a', { class: 'btn small', href: a.source, target: '_blank', rel: 'noopener' }, T`Quellcode`), a.support && h('a', { class: 'btn small', href: a.support, target: '_blank', rel: 'noopener' }, T`Projekt unterstützen`)))).catch(() => about.remove());
  /* Von unterwegs erreichbar: ein Knopf, dann höchstens zwei Bestätigungen bei Tailscale */
  const out = h('div', { class: 'panel', 'aria-live': 'polite' });
  let seen = '';
  const outside = async () => {
    const a = await api('GET', `${K}/aussen`), sig = JSON.stringify(a);
    if (sig !== seen) { seen = sig; showOut(a); }
    if (a.on && out.isConnected) setTimeout(() => outside().catch(() => {}), a.step === 'an' ? 30000 : 2000);
  };
  const flip = (body) => attempt(async () => { await sure(() => api('POST', `${K}/aussen`, body), c.can && c.passkeys.length > 0); seen = ''; await outside(); });
  function showOut(a) {
    const title = h('h2', {}, T`Von unterwegs erreichbar`), ext = (href, text) => h('a', { class: 'btn main', href, target: '_blank', rel: 'noopener' }, text), wait = (t) => h('div', { class: 'row' }, h('span', { class: 'spin', 'aria-hidden': 'true' }), h('p', { class: 'grow' }, t));
    if (a.fixed) return fill(out, title, h('p', {}, T`Eingerichtet über eine eigene Adresse:`), h('p', { class: 'link' }, c.address || ''));
    if (!a.available) return fill(out, title, h('p', {}, T`Dafür braucht die App eine https-Adresse. Mit dem fertigen Docker-Image oder in Home Assistant richtest du sie hier mit einem Knopf ein.`), h('p', { class: 'small soft' }, T`Mit eigener Domain oder eigenem Tunnel: die Adresse als PUBLIC_URL eintragen und neu starten.`));
    const off = btn(T`Ausschalten`, flip({ on: false }), { cls: 'small' }), step = (n, t) => h('p', {}, h('b', {}, T`Schritt ${n} von 2: `), t);
    fill(out, title, a.step === 'aus' ? [
      h('p', {}, T`Damit Gäste auch ohne dein WLAN mitmachen und die Bilder später ansehen können. Du brauchst nur ein kostenloses Konto bei Tailscale, keine eigene Domain und keine Änderung am Router.`),
      h('p', { class: 'small soft' }, T`Verschlüsselt bis zu deinem Server. Freigegeben wird nur die Knipsrunde, nichts anderes in deinem Netz.`, ' ', T`Für private Feiern ist das kostenlos. Gäste brauchen kein Konto bei Tailscale.`),
      btn(T`Einschalten`, flip({ on: true }), { ic: 'globe', cls: 'main' }), a.known && btn(T`Verbindung zu Tailscale ganz löschen`, flip({ on: false, forget: true }), { cls: 'small' })]
      : a.step === 'anmelden' ? [step(1, T`Melde dich bei Tailscale an oder lege dort ein kostenloses Konto an. Danach auf „Connect“ tippen.`), ext(a.link, T`Bei Tailscale anmelden`), h('p', { class: 'small soft' }, T`Hier geht es von selbst weiter.`), off]
      : a.step === 'freigeben' ? [step(2, T`Erlaube Tailscale, diese eine App im Internet erreichbar zu machen.`), ext(a.link, T`Bei Tailscale erlauben`), h('p', { class: 'small soft' }, T`Hier geht es von selbst weiter.`), off]
      : a.step === 'warten' ? [h('p', {}, T`Der Verwalter deines Tailscale-Netzes muss diesem Gerät noch zustimmen.`), ext(a.link, T`Tailscale öffnen`), off]
      : a.step === 'pruefen' ? [wait(T`Die Adresse wird eingerichtet. Beim ersten Mal kann das zehn Minuten dauern.`), h('p', { class: 'link small' }, a.url), off]
      : a.step === 'an' ? [h('p', {}, h('b', {}, T`Läuft.`), T` QR-Codes und Links zeigen ab jetzt auf diese Adresse:`), h('p', { class: 'link' }, a.url), h('div', { class: 'row' }, btn(T`Kopieren`, () => copy(a.url), { ic: 'copy', cls: 'small' }), h('a', { class: 'btn small', href: `${a.url}/admin` }, T`Dort öffnen`), off),
        !c.only && h('p', { class: 'note small' }, T`Tipp: Öffne die Verwaltung einmal unter dieser Adresse und lege einen Passkey an. Das ist sicherer als ein Passwort.`),
        a.expiry && h('p', { class: 'note small' }, T`Tailscale trennt die Verbindung am ${day(a.expiry)}. Schalte dort beim Gerät „knipsrunde“ einmal „Disable key expiry“ ein, dann bleibt sie bestehen.`, ' ', h('a', { href: 'https://login.tailscale.com/admin/machines', target: '_blank', rel: 'noopener' }, T`Tailscale öffnen`))]
      : a.step === 'fehler' ? [h('p', { class: 'note' }, T`Tailscale startet nicht. Schalte es aus und wieder ein. Hilft das nicht, starte die App neu.`), off]
      : [wait(T`Einen Moment, die Verbindung wird vorbereitet.`), off]);
  }
  if (server) setTimeout(() => outside().catch(() => out.remove()));

  /* Impressum und Datenschutz */
  const law = h('form', { class: 'panel' });
  api('GET', '/api/rechtliches').then((r) => {
    const imp = h('textarea', { rows: 6, maxlength: 20000 }, r.impressum), dat = h('textarea', { rows: 8, maxlength: 20000 }, r.datenschutz);
    law.addEventListener('submit', attempt(async (e) => { e.preventDefault(); if (/\[[^\]]+\]/.test(imp.value + dat.value)) throw new Error(T`Bitte fülle zuerst alle Angaben in eckigen Klammern aus.`); await api('PUT', `${K}/rechtliches`, { impressum: imp.value, datenschutz: dat.value }); toast(T`Gespeichert`); }));
    const put = (el, text) => () => { if (!el.value.trim()) el.value = text; else toast(T`Das Feld ist schon ausgefüllt.`, true); };
    fill(law, h('h2', {}, T`Impressum und Datenschutz`), h('p', { class: 'small soft' }, T`Wichtig, wenn die App über das Internet erreichbar ist und nicht nur Familie und Freunde mitmachen. Beides ist für alle Besucher zu sehen. Die Vorlagen sind eine Hilfe, keine Rechtsberatung.`),
      h('label', { class: 'f' }, T`Impressum`, imp), btn(T`Vorlage einfügen`, put(imp, IMPRINT), { cls: 'small' }), h('label', { class: 'f' }, T`Datenschutzhinweise`, dat), btn(T`Vorlage einfügen`, put(dat, PRIVACY), { cls: 'small' }), btn(T`Speichern`, null, { type: 'submit', cls: 'main' }));
  }).catch(() => law.remove());
  function draw() {
    const mail = h('input', { type: 'email', required: !c.boss, value: c.email, autocomplete: 'username', maxlength: 200, inputmode: 'email' }), pw = newPassword(), others = c.devices.length - 1;
    fill(main, h('div', { class: 'cols' }, h('div', { class: 'stack' },
      h('form', { class: 'panel', onsubmit: (e) => { e.preventDefault(); act(() => api('PUT', `${K}/email`, { email: mail.value }), T`Gespeichert`)(); } }, h('h2', {}, T`E-Mail als Login`), h('p', { class: 'small soft' }, c.email ? c.boss ? T`Beim Anmelden brauchst du E-Mail und Passwort.` : T`Damit meldest du dich an.` : T`Zurzeit genügt das Passwort. Mit E-Mail muss ein Fremder beides kennen.`),
        h('label', { class: 'f' }, T`E-Mail-Adresse`, h('small', {}, T`Dient nur zum Anmelden. Die Knipsrunde verschickt keine E-Mails.`), mail), btn(T`Speichern`, null, { type: 'submit' })),
      c.fixed ? h('div', { class: 'panel' }, h('h2', {}, T`Passwort`), h('p', { class: 'soft' }, T`Das Passwort steht in der Compose-Datei und lässt sich nur dort ändern.`))
        : h('form', { class: 'panel', onsubmit: (e) => { e.preventDefault(); act(async () => { await api('PUT', `${K}/password`, { password: pw.get() }); }, T`Passwort geändert. Alle anderen Geräte sind abgemeldet.`)(); } }, h('h2', {}, c.pw ? T`Passwort ändern` : T`Passwort festlegen`), h('input', { type: 'text', value: c.email || 'admin', autocomplete: 'username', hidden: true }), pw.el, btn(c.pw ? T`Passwort ändern` : T`Passwort festlegen`, null, { type: 'submit' }),
          !c.boss ? h('p', { class: 'small soft' }, T`Falls du es einmal vergisst, schickt dir die Hauptverwaltung einen Link für ein neues.`) : h('details', {}, h('summary', {}, T`Falls du es einmal vergisst`), h('p', { class: 'small soft', style: 'padding-top:8px' }, T`Lege im Datenordner der Knipsrunde eine Textdatei namens neues-passwort.txt an, in der nur dein neues Passwort steht. Melde dich dann damit an. Die Datei verschwindet von selbst, die E-Mail wird dabei entfernt.`)))),
    h('div', { class: 'stack' }, c.ha && h('div', { class: 'panel' }, h('h2', {}, T`Über Home Assistant angemeldet`), h('p', { class: 'soft' }, T`Alle Admins von Home Assistant sind hier Hauptverwaltung. Benutzer ohne Adminrechte kommen nicht hinein.`), h('p', { class: 'small soft' }, c.pw ? T`Zusätzlich kannst du dich ohne Home Assistant mit Passwort anmelden.` : T`Ein Passwort brauchst du nur, wenn du die Verwaltung auch ohne Home Assistant öffnen willst, zum Beispiel direkt aus der Gäste-App.`)),
      !c.ha && h('div', { class: 'panel' }, h('h2', {}, T`Passkeys`), h('p', { class: 'small soft' }, T`Anmelden mit Gesicht, Fingerabdruck oder Geräte-PIN, ganz ohne Passwort. Ein Passkey lässt sich nicht erraten und nicht abfischen.`),
        c.passkeys.length > 0 && h('div', {}, c.passkeys.map((p) => h('div', { class: 'rank' }, icon('key'), h('div', { class: 'grow' }, h('b', {}, p.name), h('p', { class: 'small soft' }, p.used ? T`Zuletzt benutzt: ${dayTime(p.used)} Uhr` : T`Angelegt am ${day(p.created)}`)), iconBtn('edit', T`Umbenennen`, () => rename(p)),
          iconBtn('trash', T`${p.name} löschen`, attempt(async () => { if (await ask(T`Passkey löschen?`, T`„${p.name}“ gilt dann nicht mehr. Lösche ihn danach auch auf dem Gerät selbst.`, T`Löschen`)) await act(() => api('DELETE', `${K}/passkeys/${p.id}`), T`Gelöscht`)(); }))))),
        c.can && canPasskey() ? btn(c.passkeys.length ? T`Weiteren Passkey anlegen` : T`Passkey anlegen`, attempt(addKey), { ic: 'plus', cls: 'main' }) : h('p', { class: 'note small' }, c.address ? T`Passkeys gehen nur über die öffentliche Adresse: ${c.address}/admin` : T`Passkeys brauchen eine öffentliche https-Adresse.`),
        c.boss && c.passkeys.length > 0 && h('label', { class: 'switch' }, h('span', {}, T`Über das Internet nur mit Passkey`, h('small', {}, T`Das Passwort gilt dann nur noch im Heimnetz über die IP-Adresse des Servers mit ?lokal=1 am Ende.`)), h('input', { type: 'checkbox', checked: c.only, onchange: async (e) => { const on = e.target.checked; await act(() => api('PUT', `${K}/only`, { on }), T`Gespeichert`)(); e.target.checked = c.only; } }))),
      c.devices.length > 0 && h('div', { class: 'panel' }, h('h2', {}, T`Angemeldete Geräte`), h('div', {}, c.devices.map((d) => h('div', { class: 'rank' }, h('div', { class: 'grow' }, h('b', {}, d.agent || T`Unbekanntes Gerät`), h('p', { class: 'small soft' }, d.me ? T`Dieses Gerät` : d.seen ? T`Zuletzt aktiv: ${dayTime(d.seen)} Uhr` : T`Vor dem Update angemeldet`)),
        !d.me && btn(T`Abmelden`, act(() => api('DELETE', `${K}/devices/${d.id}`), T`Abgemeldet`), { cls: 'small' })))),
      h('div', { class: 'row' }, others > 0 && btn(T`Alle anderen abmelden`, act(() => api('DELETE', `${K}/devices/andere`), T`Abgemeldet`)), !c.ha && btn(T`Hier abmelden`, logout, { cls: 'danger' }))))));
  }
  if (server) {
    c = await api('GET', K);
    const state = h('div', { class: 'panel' });
    fill(main, h('div', { class: 'cols' }, h('div', { class: 'stack' }, state, out), h('div', { class: 'stack' }, law, about)));
    const gb = (n) => (n / 1024 ** 3).toLocaleString(undefined, { maximumFractionDigits: n < 1024 ** 3 * 10 ? 1 : 0 }), s = await api('GET', '/api/admin/server');
    const line = (ic, n, v) => h('div', { class: 'rank' }, icon(ic), h('div', { class: 'grow' }, h('b', {}, n), h('p', { class: 'small soft link' }, v)));
    fill(state, h('h2', {}, T`Auf einen Blick`), h('div', {}, line('images', T`Bilder und Videos`, T`${gb(s.used)} GB in ${plural(s.events, T`Veranstaltung`, T`Veranstaltungen`)}`), h('div', { class: 'rank' }, icon('server'), h('div', { class: 'grow' }, h('b', {}, T`Speicherplatz`), h('p', { class: 'small soft' }, T`${gb(s.free)} von ${gb(s.total)} GB frei`), h('div', { class: 'meter' }, h('i', { style: `width:${Math.round((1 - s.free / s.total) * 100)}%` })))), line('globe', T`Adresse für Gäste`, s.address || T`Nur im Heimnetz`), line('printer', T`Fotodrucker`, s.printer ? T`Eingerichtet` : T`Einrichten kannst du ihn in einer Veranstaltung unter „Fotobox“.`)));
    return;
  }
  await again();
}

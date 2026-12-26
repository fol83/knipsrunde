// Verwaltung: Anmeldung und Konto (E-Mail, Passwort, Passkeys, Geräte)
import { homeNav, shell } from './rahmen.js';
import { printerSheet } from './fotobox.js';
import { T } from './i18n.js';
import { $, inHa, api, ApiError, ask, attempt, btn, copy, day, dayTime, fill, h, icon, iconBtn, plural, sheet, toast } from './common.js';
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

let WAY = inHa ? 'hacf' : 'cloudflare';
const hostOf = (raw, example) => raw.trim().replace(/^[a-z]+:\/\//i, '').replace(/[/:].*$/, '').toLowerCase().replace(/[^a-z0-9.-]/g, '') || example;
/** Docker-Projekt mit Caddy: holt das Zertifikat selbst und erneuert es */
const caddyFile = (raw, target) => `services:\n  knipsrunde-https:\n    image: caddy:2\n    container_name: knipsrunde-https\n    restart: unless-stopped\n    command: caddy reverse-proxy --from ${hostOf(raw, 'name.duckdns.org')} --to ${target.replace(/^http:\/\//, '')}\n    ports:\n      - "8443:443"\n    volumes:\n      - knipsrunde-https:/data\nvolumes:\n  knipsrunde-https:\n`;
/** Eintrag für die Cloudflared-App in Home Assistant */
const cfHosts = (raw, target) => `- hostname: ${hostOf(raw, 'knipsrunde.deine-domain.de')}\n  service: ${target}\n`;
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
  let refresh = () => {};
  /* Von unterwegs erreichbar: ein Knopf, dann höchstens zwei Bestätigungen bei Tailscale */
  const out = h('div', { class: 'panel', 'aria-live': 'polite' });
  let seen = '';
  const outside = async () => {
    const a = await api('GET', `${K}/aussen`), sig = JSON.stringify(a);
    if (sig !== seen) { if (seen && a.step !== JSON.parse(seen).step) refresh(); seen = sig; showOut(a); }
    if (a.on && out.isConnected) setTimeout(() => outside().catch(() => {}), a.step === 'an' ? 30000 : 2000);
  };
  const flip = (body) => attempt(async () => { await sure(() => api('POST', `${K}/aussen`, body), c.can && c.passkeys.length > 0); seen = ''; await outside(); });
  function showOut(a) {
    const title = h('h2', {}, T`Von unterwegs erreichbar`), ext = (href, text) => h('a', { class: 'btn main', href, target: '_blank', rel: 'noopener' }, text), wait = (t) => h('div', { class: 'row' }, h('span', { class: 'spin', 'aria-hidden': 'true' }), h('p', { class: 'grow' }, t));
    // Eigene Domain oder eigener Tunnel
    const direct = document.querySelector('meta[name=direkt]')?.content || '', target = /^http:/.test(direct) ? direct : `http://${/^[\d.]+$/.test(location.hostname) && !c.ha ? location.hostname : T`<IP-des-Servers>`}:${location.port && !c.ha ? location.port : '8430'}`;
    const own = () => {
      const u = h('input', { type: 'text', inputmode: 'url', required: true, maxlength: 200, value: a.fixed ? c.address || '' : '', placeholder: 'https://knipsrunde.example.org', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), err = h('p', { class: 'note small', role: 'alert', hidden: true }), any = h('div', {});
      const b = btn(T`Prüfen und speichern`, null, { type: 'submit', cls: 'main' });
      const put = async (force) => { b.disabled = true; err.hidden = true; fill(any); try { const r = await sure(() => api('PUT', `${K}/adresse`, { url: u.value, force }), c.can && c.passkeys.length > 0); c.address = r.address; toast(T`Gespeichert. QR-Codes und Links zeigen jetzt auf diese Adresse.`); seen = ''; await outside(); refresh(); } catch (e) { err.textContent = e.message; err.hidden = false; if (e.data?.force) fill(any, btn(T`Trotzdem speichern`, () => put(true), { cls: 'small' })); } b.disabled = false; };
      const li = (...x) => h('li', {}, ...x), goal = () => h('b', { class: 'link' }, target), last = () => li(T`Trage die Adresse unten ein. Die App prüft, ob sie dort wirklich antwortet.`), guide = h('div', { class: 'stack', style: 'gap:10px' });
      const port = () => h('p', { class: 'note small' }, T`Dafür braucht dein Anschluss eine eigene öffentliche IPv4-Adresse. Fehlt sie (oft bei Glasfaser und Kabel), klappt die Portfreigabe nicht. Nimm dann Tailscale oder Cloudflare.`);
      // Vorlage, die den Namen aus dem Feld unten übernimmt
      const sample = (make) => { const text = () => make(u.value, target), pre = h('pre', { class: 'code' }, text()); u.addEventListener('input', () => { pre.textContent = text(); }); return [pre, btn(T`Vorlage kopieren`, () => copy(text()), { ic: 'copy', cls: 'small' })]; };
      const nabu = () => h('p', { class: 'small soft' }, T`Home Assistant Cloud (Nabu Casa) reicht für Gäste nicht, denn sie bräuchten einen Zugang zu deinem Smart Home.`);
      const WAYS = {
        cloudflare: [T`Cloudflare-Tunnel`, () => [h('p', { class: 'small soft' }, T`Eigene Domain bei Cloudflare nötig, keine Änderung am Router.`), h('ol', { class: 'steps small' }, li(T`Im Tunnel bei Cloudflare eine veröffentlichte Anwendung anlegen, zum Beispiel knipsrunde.deine-domain.de.`), li(T`Als Ziel eintragen: `, goal()), last())]],
        hacf: [T`Home Assistant mit Cloudflared-App`, () => [h('p', { class: 'small soft' }, T`Eigene Domain bei Cloudflare nötig, keine Änderung am Router. Geht auch, wenn die Knipsrunde auf einem anderen Gerät läuft.`), h('ol', { class: 'steps small' }, li(T`Die App „Cloudflared“ in Home Assistant installieren und nach ihrer Anleitung mit Cloudflare verbinden. Läuft sie schon, geht es gleich mit Schritt 2 weiter.`), li(T`Den gewünschten Namen unten eintragen. In der Konfiguration von Cloudflared unter „additional_hosts“ dann diesen Eintrag ergänzen und die App neu starten. Einen vorhandenen DNS-Eintrag mit demselben Namen überschreibt sie.`, sample(cfHosts)), li(T`Nutzt Cloudflared einen Tunnel-Token, trägst du Name und Ziel stattdessen bei Cloudflare ein.`), last()), nabu()]],
        hanpm: [T`Home Assistant mit Nginx Proxy Manager`, () => [h('p', { class: 'small soft' }, T`Ohne eigene Domain möglich, zum Beispiel mit der App „Duck DNS“.`), h('ol', { class: 'steps small' }, li(T`Einen Namen einrichten, der immer auf deinen Anschluss zeigt, zum Beispiel mit der App „Duck DNS“.`), li(T`Die App „Nginx Proxy Manager“ installieren und im Router die Ports 80 und 443 an Home Assistant weiterleiten.`), li(T`Dort einen „Proxy Host“ mit diesem Namen anlegen, Ziel: `, goal()), li(T`Im Reiter „SSL“ ein neues Zertifikat anfordern und „Force SSL“ einschalten.`), last()), port(), nabu()]],
        synology: [T`Synology-NAS`, () => [h('p', { class: 'small soft' }, T`Mit kostenloser Adresse von Synology. QuickConnect reicht dafür nicht aus.`), h('ol', { class: 'steps small' }, li(T`Systemsteuerung, Externer Zugriff, DDNS: eine Adresse wie name.synology.me anlegen und das Zertifikat von Let’s Encrypt gleich mit anfordern.`), li(T`Systemsteuerung, Anmeldeportal, Erweitert, Reverse Proxy: Quelle https, name.synology.me, Port 443. Ziel: `, goal()), li(T`Im Router nur Port 443 an das NAS weiterleiten.`), last()), port()]],
        caddy: [T`UGREEN, Raspberry Pi oder anderer Server`, () => [h('p', { class: 'small soft' }, T`Ein kleiner zweiter Container kümmert sich um https und das Zertifikat. UGREENlink reicht dafür nicht aus.`), h('ol', { class: 'steps small' }, li(T`Einen Namen besorgen, der immer auf deinen Anschluss zeigt: DDNS im Router (bei der FRITZ!Box die MyFRITZ!-Adresse), im NAS oder kostenlos bei DuckDNS.`), li(T`Den Namen unten eintragen. Er erscheint dann in dieser Vorlage. Lege damit ein weiteres Docker-Projekt an.`, sample(caddyFile)), li(T`Im Router Port 443 von außen an Port 8443 dieses Geräts weiterleiten.`), li(T`Eine Minute warten, dann unten prüfen und speichern.`)), port()]],
        proxy: [T`Ich habe schon einen Reverse Proxy`, () => h('ol', { class: 'steps small' }, li(T`Neue Adresse anlegen, Ziel: `, goal()), li(T`Der Proxy muss Host und X-Forwarded-Proto weitergeben und Uploads bis 10 MB erlauben.`), last())],
      };
      const way = h('select', { onchange: () => { WAY = way.value; fill(guide, WAYS[WAY][1]()); } }, Object.entries(WAYS).map(([k, [n]]) => h('option', { value: k, selected: k === WAY }, n))); fill(guide, WAYS[WAY][1]());
      return h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); put(); } }, h('label', { class: 'f' }, T`Womit?`, way), guide, h('label', { class: 'f' }, T`Öffentliche Adresse`, u), err, any, b);
    };
    if (a.fixed) return fill(out, title, h('p', {}, h('b', {}, T`Läuft.`), T` Eigene Adresse:`), h('p', { class: 'link' }, c.address || ''), a.locked ? h('p', { class: 'small soft' }, T`Sie steht in der Compose-Datei oder in Home Assistant und lässt sich nur dort ändern.`)
      : [h('details', {}, h('summary', {}, T`Adresse ändern`), h('div', { style: 'padding-top:12px' }, own())), btn(T`Adresse entfernen`, attempt(async () => { if (!await ask(T`Adresse entfernen?`, T`Schon verteilte Links und QR-Codes mit dieser Adresse funktionieren weiter, solange dein Tunnel läuft. Neue zeigen ins Heimnetz.`, T`Entfernen`)) return; await sure(() => api('PUT', `${K}/adresse`, { url: '' }), c.can && c.passkeys.length > 0); c.address = null; seen = ''; await outside(); refresh(); }), { cls: 'small' })]);
    const domain = (open) => h('details', { open }, h('summary', {}, T`Andere Wege: Cloudflare, Home Assistant, Synology, UGREEN, Raspberry Pi, eigener Proxy`), h('div', { style: 'padding-top:12px' }, own()));
    if (!a.available) return fill(out, title, h('p', {}, T`Damit Gäste auch ohne dein WLAN mitmachen können, braucht die App eine https-Adresse.`), own());
    const off = btn(T`Ausschalten`, flip({ on: false }), { cls: 'small' }), step = (n, t) => h('p', {}, h('b', {}, T`Schritt ${n} von 2: `), t);
    fill(out, title, a.step === 'aus' ? [
      h('p', {}, T`Damit Gäste auch ohne dein WLAN mitmachen und die Bilder später ansehen können. Du brauchst nur ein kostenloses Konto bei Tailscale, keine eigene Domain und keine Änderung am Router.`),
      h('p', { class: 'small soft' }, T`Verschlüsselt bis zu deinem Server. Freigegeben wird nur die Knipsrunde, nichts anderes in deinem Netz.`, ' ', T`Für private Feiern ist das kostenlos. Gäste brauchen kein Konto bei Tailscale.`),
      btn(T`Einschalten`, flip({ on: true }), { ic: 'globe', cls: 'main' }), a.known && btn(T`Verbindung zu Tailscale ganz löschen`, flip({ on: false, forget: true }), { cls: 'small' }), domain(false)]
      : a.step === 'anmelden' ? [step(1, T`Melde dich bei Tailscale an oder lege dort ein kostenloses Konto an. Danach auf „Connect“ tippen.`), ext(a.link, T`Bei Tailscale anmelden`), h('p', { class: 'small soft' }, T`Hier geht es von selbst weiter.`), off]
      : a.step === 'freigeben' ? [step(2, T`Erlaube Tailscale, diese eine App im Internet erreichbar zu machen.`), ext(a.link, T`Bei Tailscale erlauben`), h('p', { class: 'small soft' }, T`Hier geht es von selbst weiter.`), off]
      : a.step === 'warten' ? [h('p', {}, T`Der Verwalter deines Tailscale-Netzes muss diesem Gerät noch zustimmen.`), ext(a.link, T`Tailscale öffnen`), off]
      : a.step === 'zertifikat' ? [h('p', {}, h('b', {}, T`Noch ein Schritt: `), T`Schalte bei Tailscale auf dieser Seite ganz unten „HTTPS Certificates“ ein. Ohne das gibt es keine Verschlüsselung.`), ext(a.link, T`Bei Tailscale einschalten`), h('p', { class: 'small soft' }, T`Hier geht es von selbst weiter.`), off]
      : a.step === 'pruefen' ? [h('p', {}, T`Fast fertig. Deine Adresse für Gäste steht schon fest, du musst keine anlegen:`), h('p', { class: 'link' }, h('b', {}, a.url)), a.reason ? h('div', { class: 'note stack', style: 'gap:6px' }, h('p', {}, T`Das Zertifikat ließ sich noch nicht ausstellen. Die App versucht es von selbst weiter, mit wachsenden Pausen.`), h('p', { class: 'small link' }, T`Meldung von Tailscale: `, a.reason)) : wait(a.listed ? T`Sie ist im Internet eingetragen. Jetzt kommt noch das Zertifikat, das dauert etwa eine Minute.` : T`Tailscale trägt sie gerade im Internet ein. Beim ersten Mal dauert das oft zehn Minuten, manchmal deutlich länger.`), h('p', { class: 'small soft' }, T`Du musst nichts weiter tun und kannst die Seite schließen. Sobald sie antwortet, zeigen QR-Codes und Links von selbst dorthin.`), off]
      : a.step === 'an' ? [h('p', {}, h('b', {}, T`Läuft.`), T` QR-Codes und Links zeigen ab jetzt auf diese Adresse:`), h('p', { class: 'link' }, a.url), h('div', { class: 'row' }, btn(T`Kopieren`, () => copy(a.url), { ic: 'copy', cls: 'small' }), h('a', { class: 'btn small', href: `${a.url}/admin` }, T`Dort öffnen`), off),
        !c.only && h('p', { class: 'note small' }, T`Tipp: Öffne die Verwaltung einmal unter dieser Adresse und lege einen Passkey an. Das ist sicherer als ein Passwort.`),
        a.expiry && h('p', { class: 'note small' }, T`Tailscale trennt die Verbindung am ${day(a.expiry)}. Schalte dort beim Gerät „knipsrunde“ einmal „Disable key expiry“ ein, dann bleibt sie bestehen.`, ' ', h('a', { href: 'https://login.tailscale.com/admin/machines', target: '_blank', rel: 'noopener' }, T`Tailscale öffnen`))]
      : a.step === 'laden' ? [wait(T`Tailscale wird geladen, etwa 30 MB. Das passiert nur einmal.`), off]
      : a.step === 'fehler' && a.error === 'laden' ? [h('p', { class: 'note' }, T`Tailscale lässt sich nicht laden. Hat der Server Internet? In einer Minute wird es noch einmal versucht.`), off]
      : a.step === 'fehler' ? [h('p', { class: 'note' }, T`Tailscale startet nicht. Schalte es aus und wieder ein. Hilft das nicht, starte die App neu.`), off]
      : [wait(T`Einen Moment, die Verbindung wird vorbereitet.`), off]);
  }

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
    const gb = (n) => (n / 1024 ** 3).toLocaleString(undefined, { maximumFractionDigits: n < 1024 ** 3 * 10 ? 1 : 0 });
    const line = (ic, n, v, act) => h('div', { class: 'rank' }, icon(ic), h('div', { class: 'grow' }, h('b', {}, n), h('p', { class: 'small soft link' }, v)), act);
    refresh = attempt(async () => {
      const s = await api('GET', '/api/admin/server'), printer = attempt(async () => { const p = await api('GET', '/api/admin/drucker'); printerSheet(p.config, p.status, refresh); });
      fill(state, h('h2', {}, T`Auf einen Blick`), h('div', {}, line('images', T`Bilder und Videos`, T`${gb(s.used)} GB in ${plural(s.events, T`Veranstaltung`, T`Veranstaltungen`)}`), h('div', { class: 'rank' }, icon('server'), h('div', { class: 'grow' }, h('b', {}, T`Speicherplatz`), h('p', { class: 'small soft' }, T`${gb(s.free)} von ${gb(s.total)} GB frei`), h('div', { class: 'meter' }, h('i', { style: `width:${Math.round((1 - s.free / s.total) * 100)}%` })))),
        line('globe', T`Adresse für Gäste`, s.address || (s.soon ? T`${s.soon}, wird gerade freigeschaltet` : T`Nur im Heimnetz`), btn(s.address ? T`Ändern` : s.soon ? T`Anzeigen` : T`Einrichten`, () => { out.scrollIntoView({ behavior: 'smooth', block: 'center' }); $('button, input', out)?.focus({ preventScroll: true }); }, { cls: 'small' })),
        line('printer', T`Fotodrucker`, s.printer ? T`Eingerichtet` : T`Noch keiner eingerichtet`, btn(s.printer ? T`Ändern` : T`Einrichten`, printer, { cls: 'small' }))));
    });
    await Promise.all([refresh(), outside().catch((e) => { fill(out, h('h2', {}, T`Von unterwegs erreichbar`), h('p', { class: 'note' }, e.message)); })]);
    return;
  }
  await again();
}

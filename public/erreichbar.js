// „Von unterwegs erreichbar“: ein Knopf für Tailscale, dazu Anleitungen für eigene Wege. Steht auf der Server-Seite und im Einrichtungs-Assistenten.
import { T } from './i18n.js';
import { inHa, api, ask, attempt, btn, clock, copy, day, fill, h, icon, sheet, time, toast } from './common.js';
import { sure } from './konto.js';

const K = '/api/admin/konto';
let WAY = inHa ? 'hacf' : 'cloudflare';
const hostOf = (raw, example) => raw.trim().replace(/^[a-z]+:\/\//i, '').replace(/[/:].*$/, '').toLowerCase().replace(/[^a-z0-9.-]/g, '') || example;
/** Docker-Projekt mit Caddy: holt das Zertifikat selbst und erneuert es */
const caddyFile = (raw, target) => `services:\n  knipsrunde-https:\n    image: caddy:2\n    container_name: knipsrunde-https\n    restart: unless-stopped\n    command: caddy reverse-proxy --from ${hostOf(raw, 'name.duckdns.org')} --to ${target.replace(/^http:\/\//, '')}\n    ports:\n      - "8443:443"\n    volumes:\n      - knipsrunde-https:/data\nvolumes:\n  knipsrunde-https:\n`;
/** Eintrag für die Cloudflared-App in Home Assistant */
const cfHosts = (raw, target) => `- hostname: ${hostOf(raw, 'knipsrunde.deine-domain.de')}\n  service: ${target}\n`;
/** Prüft die öffentliche Adresse vom Server aus und auf Wunsch mit dem Handy */
function checks() {
  const list = h('div', { 'aria-live': 'polite' });
  const row = (ok, name, info) => h('div', { class: 'step still' }, h('span', { class: `mark ${ok ? 'good' : 'bad'}` }, icon(ok ? 'check' : 'close')), h('span', { class: 'grow' }, h('b', {}, name), info && h('small', {}, info)));
  const run = attempt(async () => {
    go.disabled = true; fill(list, h('p', { class: 'small soft' }, T`Wird geprüft …`));
    try {
      const r = await api('POST', `${K}/pruefen`);
      fill(list, r.known ? row(true, T`Die Adresse ist im Internet bekannt`) : row(false, T`Die Adresse ist im Internet noch nicht bekannt`, T`Nach dem Einrichten dauert das manchmal bis zu einer Stunde.`),
        r.tls.ok ? row(true, T`Die Verbindung ist verschlüsselt`, r.tls.until && T`Zertifikat gültig bis ${day(r.tls.until)}`) : row(false, r.tls.why === 'zertifikat' ? T`Das Zertifikat passt nicht zu dieser Adresse oder ist abgelaufen` : T`Keine verschlüsselte Verbindung möglich`),
        r.app === 'gut' ? row(true, T`Deine Knipsrunde antwortet`) : r.app === 'anders' ? row(false, T`Dort antwortet etwas anderes, nicht diese Knipsrunde`, T`Prüfe das Ziel im Tunnel oder Proxy.`) : row(false, T`Deine Knipsrunde antwortet dort nicht`, T`Manche Router können die eigene Adresse von innen nicht aufrufen. Sicher weißt du es nach dem Handy-Test.`));
    } catch (e) { fill(list); throw e; } finally { go.disabled = false; }
  });
  const phone = attempt(async () => {
    const t = await api('POST', `${K}/handytest`), say = h('p', { class: 'note', role: 'status' }, T`Warte auf dein Handy …`);
    const d = sheet(T`Test mit dem Handy`, h('ol', { class: 'steps' }, h('li', {}, T`Schalte am Handy das WLAN aus, damit es über das Mobilfunknetz geht.`), h('li', {}, T`Scanne den Code mit der Kamera und öffne den Link.`), h('li', {}, T`Klappt es, erscheint hier die Bestätigung.`)), h('div', { class: 'qr' }, h('img', { src: t.qr, alt: T`QR-Code für den Handy-Test` })), say);
    const look = async () => {
      if (!d.isConnected) return;
      const s = await api('GET', `${K}/handytest/${t.token}`).catch(() => ({ valid: true }));
      if (s.seen) { say.className = 'note good'; fill(say, h('b', {}, T`Geklappt!`), ' ', T`${s.agent} hat deine Knipsrunde erreicht. Du kannst das WLAN wieder einschalten.`); return; }
      if (!s.valid) { fill(say, T`Der Code ist abgelaufen. Schließe das Fenster und starte den Test neu.`); return; }
      setTimeout(look, 2000);
    };
    look();
  });
  const go = btn(T`Jetzt prüfen`, run, { ic: 'check', cls: 'small' });
  return h('div', { class: 'stack', style: 'gap:10px' }, h('div', { class: 'row' }, go, btn(T`Mit dem Handy testen`, phone, { cls: 'small' })), list);
}
/** c: Angaben zum Konto, changed: wird bei jedem neuen Schritt aufgerufen */
export function reachPanel(c, changed = () => {}) {
  const out = h('div', { class: 'panel', 'aria-live': 'polite', 'data-tour': 'zugang' });
  let seen = '', last = null, told = false, was = null;
  /* Uhr bei der Ersteinrichtung: Jeder Schritt zeigt, wie lange er schon läuft oder gedauert hat */
  let off = 0; const nowS = () => Date.now() + off;
  setInterval(() => { if (out.isConnected) out.querySelectorAll('[data-seit]').forEach((x) => { const a = Number(x.dataset.seit); x.textContent = clock((x.dataset.bis ? Math.max(0, a - nowS()) : nowS() - a) / 1000); }); }, 1000);
  const runs = (t) => h('span', { class: 'num tuhr', 'data-seit': t }, clock((nowS() - t) / 1000));
  const progress = (a) => {
    const s = a.setup; if (!s) return null; const step = a.step;
    const row = (state, name, info, t) => h('li', { class: state }, h('span', { class: `mark ${state === 'done' ? 'good' : ''}` }, state === 'now' ? h('span', { class: 'spin', 'aria-hidden': 'true' }) : icon(state === 'done' ? 'check' : 'more')), h('span', { class: 'grow' }, h('b', {}, name), info && h('small', {}, info)), t);
    const took = (from, to) => h('span', { class: 'num tuhr soft' }, clock((to - from) / 1000)), stage = s.doneAt ? 4 : s.certAt ? 3 : s.listedAt ? 2 : s.namedAt ? 1 : 0, at = (n) => (stage > n ? 'done' : stage === n ? 'now' : 'todo');
    return h('div', { class: 'stack', style: 'gap:10px' }, h('p', { class: 'row tsum' }, icon('clock'), h('b', { class: 'grow' }, s.doneAt ? T`Eingerichtet in ${clock((s.doneAt - s.began) / 1000)} Minuten` : T`Einrichtung läuft seit`), !s.doneAt && runs(s.began)),
      h('ol', { class: 'tsteps' },
        row(at(0), T`Bei Tailscale anmelden und freigeben`, stage ? null : T`Dafür brauchst du nur ein paar Tipps.`, stage ? took(s.began, s.namedAt) : step !== 'aus' && runs(s.began)),
        row(at(1), T`Adresse im Internet eintragen`, stage === 1 ? T`Meist etwa zehn Minuten, manchmal deutlich länger.` : null, stage > 1 ? took(s.namedAt, s.listedAt) : stage === 1 && runs(s.namedAt)),
        row(at(2), stage > 2 ? T`Zertifikat ausgestellt` : T`Zertifikat ausstellen`, stage > 2 ? [T`um ${time(s.certAt)} Uhr`, s.certUntil > 0 && T`gültig bis ${day(s.certUntil)}`].filter(Boolean).join(', ') : stage === 2 ? step === 'zertifikat' ? T`Wartet auf deine Freigabe bei Tailscale.` : s.certNext > nowS() ? [T`Nächster Versuch in`, ' ', h('span', { class: 'num', 'data-seit': s.certNext, 'data-bis': 1 }, clock((s.certNext - nowS()) / 1000))] : T`Dauert etwa eine Minute.` : null, stage > 2 ? took(s.certFrom || s.listedAt, s.certAt) : stage === 2 && runs(s.certFrom || s.listedAt)),
        row(at(3), stage > 3 ? T`Von außen erreichbar` : T`Verbindung von außen prüfen`, null, stage > 3 ? took(s.certAt, s.doneAt) : stage === 3 && runs(s.certAt))));
  };
  const outside = async () => {
    const a = await api('GET', `${K}/aussen`), sig = JSON.stringify({ ...a, uhr: 0 }); off = a.uhr - Date.now();
    if (a.setup?.certAt && !told) { if (was && !was.setup?.certAt) toast(T`Das Zertifikat ist ausgestellt. Deine Adresse ist jetzt verschlüsselt.`); told = true; } else if (!a.setup?.certAt) told = false; was = a;
    if (sig !== seen) { const moved = !seen || a.step !== last?.step; seen = sig; last = a; if (moved) changed(a); showOut(a); }
    if (a.on && out.isConnected) setTimeout(() => outside().catch(() => {}), a.step === 'an' ? 30000 : 2000);
  };
  const flip = (body) => attempt(async () => { await sure(() => api('POST', `${K}/aussen`, body), c.can && c.passkeys.length > 0); seen = ''; await outside(); });
  /** Wann der Zugang offen ist: so kurz wie möglich, von selbst */
  const LONG = { 1: T`1 Tag nach dem Ende`, 7: T`7 Tage nach dem Ende`, 14: T`14 Tage nach dem Ende`, 30: T`30 Tage nach dem Ende`, 90: T`90 Tage nach dem Ende`, 0: T`Solange die Galerie offen ist` }, SOON = { 0: T`Sobald die Veranstaltung angelegt ist`, 30: T`30 Tage vorher`, 7: T`7 Tage vorher`, 1: T`1 Tag vorher` };
  const times = (a) => {
    const r = a.rules, n = a.now, put = (b) => attempt(async () => { try { last = await sure(() => api('PUT', `${K}/zugang`, b), c.can && c.passkeys.length > 0); toast(T`Gespeichert`); } finally { seen = ''; await outside(); } })();
    const pick = (label, k, l, order) => h('label', { class: 'f' }, label, h('select', { onchange: (e) => put({ [k]: Number(e.target.value) }) }, order.map((v) => h('option', { value: v, selected: r[k] === v }, l[v])))), date = h('input', { type: 'date', min: new Date(Date.now() + 864e5).toLocaleDateString('sv-SE'), value: r.until > Date.now() ? new Date(r.until).toLocaleDateString('sv-SE') : '' });
    const say = n.why === 'feier' ? (n.next ? T`Offen für „${n.event}“, längstens bis ${day(n.next)}.` : T`Offen für „${n.event}“. Ein Ende steht nicht fest, weil die Galerie unbegrenzt offen ist.`) : n.why === 'datum' ? T`Offen bis ${day(n.next)}.` : n.why === 'immer' ? T`Immer offen, auch wenn nichts geplant ist.` : n.why === 'bald' ? T`Geschlossen. Öffnet am ${day(n.next)} für „${n.event}“.` : n.why === 'zu' ? T`Geschlossen, bis du es änderst.` : n.why === 'vorbei' ? T`Geschlossen, das Datum ist vorbei.` : T`Geschlossen, weil keine Veranstaltung ansteht. Mit der nächsten geht der Zugang von selbst auf.`;
    const mode = h('select', { onchange: () => { if (mode.value === 'datum') { fill(more, h('label', { class: 'f' }, T`Offen bis`, date), btn(T`Übernehmen`, () => date.value && put({ mode: 'datum', until: new Date(`${date.value}T23:59:59`).getTime() }), { cls: 'small' })); return; } put({ mode: mode.value }); } }, [['auto', T`Nur für Veranstaltungen (empfohlen)`], ['datum', T`Bis zu einem Datum`], ['immer', T`Immer offen`], ['zu', T`Jetzt schließen`]].map(([k, t]) => h('option', { value: k, selected: r.mode === k }, t))), more = h('div', { class: 'stack' }, r.mode === 'auto' ? h('div', { class: 'stack' }, pick(T`Ab wann?`, 'early', SOON, [0, 30, 7, 1]), pick(T`Bis wann?`, 'after', LONG, [1, 7, 14, 30, 90, 0])) : r.mode === 'datum' && [h('label', { class: 'f' }, T`Offen bis`, date), btn(T`Übernehmen`, () => date.value && put({ mode: 'datum', until: new Date(`${date.value}T23:59:59`).getTime() }), { cls: 'small' })]);
    const flick = (k, name, info) => h('label', { class: 'switch' }, h('span', {}, name, h('small', {}, info)), h('input', { type: 'checkbox', checked: r[k], onchange: (e) => put({ [k]: e.target.checked }) }));
    return h('div', { class: 'stack times' }, h('h3', {}, T`Wann ist der Zugang offen?`), h('p', { class: `note ${n.open ? '' : 'good'}`, role: 'status' }, icon(n.open ? 'globe' : 'lock'), ' ', say), h('label', { class: 'f' }, T`Regel`, mode), more,
      flick('admin', T`Verwaltung auch von unterwegs`, T`Aus ist sicherer: Dann erreichst du die Verwaltung nur im eigenen Netz. Gäste merken davon nichts.`),
      flick('wlan', T`Im WLAN der Feier direkt verbinden`, T`Schneller, aber innerhalb deines WLANs unverschlüsselt. Beim ersten Mal tippt der Gast einmal zu, danach wechselt sein Handy von selbst. Fällt das Internet aus oder verlässt er das WLAN, schaltet es auch ohne diese Einstellung um.`),
      !a.fixed && flick('forget', T`Danach bei Tailscale abmelden`, T`Ist keine Veranstaltung mehr geplant, löscht die Knipsrunde ihre Anmeldung. Für die nächste Feier meldest du dich neu an und bekommst neue QR-Codes.`), a.fixed && h('p', { class: 'small soft' }, T`Dein Tunnel oder Proxy läuft weiter, die Knipsrunde weist Besucher aber ab. Zum Trennen schaltest du ihn dort aus.`));
  };
  const rest = (a) => a.rest && h('div', { class: 'note stack', style: 'gap:8px' }, h('b', {}, T`Noch ein Handgriff bei Tailscale`), h('p', { class: 'small' }, T`Die Anmeldung ist hier gelöscht und ungültig. In deiner Geräteliste bleibt „knipsrunde“ aber stehen, bis du es dort entfernst: bei dem Gerät auf die drei Punkte und dann „Remove“.`), h('div', { class: 'row' }, h('a', { class: 'btn small', href: 'https://login.tailscale.com/admin/machines', target: '_blank', rel: 'noopener' }, T`Geräteliste öffnen`), btn(T`Erledigt`, attempt(async () => { await api('POST', `${K}/zugang/fertig`); seen = ''; await outside(); }), { cls: 'small' })));
  const bye = () => btn(T`Bei Tailscale abmelden`, attempt(async () => { if (!await ask(T`Bei Tailscale abmelden?`, T`Der Zugang von außen endet sofort und die Registrierung wird gelöscht. Verteilte Links und QR-Codes mit dieser Adresse gelten dann nicht mehr.`, T`Abmelden`)) return; await flip({ on: false, forget: true })(); }), { cls: 'small danger' });
  function showOut(a) {
    const title = h('h2', {}, T`Von unterwegs erreichbar`), ext = (href, text) => h('a', { class: 'btn main', href, target: '_blank', rel: 'noopener' }, text), wait = (t) => h('div', { class: 'row' }, h('span', { class: 'spin', 'aria-hidden': 'true' }), h('p', { class: 'grow' }, t));
    // Eigene Domain oder eigener Tunnel
    const direct = document.querySelector('meta[name=direkt]')?.content || '', target = /^http:/.test(direct) ? direct : `http://${/^[\d.]+$/.test(location.hostname) && !c.ha ? location.hostname : T`<IP-des-Servers>`}:${location.port && !c.ha ? location.port : '8430'}`;
    const own = () => {
      const u = h('input', { type: 'text', inputmode: 'url', required: true, maxlength: 200, value: a.fixed ? c.address || '' : '', placeholder: 'https://knipsrunde.example.org', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), err = h('p', { class: 'note small', role: 'alert', hidden: true }), any = h('div', {});
      const b = btn(T`Prüfen und speichern`, null, { type: 'submit', cls: 'main' });
      const put = async (force) => { b.disabled = true; err.hidden = true; fill(any); try { const r = await sure(() => api('PUT', `${K}/adresse`, { url: u.value, force }), c.can && c.passkeys.length > 0); c.address = r.address; toast(T`Gespeichert. QR-Codes und Links zeigen jetzt auf diese Adresse.`); seen = ''; await outside(); changed(last); } catch (e) { err.textContent = e.message; err.hidden = false; if (e.data?.force) fill(any, btn(T`Trotzdem speichern`, () => put(true), { cls: 'small' })); } b.disabled = false; };
      const li = (...x) => h('li', {}, ...x), goal = () => h('b', { class: 'link' }, target), final = () => li(T`Trage die Adresse unten ein. Die App prüft, ob sie dort wirklich antwortet.`), guide = h('div', { class: 'stack', style: 'gap:10px' });
      const port = () => h('p', { class: 'note small' }, T`Dafür braucht dein Anschluss eine eigene öffentliche IPv4-Adresse. Fehlt sie (oft bei Glasfaser und Kabel), klappt die Portfreigabe nicht. Nimm dann Tailscale oder Cloudflare.`);
      // Vorlage, die den Namen aus dem Feld unten übernimmt
      const sample = (make) => { const text = () => make(u.value, target), pre = h('pre', { class: 'code' }, text()); u.addEventListener('input', () => { pre.textContent = text(); }); return [pre, btn(T`Vorlage kopieren`, () => copy(text()), { ic: 'copy', cls: 'small' })]; };
      const nabu = () => h('p', { class: 'small soft' }, T`Home Assistant Cloud (Nabu Casa) reicht für Gäste nicht, denn sie bräuchten einen Zugang zu deinem Smart Home.`);
      const WAYS = {
        cloudflare: [T`Cloudflare-Tunnel`, () => [h('p', { class: 'small soft' }, T`Eigene Domain bei Cloudflare nötig, keine Änderung am Router.`), h('ol', { class: 'steps small' }, li(T`Im Tunnel bei Cloudflare eine veröffentlichte Anwendung anlegen, zum Beispiel knipsrunde.deine-domain.de.`), li(T`Als Ziel eintragen: `, goal()), final())]],
        hacf: [T`Home Assistant mit Cloudflared-App`, () => [h('p', { class: 'small soft' }, T`Eigene Domain bei Cloudflare nötig, keine Änderung am Router. Geht auch, wenn die Knipsrunde auf einem anderen Gerät läuft.`), h('ol', { class: 'steps small' }, li(T`Die App „Cloudflared“ in Home Assistant installieren und nach ihrer Anleitung mit Cloudflare verbinden. Läuft sie schon, geht es gleich mit Schritt 2 weiter.`), li(T`Den gewünschten Namen unten eintragen. In der Konfiguration von Cloudflared unter „additional_hosts“ dann diesen Eintrag ergänzen und die App neu starten. Einen vorhandenen DNS-Eintrag mit demselben Namen überschreibt sie.`, sample(cfHosts)), li(T`Nutzt Cloudflared einen Tunnel-Token, trägst du Name und Ziel stattdessen bei Cloudflare ein.`), final()), nabu()]],
        hanpm: [T`Home Assistant mit Nginx Proxy Manager`, () => [h('p', { class: 'small soft' }, T`Ohne eigene Domain möglich, zum Beispiel mit der App „Duck DNS“.`), h('ol', { class: 'steps small' }, li(T`Einen Namen einrichten, der immer auf deinen Anschluss zeigt, zum Beispiel mit der App „Duck DNS“.`), li(T`Die App „Nginx Proxy Manager“ installieren und im Router die Ports 80 und 443 an Home Assistant weiterleiten.`), li(T`Dort einen „Proxy Host“ mit diesem Namen anlegen, Ziel: `, goal()), li(T`Im Reiter „SSL“ ein neues Zertifikat anfordern und „Force SSL“ einschalten.`), final()), port(), nabu()]],
        synology: [T`Synology-NAS`, () => [h('p', { class: 'small soft' }, T`Mit kostenloser Adresse von Synology. QuickConnect reicht dafür nicht aus.`), h('ol', { class: 'steps small' }, li(T`Systemsteuerung, Externer Zugriff, DDNS: eine Adresse wie name.synology.me anlegen und das Zertifikat von Let’s Encrypt gleich mit anfordern.`), li(T`Systemsteuerung, Anmeldeportal, Erweitert, Reverse Proxy: Quelle https, name.synology.me, Port 443. Ziel: `, goal()), li(T`Im Router nur Port 443 an das NAS weiterleiten.`), final()), port()]],
        caddy: [T`UGREEN, Raspberry Pi oder anderer Server`, () => [h('p', { class: 'small soft' }, T`Ein kleiner zweiter Container kümmert sich um https und das Zertifikat. UGREENlink reicht dafür nicht aus.`), h('ol', { class: 'steps small' }, li(T`Einen Namen besorgen, der immer auf deinen Anschluss zeigt: DDNS im Router (bei der FRITZ!Box die MyFRITZ!-Adresse), im NAS oder kostenlos bei DuckDNS.`), li(T`Den Namen unten eintragen. Er erscheint dann in dieser Vorlage. Lege damit ein weiteres Docker-Projekt an.`, sample(caddyFile)), li(T`Im Router Port 443 von außen an Port 8443 dieses Geräts weiterleiten.`), li(T`Eine Minute warten, dann unten prüfen und speichern.`)), port()]],
        proxy: [T`Ich habe schon einen Reverse Proxy`, () => h('ol', { class: 'steps small' }, li(T`Neue Adresse anlegen, Ziel: `, goal()), li(T`Der Proxy muss Host und X-Forwarded-Proto weitergeben und Uploads bis 10 MB erlauben.`), final())],
      };
      const way = h('select', { onchange: () => { WAY = way.value; fill(guide, WAYS[WAY][1]()); } }, Object.entries(WAYS).map(([k, [n]]) => h('option', { value: k, selected: k === WAY }, n))); fill(guide, WAYS[WAY][1]());
      return h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); put(); } }, h('label', { class: 'f' }, T`Womit?`, way), guide, h('label', { class: 'f' }, T`Öffentliche Adresse`, u), err, any, b);
    };
    if (a.fixed) return fill(out, title, h('p', {}, h('b', {}, T`Läuft.`), T` Eigene Adresse:`), h('p', { class: 'link' }, c.address || ''), times(a), checks(), a.locked ? h('p', { class: 'small soft' }, T`Sie steht in der Compose-Datei oder in Home Assistant und lässt sich nur dort ändern.`)
      : [h('details', {}, h('summary', {}, T`Adresse ändern`), h('div', { style: 'padding-top:12px' }, own())), btn(T`Adresse entfernen`, attempt(async () => { if (!await ask(T`Adresse entfernen?`, T`Schon verteilte Links und QR-Codes mit dieser Adresse funktionieren weiter, solange dein Tunnel läuft. Neue zeigen ins Heimnetz.`, T`Entfernen`)) return; await sure(() => api('PUT', `${K}/adresse`, { url: '' }), c.can && c.passkeys.length > 0); c.address = null; seen = ''; await outside(); changed(last); }), { cls: 'small' })]);
    const domain = (open) => h('details', { open }, h('summary', {}, T`Andere Wege: Cloudflare, Home Assistant, Synology, UGREEN, Raspberry Pi, eigener Proxy`), h('div', { style: 'padding-top:12px' }, own()));
    if (!a.available) return fill(out, title, h('p', {}, T`Damit Gäste auch ohne dein WLAN mitmachen können, braucht die App eine https-Adresse.`), own());
    const off = btn(T`Ausschalten`, flip({ on: false }), { cls: 'small' }), step = (n, t) => h('p', {}, h('b', {}, T`Schritt ${n} von 2: `), t);
    fill(out, title, rest(a), !['aus', 'pause'].includes(a.step) && (!a.setup?.doneAt || nowS() - a.setup.doneAt < 864e5) && progress(a), a.step === 'aus' ? [
      h('p', {}, T`Damit Gäste auch ohne dein WLAN mitmachen und die Bilder später ansehen können. Du brauchst nur ein kostenloses Konto bei Tailscale, keine eigene Domain und keine Änderung am Router.`),
      h('p', { class: 'small soft' }, T`Verschlüsselt bis zu deinem Server. Freigegeben wird nur die Knipsrunde, nichts anderes in deinem Netz.`, ' ', T`Für private Feiern ist das kostenlos. Gäste brauchen kein Konto bei Tailscale.`),
      btn(T`Einschalten`, flip({ on: true }), { ic: 'globe', cls: 'main' }), h('p', { class: 'small soft' }, T`Beim ersten Mal dauert es meist 5 bis 15 Minuten. Eine Uhr zeigt dir jeden Schritt, und du bekommst Bescheid, sobald das Zertifikat ausgestellt ist.`), a.known && btn(T`Verbindung zu Tailscale ganz löschen`, flip({ on: false, forget: true }), { cls: 'small' }), h('p', { class: 'small soft' }, T`Offen ist der Zugang nur, solange eine Veranstaltung ihn braucht. Das kannst du danach einstellen.`), domain(false)]
      : a.step === 'pause' ? [h('p', {}, h('b', {}, T`Gerade geschlossen.`), ' ', T`Tailscale läuft nicht, von außen kommt niemand hinein. Diese Adresse gilt weiter, sobald der Zugang wieder aufgeht:`), h('p', { class: 'link' }, a.url), times(a), h('div', { class: 'row' }, off, bye())]
      : a.step === 'anmelden' ? [step(1, T`Melde dich bei Tailscale an oder lege dort ein kostenloses Konto an. Danach auf „Connect“ tippen.`), ext(a.link, T`Bei Tailscale anmelden`), h('p', { class: 'small soft' }, T`Hier geht es von selbst weiter.`), off]
      : a.step === 'freigeben' ? [step(2, T`Erlaube Tailscale, diese eine App im Internet erreichbar zu machen.`), ext(a.link, T`Bei Tailscale erlauben`), h('p', { class: 'small soft' }, T`Hier geht es von selbst weiter.`), off]
      : a.step === 'warten' ? [h('p', {}, T`Der Verwalter deines Tailscale-Netzes muss diesem Gerät noch zustimmen.`), ext(a.link, T`Tailscale öffnen`), off]
      : a.step === 'zertifikat' ? [h('p', {}, h('b', {}, T`Noch ein Schritt: `), T`Schalte bei Tailscale auf dieser Seite ganz unten „HTTPS Certificates“ ein. Ohne das gibt es keine Verschlüsselung.`), ext(a.link, T`Bei Tailscale einschalten`), h('p', { class: 'small soft' }, T`Hier geht es von selbst weiter.`), off]
      : a.step === 'pruefen' ? [h('p', {}, T`Fast fertig. Deine Adresse für Gäste steht schon fest, du musst keine anlegen:`), h('p', { class: 'link' }, h('b', {}, a.url)), a.reason ? h('div', { class: 'note stack', style: 'gap:6px' }, h('p', {}, T`Das Zertifikat ließ sich noch nicht ausstellen. Die App versucht es von selbst weiter, mit wachsenden Pausen.`), h('p', { class: 'small link' }, T`Meldung von Tailscale: `, a.reason)) : null, h('p', { class: 'small soft' }, T`Du musst nichts weiter tun und kannst die Seite schließen. Sobald sie antwortet, zeigen QR-Codes und Links von selbst dorthin.`), off]
      : a.step === 'an' ? [h('p', {}, h('b', {}, T`Läuft.`), T` QR-Codes und Links zeigen ab jetzt auf diese Adresse:`), h('p', { class: 'link' }, a.url), h('div', { class: 'row' }, btn(T`Kopieren`, () => copy(a.url), { ic: 'copy', cls: 'small' }), h('a', { class: 'btn small', href: `${a.url}/admin` }, T`Dort öffnen`), off, bye()), times(a), checks(),
        
        a.expiry && h('p', { class: 'note small' }, T`Tailscale trennt die Verbindung am ${day(a.expiry)}. Schalte dort beim Gerät „knipsrunde“ einmal „Disable key expiry“ ein, dann bleibt sie bestehen.`, ' ', h('a', { href: 'https://login.tailscale.com/admin/machines', target: '_blank', rel: 'noopener' }, T`Tailscale öffnen`))]
      : a.step === 'laden' ? [wait(T`Tailscale wird geladen, etwa 30 MB. Das passiert nur einmal.`), off]
      : a.step === 'fehler' && a.error === 'laden' ? [h('p', { class: 'note' }, T`Tailscale lässt sich nicht laden. Hat der Server Internet? In einer Minute wird es noch einmal versucht.`), off]
      : a.step === 'fehler' ? [h('p', { class: 'note' }, T`Tailscale startet nicht. Schalte es aus und wieder ein. Hilft das nicht, starte die App neu.`), off]
      : [wait(T`Einen Moment, die Verbindung wird vorbereitet.`), off]);
  }
  return { el: out, load: outside };
}

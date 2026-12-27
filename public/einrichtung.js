// Einrichtungs-Assistent: sechs kurze Schritte, jeder lässt sich überspringen und später nachholen
import { T } from './i18n.js';
import { api, attempt, btn, fill, h, icon, inHa, plural, toast } from './common.js';
import { canPasskey, createPasskey, sure } from './konto.js';
import { reachPanel } from './erreichbar.js';
import { printerSheet } from './fotobox.js';
import { setBrand } from './rahmen.js';
import { wlanHelp } from './wlan.js';
import { imprint, privacy } from './vorlagen-recht.js';

const K = '/api/admin/konto', E = `${K}/einrichtung`;
const STEPS = { name: T`Name`, erreichbar: T`Zugang`, passkey: T`Passkeys`, vorgaben: T`Schutz`, recht: T`Rechtliches`, fertig: T`Fertig` }, KEYS = Object.keys(STEPS);
const mark = (ok, name, info, act) => h('div', { class: 'step still' }, h('span', { class: `mark ${ok ? 'good' : ''}` }, icon(ok ? 'check' : 'more')), h('span', { class: 'grow' }, h('b', {}, name), info && h('small', {}, info)), act);

/** Welcher Passwort-Manager den Passkey bekommt, entscheidet, auf welchen Geräten er gilt */
const managers = (open) => h('details', { open }, h('summary', {}, T`Wo wird der Passkey gespeichert? Hinweis zu Passwort-Managern`), h('div', { class: 'stack small', style: 'padding-top:12px;gap:10px' },
  h('p', {}, T`Beim Anlegen fragt dein Gerät, wohin der Passkey soll. Davon hängt ab, wo er später gilt:`),
  h('ul', { class: 'plain' }, h('li', {}, h('b', {}, 'Apple Passwörter: '), T`auf iPhone, iPad und Mac mit demselben Apple Account.`), h('li', {}, h('b', {}, 'Google Passwortmanager: '), T`auf Android und in Chrome mit demselben Google-Konto.`),
    h('li', {}, h('b', {}, 'Windows Hello: '), T`meist nur an diesem einen PC.`), h('li', {}, h('b', {}, '1Password, Bitwarden, Dashlane …: '), T`auf allen Geräten, auf denen du diesen Manager nutzt.`)),
  h('p', {}, T`Ist ein Passwort-Manager installiert, meldet sich oft zuerst sein Fenster. Willst du ihn nicht benutzen, schließe es dort oder wähle „Anderes Gerät“ beziehungsweise „Gerät verwenden“. Dann fragt das Gerät selbst.`),
  h('p', {}, T`Teilst du den Tresor mit anderen, können sie sich mit dem Passkey auch hier anmelden. Lege ihn dann lieber in deinen eigenen Bereich.`),
  h('p', {}, T`Behalte dein Passwort als Reserve, zum Beispiel falls ein Handy verloren geht.`)));

export async function wizard(app, key, ME) {
  let S = await api('GET', E);
  if (!KEYS.includes(key)) { location.replace(`#/einrichtung/${S.step && S.step !== 'fertig' ? S.step : 'name'}`); return; }
  const at = KEYS.indexOf(key), alone = S.step === 'fertig' && key !== 'fertig', save = (b) => api('PUT', E, b), go = (k) => { location.hash = `#/einrichtung/${k}`; };
  if (S.step !== 'fertig') await save({ step: key });
  const c = await api('GET', K), next = KEYS[at + 1], body = h('div', { class: 'stack' }), foot = h('div', { class: 'wizfoot' }), alive = () => body.isConnected;
  const leave = alone ? '#/server' : '#/';
  // Haken nur für das, was wirklich erledigt ist. Übersprungenes bekommt einen Strich.
  const did = { name: true, erreichbar: Boolean(c.address), passkey: c.passkeys.length > 0, vorgaben: true, recht: S.law || S.owner.use === 'privat' };
  document.title = T`Einrichtung: ${STEPS[key]}`; document.documentElement.style.removeProperty('--box');
  fill(app, h('div', { class: 'wiz' }, h('header', {}, h('div', { class: 'row' }, h('b', { class: 'grow brandline' }, icon('camera'), T`Einrichtung`), h('a', { class: 'ibtn', href: '/hilfe#einrichtung', target: '_blank', title: T`Hilfe`, 'aria-label': T`Hilfe` }, icon('help')), key !== 'fertig' && h('a', { class: 'btn small', href: leave }, alone ? T`Schließen` : T`Später fortsetzen`)),
    h('nav', { 'aria-label': T`Schritte` }, h('ol', { class: 'wizsteps' }, KEYS.map((k, i) => h('li', {}, h('a', { href: `#/einrichtung/${k}`, 'aria-current': k === key ? 'step' : null, class: i < at && did[k] ? 'past' : '' }, h('i', {}, i < at ? did[k] ? icon('check') : '–' : i + 1), h('span', {}, STEPS[k]))))))),
  h('main', {}, body), foot)); scrollTo(0, 0);
  /* Fußleiste: Ist der Schritt erledigt, heißt der Knopf „Weiter“, sonst „Später machen“ */
  const bar = (done, act, label) => fill(foot, h('div', {}, at > 0 ? btn(T`Zurück`, () => go(KEYS[at - 1]), { ic: 'back' }) : h('span', {}), btn(label || (done ? T`Weiter` : T`Später machen`), attempt(async () => { if (act && await act() === false) return; if (next) go(next); }), { cls: done ? 'main' : '' })));
  const intro = (title, text) => h('div', { class: 'wizhead' }, h('h1', {}, title), h('p', { class: 'soft' }, text));

  const VIEW = {
    name() {
      const n = h('input', { value: S.name, maxlength: 40, autocomplete: 'off', placeholder: T`Knipsrunde von Familie Müller` }), show = h('b', {});
      const say = () => { show.textContent = n.value.trim() || 'Knipsrunde'; }; n.addEventListener('input', say); say();
      const send = async () => { const name = n.value.trim(); await save({ name }); ME.title = name; setBrand(name); };
      fill(body, intro(T`Wie soll deine Knipsrunde heißen?`, T`Der Name steht auf der Startseite und bei der Anmeldung. Du kannst ihn jederzeit ändern.`),
        h('form', { class: 'panel', onsubmit: attempt(async (e) => { e.preventDefault(); await send(); go(next); }) }, h('label', { class: 'f' }, T`Name`, h('small', {}, T`Leer lassen, dann heißt sie einfach Knipsrunde.`), n), h('p', { class: 'small soft' }, T`So sehen es deine Gäste: `, show)));
      bar(true, send);
    },
    async erreichbar() {
      const reach = reachPanel(c, (a) => { if (!alive()) return; const ok = a?.step === 'an' || a?.fixed; if (ok && !c.address) api('GET', K).then((x) => Object.assign(c, x)); bar(ok); });
      fill(body, intro(T`Sollen Gäste auch ohne dein WLAN mitmachen?`, T`Dann braucht deine Knipsrunde eine eigene Internetadresse. Feierst du zu Hause und alle sind im WLAN, geht es auch ohne.`),
        h('div', { class: 'panel' }, h('h2', {}, T`Was passt zu dir?`), h('ul', { class: 'plain small' }, h('li', {}, h('b', {}, T`Nur im WLAN: `), T`Nichts tun, einfach weiter. Unterwegs kommt dann niemand an die Bilder.`), h('li', {}, h('b', {}, T`Am einfachsten: `), T`Tailscale einschalten. Kostenlos für private Feiern, ohne eigene Domain und ohne Änderung am Router.`), h('li', {}, h('b', {}, T`Du hast schon eine eigene Domain: `), T`Öffne unten „Andere Wege“. Dort steht die Anleitung für deinen Fall.`)), wlanHelp()), reach.el);
      bar(Boolean(c.address)); await reach.load();
    },
    passkey() {
      const list = h('div', {}), phone = h('div', { class: 'stack' }), has = () => c.passkeys.length > 0;
      const draw = () => { fill(list, has() && h('div', { class: 'panel steps2' }, h('h2', {}, T`Schon angelegt`), c.passkeys.map((p) => mark(true, p.name)))); bar(has()); };
      const text = intro(T`Anmelden ohne Passwort`, T`Ein Passkey ersetzt das Passwort: Du meldest dich mit Gesicht, Fingerabdruck oder der PIN deines Geräts an. Niemand kann ihn erraten oder abfangen.`);
      if (!c.address) { fill(body, text, h('div', { class: 'panel' }, h('p', {}, T`Dafür braucht deine Knipsrunde zuerst eine Internetadresse mit https. Ohne sie meldest du dich weiter mit dem Passwort an, das ist im Heimnetz in Ordnung.`), btn(T`Zurück zum Zugang`, () => go('erreichbar'), { ic: 'globe' }))); bar(false); return; }
      const link = () => sure(() => api('POST', `${K}/geraet`), c.can && has());
      const here = c.can ? [canPasskey() ? btn(T`Passkey auf diesem Gerät anlegen`, attempt(async () => { await createPasskey(has()); Object.assign(c, await api('GET', K)); draw(); }), { ic: 'key', cls: 'main' }) : h('p', { class: 'note small' }, T`Dieser Browser kann keine Passkeys. Nimm einen aktuellen Browser oder nur das Handy.`)]
        : [h('p', { class: 'small soft' }, T`Du wechselst dafür zu ${c.address} und bist dort gleich angemeldet. Danach geht die Einrichtung dort weiter.`), btn(T`Passkey auf diesem Gerät anlegen`, attempt(async () => { const w = inHa ? open('', '_blank') : null; let r; try { r = await link(); } catch (e) { w?.close(); throw e; } const u = `${r.link}/weiter`; if (w) w.location.href = u; else location.href = u; }), { ic: 'key', cls: 'main' })];
      const code = attempt(async () => {
        const r = await link(), old = new Set(c.passkeys.map((p) => p.id)), say = h('p', { class: 'note', role: 'status' }, T`Warte auf das andere Gerät …`);
        fill(phone, h('ol', { class: 'steps small' }, h('li', {}, T`Scanne den Code mit der Kamera und öffne den Link.`), h('li', {}, T`Tippe dort auf „Passkey anlegen“ und bestätige.`)), h('div', { class: 'qr' }, h('img', { src: r.qr, alt: T`QR-Code zum Anmelden eines weiteren Geräts` })), h('p', { class: 'small soft' }, T`Der Code gilt einmal und zehn Minuten. Zeig ihn niemandem, denn er meldet das Gerät als Verwalter an.`), say, btn(T`Neuer Code`, code, { cls: 'small' }));
        const look = async () => {
          if (!say.isConnected) return;
          Object.assign(c, await api('GET', K).catch(() => c)); const fresh = c.passkeys.find((p) => !old.has(p.id));
          if (fresh) { fill(phone, h('p', { class: 'note good', role: 'status' }, h('b', {}, T`Geklappt!`), ' ', T`„${fresh.name}“ hat jetzt einen Passkey.`), btn(T`Noch ein Gerät`, code, { cls: 'small' })); draw(); return; }
          if (Date.now() > r.until) { fill(phone, h('p', { class: 'note' }, T`Der Code ist abgelaufen.`), btn(T`Neuer Code`, code, { cls: 'small' })); return; }
          setTimeout(look, 2500);
        };
        look();
      });
      fill(phone, btn(T`Code für das Handy anzeigen`, code, { ic: 'camera' }));
      fill(body, text, c.ha && h('p', { class: 'note' }, T`In Home Assistant bist du schon angemeldet. Einen Passkey brauchst du nur, wenn du die Verwaltung auch außerhalb öffnen willst.`), list,
        h('div', { class: 'panel' }, h('h2', {}, T`Auf diesem Gerät`), here), h('div', { class: 'panel' }, h('h2', {}, T`Auf dem Handy oder einem anderen Gerät`), h('p', { class: 'small soft' }, T`Am besten hast du auf beiden einen. Dann kommst du auch hinein, wenn eines fehlt.`), phone), h('div', { class: 'panel' }, managers(false)));
      draw();
    },
    vorgaben() {
      const w = S.wishes, pick = (o, v, k) => h('select', {}, Object.entries(o).map(([x, n]) => h('option', { value: k ? x.slice(1) : x, selected: String(v) === (k ? x.slice(1) : x) }, n)));
      const fil = pick({ normal: T`An`, streng: T`Streng, auch freie Oberkörper`, aus: T`Aus` }, w.filter), mod = h('input', { type: 'checkbox', checked: w.moderation });
      const mon = pick({ m0: T`Nie, ich lösche selbst`, m3: T`3 Monate nach dem Ende`, m6: T`6 Monate nach dem Ende`, m12: T`12 Monate nach dem Ende`, m24: T`24 Monate nach dem Ende` }, w.months, true), warn = h('p', { class: 'note small' }, T`Dann werden auch die Originale endgültig gelöscht. Lade sie vorher herunter. 30 Tage vorher steht ein Hinweis in der Verwaltung.`);
      const say = () => { warn.hidden = mon.value === '0'; }; mon.addEventListener('change', say); say();
      const pr = h('div', { class: 'row' }), printer = (on) => fill(pr, h('p', { class: 'grow' }, on ? T`Eingerichtet` : T`Kannst du auch später anschließen.`), btn(on ? T`Ändern` : T`Einrichten`, attempt(async () => { const p = await api('GET', '/api/admin/drucker'); printerSheet(p.config, p.status, async () => { S = await api('GET', E); if (alive()) printer(S.printer); }); }), { cls: 'small' })); printer(S.printer);
      fill(body, intro(T`Was gilt für neue Veranstaltungen?`, T`Das sind nur Voreinstellungen. Bei jeder Veranstaltung kannst du sie ändern.`),
        h('div', { class: 'panel' }, h('label', { class: 'f' }, T`Filter für anstößige Bilder`, h('small', {}, T`Nacktaufnahmen bleiben unsichtbar, bis ein Admin sie freigibt. Geprüft wird auf deinem Server, kein Bild geht ins Internet.`), fil), h('label', { class: 'switch' }, h('span', {}, T`Bilder erst freigeben`, h('small', {}, T`Neue Bilder sehen die anderen erst nach deinem Okay.`)), mod)),
        h('div', { class: 'panel' }, h('label', { class: 'f' }, T`Veranstaltungen automatisch löschen`, h('small', {}, T`Hält den Speicher frei und hilft beim Datenschutz.`), mon), warn), h('div', { class: 'panel' }, h('h2', {}, T`Fotodrucker`), pr));
      bar(true, async () => { await save({ wishes: { filter: fil.value, moderation: mod.checked, months: Number(mon.value) } }); if (alone) toast(T`Gespeichert`); });
    },
    async recht() {
      const old = await api('GET', '/api/rechtliches'), o = { use: 'privat', place: 'Deutschland', ...S.owner }; if (!o.place && !S.owner.use) o.place = 'Deutschland';
      const inp = (k, more = {}) => h('input', { value: o[k] || '', maxlength: 200, ...more }), F = {
        org: inp('org', { autocomplete: 'organization' }), name: inp('name', { required: true, autocomplete: 'name' }), street: inp('street', { required: true, autocomplete: 'street-address' }), town: inp('town', { required: true, placeholder: '12345 Musterstadt' }), mail: inp('mail', { required: true, type: 'email', autocomplete: 'email' }), phone: inp('phone', { type: 'tel', autocomplete: 'tel' }),
        register: inp('register', { placeholder: T`Amtsgericht Musterstadt, VR 1234` }), vat: inp('vat', { placeholder: 'DE123456789' }), dpo: inp('dpo'), authority: inp('authority'), place: inp('place', { required: true }),
      };
      const f = (k, label, info) => h('label', { class: 'f' }, label, info && h('small', {}, info), F[k]);
      const orgName = h('span', {}), org = h('label', { class: 'f' }, orgName, F.org), nameLabel = h('span', {}), extra = h('details', {}, h('summary', {}, T`Weitere Angaben, falls vorhanden`), h('div', { class: 'stack', style: 'padding-top:12px' }, f('register', T`Registereintrag`, T`Gericht und Nummer, zum Beispiel aus dem Vereins- oder Handelsregister.`), f('vat', T`Umsatzsteuer-Identifikationsnummer`), f('dpo', T`Datenschutzbeauftragte Person`, T`Name und Kontakt, falls ihr eine habt.`), f('authority', T`Zuständige Datenschutz-Aufsichtsbehörde`, T`Meist die deines Bundeslandes.`)));
      const form = h('form', { class: 'panel' }, h('h2', {}, T`Deine Angaben`), org, h('label', { class: 'f' }, nameLabel, F.name), f('street', T`Straße und Hausnummer`), f('town', T`Postleitzahl und Ort`), f('mail', T`E-Mail-Adresse`), f('phone', T`Telefon`, T`Freiwillig. Bei Vereinen und Firmen empfohlen, damit man dich schnell erreicht.`), f('place', T`In welchem Land steht der Server?`), extra, btn(T`Texte erstellen`, null, { type: 'submit', cls: 'main' }));
      const about = h('div', { class: 'note stack', style: 'gap:8px' }, h('p', {}, h('b', {}, T`Dann brauchst du meist weder Impressum noch Datenschutzhinweise.`), ' ', T`Angebote, die nur persönlichen oder familiären Zwecken dienen, sind in Deutschland davon ausgenommen. Teilst du den Link öffentlich oder kommen viele Fremde, erstelle sie lieber.`), btn(T`Trotzdem erstellen`, () => { force = true; paint(); }, { cls: 'small' }));
      let force = Boolean(old.impressum || old.datenschutz || S.owner.name), use = o.use; const out = h('div', {});
      const kinds = h('div', { class: 'choices', role: 'radiogroup', 'aria-label': T`Wer nutzt diese Knipsrunde?` }, Object.entries({ privat: [T`Familie und Freunde`, T`Geburtstag, Hochzeit, Urlaub`], verein: [T`Verein, Schule oder Gemeinde`, T`Vereinsfest, Feuerwehr, Schulfest`], firma: [T`Firma oder öffentliche Veranstaltung`, T`Firmenfeier, Event mit Gästen von außen`] }).map(([k, [n, i]]) => h('label', {}, h('input', { type: 'radio', name: 'use', value: k, checked: k === use, onchange: () => { use = k; paint(); } }), h('span', {}, h('b', {}, n), h('small', {}, i)))));
      const paint = () => { const group = use !== 'privat'; about.hidden = group || force; form.hidden = !group && !force; org.hidden = extra.hidden = !group; F.org.required = group; orgName.textContent = use === 'verein' ? T`Name des Vereins oder der Einrichtung` : T`Name der Firma mit Rechtsform`; nameLabel.textContent = group ? T`Vertreten durch (Vor- und Nachname)` : T`Vor- und Nachname`; };
      const preview = (imp, dat) => {
        const a = h('textarea', { rows: 10, maxlength: 20000 }, imp), b = h('textarea', { rows: 18, maxlength: 20000 }, dat);
        fill(out, h('form', { class: 'panel', onsubmit: attempt(async (e) => { e.preventDefault(); await api('PUT', `${K}/rechtliches`, { impressum: a.value, datenschutz: b.value }); toast(T`Gespeichert`); bar(true); fill(done, h('p', { class: 'note good', role: 'status' }, h('b', {}, T`Veröffentlicht.`), ' ', T`Beides ist jetzt auf der Startseite und bei deinen Gästen verlinkt.`)); }) }, h('h2', {}, T`Deine Texte`), h('p', { class: 'small soft' }, T`Lies sie einmal durch und ändere, was nicht passt. Mit dem Speichern kann sie jeder Besucher lesen.`),
          h('label', { class: 'f' }, T`Impressum`, a), h('label', { class: 'f' }, T`Datenschutzhinweise`, b), done, btn(T`Speichern und veröffentlichen`, null, { type: 'submit', cls: 'main' })));
      }, done = h('div', {});
      form.addEventListener('submit', attempt(async (e) => {
        e.preventDefault(); const v = { use, ...Object.fromEntries(Object.entries(F).map(([k, x]) => [k, x.value.trim()])) };
        await save({ owner: v }); const s = await api('GET', `${E}?weg=1`);
        fill(done); preview(imprint(v), privacy(v, { route: s.route, months: s.wishes.months, maps: s.maps })); out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }));
      fill(body, intro(T`Impressum und Datenschutz`, T`Ein paar Fragen, dann stehen beide Texte da.`), h('div', { class: 'panel' }, h('h2', {}, T`Wer nutzt diese Knipsrunde?`), kinds), about, form, out,
        h('p', { class: 'small soft' }, T`Die Texte sind eine Hilfe für Deutschland und keine Rechtsberatung. In anderen Ländern und bei großen öffentlichen Veranstaltungen lass sie prüfen.`));
      if (old.impressum || old.datenschutz) preview(old.impressum, old.datenschutz);
      paint(); bar(Boolean(old.impressum || old.datenschutz), () => (use !== S.owner.use && !S.owner.name ? save({ owner: { ...o, use } }) : null)); if (use === 'privat' && !force) bar(true, () => save({ owner: { ...o, use } }));
      kinds.addEventListener('change', () => { const ok = Boolean(old.impressum || old.datenschutz) || use === 'privat'; bar(ok, () => (S.owner.name ? null : save({ owner: { ...o, use } }))); });
    },
    fertig() {
      const w = S.wishes, row = (k, ok, name, info) => mark(ok, name, info, h('a', { class: 'btn small', href: `#/einrichtung/${k}` }, ok ? T`Ändern` : T`Nachholen`)), privat = !S.owner.use || S.owner.use === 'privat';
      fill(body, intro(T`Deine Knipsrunde ist bereit`, T`Alles lässt sich später unter „Server“ ändern.`),
        h('div', { class: 'panel steps2' }, row('name', true, S.name || 'Knipsrunde', T`Name`), row('erreichbar', Boolean(S.address), S.address ? T`Von unterwegs erreichbar` : T`Nur im Heimnetz`, S.address || T`Gäste brauchen dein WLAN.`),
          row('passkey', c.passkeys.length > 0, c.passkeys.length ? plural(c.passkeys.length, T`Passkey`, T`Passkeys`) : T`Noch kein Passkey`, c.passkeys.length ? c.passkeys.map((p) => p.name).join(', ') : c.ha ? T`Du meldest dich über Home Assistant an.` : T`Du meldest dich mit dem Passwort an.`),
          row('vorgaben', true, w.filter === 'aus' ? T`Bilderfilter aus` : T`Bilderfilter an`, w.months ? T`Löschen nach ${w.months} Monaten` : T`Kein automatisches Löschen`), row('recht', S.law || privat, S.law ? T`Impressum und Datenschutz` : privat ? T`Private Nutzung` : T`Impressum und Datenschutz fehlen`, S.law ? T`Veröffentlicht` : privat ? T`Ohne Impressum` : T`Für Vereine und Firmen wichtig.`)),
        h('p', { class: 'note small' }, T`Tipp: Sichere den Datenordner der Knipsrunde regelmäßig mit. Darin liegen alle Originale und Einstellungen.`));
      fill(foot, h('div', {}, btn(T`Zurück`, () => go('recht'), { ic: 'back' }), h('a', { class: 'btn main', href: S.events ? '#/' : '#/neu' }, S.events ? T`Zu den Veranstaltungen` : T`Erste Veranstaltung planen`)));
    },
  };
  await VIEW[key]();
}

/** Seite hinter dem Geräte-Link: anmelden, dann einen Passkey anlegen */
export async function deviceView(app, token, more) {
  const card = (...x) => fill(app, h('div', { class: 'welcome' }, h('div', { class: 'stack' }, h('h1', {}, T`Dieses Gerät anmelden`)), h('div', { class: 'stack glass' }, x)));
  document.title = T`Dieses Gerät anmelden`;
  try {
    if (token !== 'ok') { await api('POST', `/api/admin/geraet/${encodeURIComponent(token || '-')}`); history.replaceState(null, '', `#/geraet/ok${more ? '/weiter' : ''}`); }
  } catch (e) { card(h('p', {}, e.message), h('a', { class: 'btn wide', href: '#/' }, T`Zur Anmeldung`)); return; }
  const c = await api('GET', K).catch(() => null);
  if (!c) { location.hash = '#/'; return; }
  const on = more && c.boss, end = (t) => card(h('p', {}, h('b', {}, t)), on ? h('a', { class: 'btn main wide', href: '#/einrichtung/passkey' }, T`Weiter mit der Einrichtung`) : [h('p', { class: 'small soft' }, T`Du kannst diese Seite schließen oder gleich hier weitermachen.`), h('a', { class: 'btn main wide', href: '#/' }, T`Verwaltung öffnen`)]);
  if (!canPasskey()) { end(T`Du bist angemeldet. Passkeys kann dieser Browser nicht.`); return; }
  card(h('p', {}, T`Du bist angemeldet. Lege jetzt einen Passkey an, dann brauchst du hier nie wieder ein Passwort.`),
    btn(T`Passkey anlegen`, attempt(async () => { try { await createPasskey(false); end(T`Fertig. Ab jetzt meldest du dich hier mit Gesicht, Fingerabdruck oder PIN an.`); } catch (e) { if (!e.data?.already) throw e; end(T`Hier gilt schon ein Passkey. Dein Passwort-Manager hat ihn von einem anderen Gerät übernommen.`); } }), { ic: 'key', cls: 'main wide' }), managers(false), h('a', { class: 'btn wide', href: on ? '#/einrichtung/passkey' : '#/' }, T`Ohne Passkey weiter`));
}

// Admins einer Veranstaltung: einladen, entfernen, und die Seite zum Annehmen der Einladung
import { T } from './i18n.js';
import { api, ask, attempt, avatar, btn, copy, day, dayTime, fill, h, icon, iconBtn, plural, shareLink, sheet, toast } from './common.js';
import { guestAdmins } from './gast.js';
import { newPassword, pwField, sure, userField } from './konto.js';

function linkSheet(name, r, reset, event) {
  sheet(reset ? T`Neues Passwort für ${name}` : T`Einladung für ${name}`, h('p', {}, reset ? T`Schick ${name} diesen Link. Damit lässt sich einmal ein neues Passwort festlegen, einen Tag lang.` : T`Schick ${name} diesen Link. Er gilt einmal und sieben Tage lang.`),
    h('div', { class: 'qr' }, h('img', { src: r.qr, alt: T`QR-Code der Einladung` })), h('p', { class: 'small link' }, r.link),
    h('div', { class: 'two' }, btn(T`Teilen`, () => shareLink(T`Admin für ${event}`, r.link), { ic: 'share', cls: 'main' }), btn(T`Kopieren`, () => copy(r.link), { ic: 'copy' })),
    h('p', { class: 'small soft' }, T`Aus Sicherheitsgründen siehst du den Link nur jetzt. Wer ihn hat, bekommt den Zugang. Schick ihn also nur an ${name} selbst.`));
}
export function adminsView(url, event) {
  const el = h('div', { class: 'cols' }, h('p', { class: 'soft' }, T`Lädt …`));
  let L;
  const draw = () => fill(el,
    h('div', { class: 'panel' }, h('h2', {}, T`Admins dieser Veranstaltung`), h('p', { class: 'small soft' }, T`Sie sehen und verwalten nur „${event.name}“. Andere Veranstaltungen, den Drucker und das Löschen der Veranstaltung behältst du.`),
      h('div', { class: 'rank' }, avatar(T`Du`), h('div', { class: 'grow' }, h('b', {}, T`Du`), h('span', { class: 'role' }, icon('key'), T`Hauptverwaltung`), h('p', { class: 'small soft' }, T`Darf alles, auch löschen und Admins einladen.`))),
      L.admins.length ? h('div', {}, L.admins.map((a) => h('div', { class: 'rank' }, avatar(a.name), h('div', { class: 'grow' }, h('b', {}, a.name), h('span', { class: 'role' }, icon('key'), T`Admin`), h('p', { class: 'small soft link' }, a.guest ? T`Über die Gästeliste, ohne Passwort` : a.user), h('p', { class: 'small soft' }, a.seen ? T`Zuletzt aktiv: ${dayTime(a.seen)} Uhr` : T`Gerade nirgends angemeldet`)),
        !a.guest && iconBtn('key', T`Neues Passwort für ${a.name}`, attempt(async () => { linkSheet(a.name, await sure(() => api('POST', url(`/admins/${a.id}/passwort`))), true, event.name); await load(); })),
        iconBtn('trash', T`${a.name} entfernen`, attempt(async () => { if (await ask(T`${a.name} entfernen?`, T`Der Zugang zu dieser Veranstaltung endet sofort. Ohne weitere Veranstaltung wird auch das Konto gelöscht. Bilder bleiben erhalten.`, T`Entfernen`)) { L = await api('DELETE', url(`/admins/${a.id}`)); draw(); } })))))
        : h('p', { class: 'soft' }, T`Noch niemand. Zurzeit verwaltest nur du diese Veranstaltung.`)),
    h('div', { class: 'stack' }, guestAdmins(url, L.guests, (r) => { L = r; draw(); }), h('div', { class: 'panel', 'data-tour': 'admin' }, h('h2', {}, T`Jemand anderen einladen`), h('p', { class: 'small soft' }, T`Du bekommst einen Link zum Weiterschicken. Das Passwort legt die Person selbst fest.`), inviteForm()),
      L.others.length > 0 && h('div', { class: 'panel' }, h('h2', {}, T`Schon Admin bei einer anderen Veranstaltung`), h('div', {}, L.others.map((o) => h('div', { class: 'rank' }, avatar(o.name), h('div', { class: 'grow' }, h('b', {}, o.name), h('p', { class: 'small soft link' }, o.user)), btn(T`Hinzufügen`, attempt(async () => { L = await sure(() => api('POST', url('/admins'), { id: o.id })); draw(); toast(T`${o.name} ist jetzt Admin`); }), { cls: 'small' }))))),
      L.invites.length > 0 && h('div', { class: 'panel' }, h('h2', {}, T`Offene Einladungen`), h('div', {}, L.invites.map((i) => h('div', { class: 'rank' }, h('div', { class: 'grow' }, h('b', {}, i.name), h('p', { class: 'small soft' }, i.reset ? T`Neues Passwort, gilt bis ${dayTime(i.expires)} Uhr` : T`Gilt bis ${dayTime(i.expires)} Uhr`)), btn(T`Zurückziehen`, attempt(async () => { L = await api('DELETE', url(`/einladungen/${i.id}`)); draw(); }), { cls: 'small' })))))));
  function inviteForm() {
    const n = h('input', { required: true, maxlength: 40, autocomplete: 'off' });
    return h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); const name = n.value.trim(); linkSheet(name, await sure(() => api('POST', url('/admins/einladen'), { name })), false, event.name); await load(); }) }, h('label', { class: 'f' }, T`Name`, n), btn(T`Einladung erstellen`, null, { type: 'submit', ic: 'plus', cls: 'main' }));
  }
  const load = async () => { L = await api('GET', url('/admins')); draw(); };
  attempt(load)();
  return el;
}
/** Seite hinter dem Einladungslink */
export async function inviteView(app, token, done) {
  const u = `/api/admin/einladung/${encodeURIComponent(token || '')}`;
  document.title = T`Einladung`;
  let i; try { i = await api('GET', u); } catch (e) { fill(app, h('div', { class: 'welcome' }, h('h1', {}, T`Einladung`), h('div', { class: 'stack glass' }, h('p', {}, e.message), btn(T`Zur Anmeldung`, done, { cls: 'main wide' })))); return; }
  const err = h('p', { role: 'alert', hidden: true }), send = (get) => async (e) => { e?.preventDefault?.(); err.hidden = true; try { await api('POST', u, get()); toast(T`Willkommen in der Verwaltung`); done(); } catch (x) { err.textContent = x.message; err.hidden = false; } };
  const head = (h1, p) => h('div', { class: 'stack' }, h('h1', {}, h1), h('p', {}, p));
  if (i.boss) { fill(app, h('div', { class: 'welcome' }, head(T`Einladung für ${i.name}`, T`Du bist hier als Hauptverwaltung angemeldet. Dieser Link ist für ${i.name} gedacht, schick ihn einfach weiter.`), h('div', { class: 'stack glass' }, btn(T`Zur Verwaltung`, done, { cls: 'main wide' })))); return; }
  if (i.reset) { const pw = newPassword(() => [i.user, i.name]); fill(app, h('form', { class: 'welcome', onsubmit: send(() => ({ password: pw.get() })) }, head(T`Neues Passwort`, T`Für ${i.user}. Alle anderen Geräte werden dabei abgemeldet.`), h('div', { class: 'stack glass' }, h('input', { type: 'text', value: i.user, autocomplete: 'username', hidden: true }), pw.el, err, btn(T`Speichern`, null, { type: 'submit', cls: 'main wide' })))); return; }
  if (i.me) { fill(app, h('div', { class: 'welcome' }, head(i.event, T`${i.me}, du sollst diese Veranstaltung mitverwalten.`), h('div', { class: 'stack glass' }, err, btn(T`Annehmen`, send(() => ({ mine: true })), { cls: 'main wide' })))); return; }
  const name = h('input', { required: true, maxlength: 40, value: i.name, autocomplete: 'name' }), user = userField({ maxlength: 200 }), pw = newPassword(() => [user.value, name.value]), old = pwField('current-password');
  let has = false; const body = h('div', { class: 'stack glass' });
  const draw = () => fill(body, !has && h('label', { class: 'f' }, T`Dein Name`, name), h('label', { class: 'f' }, T`Benutzername`, !has && h('small', {}, T`Frei wählbar, zum Beispiel dein Vorname.`), user), has ? h('label', { class: 'f' }, T`Passwort`, old.el) : pw.el, err,
    btn(has ? T`Anmelden und annehmen` : T`Zugang anlegen`, null, { type: 'submit', cls: 'main wide' }), btn(has ? T`Ich habe noch keinen Zugang` : T`Ich habe schon einen Zugang`, () => { has = !has; err.hidden = true; draw(); }, { cls: 'wide' }));
  draw();
  fill(app, h('form', { class: 'welcome', onsubmit: send(() => ({ user: user.value, name: name.value, password: has ? old.input.value : pw.get() })) }, head(i.event, T`Du wirst Admin dieser Veranstaltung. Lege dafür deinen Zugang fest.`), body));
}

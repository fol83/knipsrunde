// Einen Gast in der Verwaltung berichtigen: Name, Alter, Adminrechte
import { T } from './i18n.js';
import { api, ask, attempt, avatar, btn, h, icon, plural, sheet, toast } from './common.js';
import { sure } from './konto.js';

/** Was der Admin eingetragen hat. null: gilt, was der Gast selbst bestätigt hat */
export const AGES = [[null, T`Wie selbst angegeben`], [0, T`Kind, unter 12`], [12, T`Jugendlich, 12 bis 15`], [16, T`Jugendlich, 16 oder 17`], [18, T`Erwachsen`]];
export const ageTag = (g) => (g.ageset === null || g.ageset === undefined ? null : h('p', { class: 'small', style: 'font-weight:600' }, AGES.find(([a]) => a === g.ageset)[1]));
/** Rechte geben oder nehmen. Liefert den neuen Stand oder nichts, wenn abgebrochen wurde. */
export async function setAdmin(url, g, on) {
  if (!await ask(on ? T`${g.name} zum Admin machen?` : T`${g.name} die Adminrechte entziehen?`, on ? T`${g.name} kann dann diese Veranstaltung verwalten, alle Bilder sehen, freigeben und löschen. Auf dem Handy erscheint sofort der Knopf „Verwalten“, ein Passwort ist nicht nötig.` : T`Der Zugang zur Verwaltung endet sofort. Als Gast bleibt ${g.name} dabei.`, on ? T`Zum Admin machen` : T`Entziehen`)) return null;
  const r = await sure(() => api('PUT', url(`/guests/${g.id}/admin`), { on })); toast(on ? T`${g.name} ist jetzt Admin` : T`${g.name} ist kein Admin mehr`); return r;
}
/** boss: darf Adminrechte vergeben, done bekommt die neue Rangliste */
export function guestSheet(url, g, event, boss, done, remove) {
  const name = h('input', { required: true, maxlength: 30, value: g.name }), age = h('select', {}, AGES.map(([v, n]) => h('option', { value: v ?? '', selected: v === (g.ageset ?? null) }, n)));
  const d = sheet(g.name, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); const r = await api('PATCH', url(`/guests/${g.id}`), { name: name.value, age: age.value === '' ? null : Number(age.value) }); d.close(); toast(T`Gespeichert`); done(r.ranking); }) },
    h('label', { class: 'f' }, T`Name`, name),
    h('label', { class: 'f' }, T`Alter`, h('small', {}, event.age > 0 ? T`Diese Veranstaltung ist ab ${event.age} Jahren. Wer jünger eingetragen ist, kommt nicht mehr hinein.` : T`Bilder ab 18 sehen nur Erwachsene.`), h('small', {}, T`Deine Angabe geht vor. Der Gast kann sie nicht selbst ändern.`), age),
    btn(T`Speichern`, null, { type: 'submit', cls: 'main wide' })),
  h('div', { class: 'stack', style: 'gap:8px' }, boss && (g.ageset ?? 18) >= 18 && btn(g.adm ? T`Adminrechte entziehen` : T`Zum Admin machen`, attempt(async () => { if (await setAdmin(url, g, !g.adm)) { d.close(); done(); } }), { ic: 'key', cls: 'wide' }), btn(T`${g.name} entfernen`, () => { d.close(); remove(); }, { ic: 'trash', cls: 'danger wide' })));
}
/** Unter „Admins“: alle Gäste mit Schalter */
export function guestAdmins(url, list, changed) {
  const box = h('div', { class: 'guestpick' }), q = h('input', { type: 'search', placeholder: T`Gast suchen`, 'aria-label': T`Gast suchen`, autocomplete: 'off', oninput: () => draw() });
  const draw = () => { const w = q.value.trim().toLowerCase(), hit = list.filter((g) => g.name.toLowerCase().includes(w)); box.replaceChildren(...(hit.length ? hit : []).map((g) => h('label', { class: 'switch' }, h('span', { class: 'row', style: 'gap:12px;flex-wrap:nowrap' }, avatar(g.name), h('span', {}, g.name, h('small', {}, g.boss ? T`Hauptverwaltung` : g.child ? T`Kind oder jugendlich` : plural(g.media, T`Bild`, T`Bilder`)))),
    g.boss ? icon('key') : h('input', { type: 'checkbox', role: 'switch', 'aria-label': T`${g.name} ist Admin`, checked: g.on, disabled: g.child, onchange: attempt(async (e) => { const el = e.target, on = el.checked; el.checked = !on; const r = await setAdmin(url, g, on); if (r) changed(r); }) })))); if (!hit.length) box.append(h('p', { class: 'soft' }, T`Niemand gefunden.`)); };
  draw();
  return h('div', { class: 'panel', 'data-tour': 'gastadmin' }, h('h2', {}, T`Gäste als Admin`), h('p', { class: 'small soft' }, T`Schalte ein, wer mitverwalten soll. Das wirkt sofort und lässt sich jederzeit zurücknehmen.`), list.length > 8 && q, list.length ? box : h('p', { class: 'soft' }, T`Sobald jemand mitmacht, steht er hier.`));
}

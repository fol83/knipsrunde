// Als Admin selbst mitfeiern: ein Tipp, und die Gäste-App öffnet sich unter dem eigenen Namen
import { T } from './i18n.js';
import { api, at, attempt, avatar, btn, fill, h, icon, inHa, plural, sheet } from './common.js';

/** Anmelden und öffnen. In Home Assistant geht das nur in einem eigenen Fenster, das sofort aufgehen muss, sonst blockiert es der Browser. */
const enter = (D, body, done) => attempt(async () => {
  const w = inHa ? open('about:blank', '_blank') : null;
  let r; try { r = await api('POST', `/api/e/${D.event.code}/selbst`, body); } catch (e) { w?.close(); throw e; }
  D.self = { in: r.id, name: r.name, free: false }; done?.();
  if (w) { w.opener = null; w.location.replace(at(r.path)); } else if (inHa) sheet(T`Du bist dabei als ${r.name}`, h('a', { class: 'btn main wide', href: r.path }, T`Gäste-App öffnen`)); else location.href = r.path;
});
/** Beim ersten Mal: Wer bist du? */
function choose(D, done) {
  const name = h('input', { required: true, maxlength: 30, autocomplete: 'given-name', value: D.self.free ? D.self.name : '' }), others = D.ranking.filter((g) => g.id !== D.self.in);
  const d = sheet(T`Selbst mitmachen`, h('p', {}, T`Du brauchst keinen Code. Beim nächsten Mal genügt ein Tipp, auch auf deinen anderen Geräten.`),
    others.length > 0 && h('div', { class: 'stack', style: 'gap:8px' }, h('h3', {}, T`Schon dabei? Wähle dich aus`), h('div', { class: 'whoami' }, others.map((g) => h('button', { type: 'button', class: 'btn', onclick: enter(D, { guest: g.id }, () => { d.close(); done(); }) }, avatar(g.name), h('span', { class: 'grow' }, h('b', {}, g.name), h('small', {}, plural(g.media, T`Bild`, T`Bilder`))))))),
    h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); enter(D, { name: name.value }, () => { d.close(); done(); })(); } }, others.length > 0 && h('h3', {}, T`Noch nicht dabei?`), h('label', { class: 'f' }, T`Dein Name`, name), btn(T`Mitmachen`, null, { type: 'submit', cls: 'main wide' })));
}
/** Zeile für Übersicht und Gästeansicht */
export function selfRow(D) {
  const el = h('div', { class: 'panel selfrow', 'data-tour': 'selbst' });
  const draw = () => { const s = D.self, my = D.ranking.find((g) => g.id === s.in);
    fill(el, s.in ? avatar(s.name) : icon('camera'), h('div', { class: 'grow' }, h('b', {}, s.in ? T`Du bist dabei als ${s.name}` : T`Feierst du mit?`), h('p', { class: 'small soft' }, s.in ? [plural(my?.media || 0, T`Bild`, T`Bilder`), ' ', h('button', { type: 'button', class: 'linkbtn', onclick: () => choose(D, draw) }, T`Nicht du?`)] : T`Knipse selbst mit, ohne Code und ohne zweite Anmeldung.`)),
      s.in ? btn(T`Gäste-App öffnen`, enter(D, {}, draw), { cls: 'main' }) : btn(s.free ? T`Mitmachen als ${s.name}` : T`Selbst mitmachen`, s.free ? enter(D, { name: s.name }, draw) : () => choose(D, draw), { cls: 'main' })); };
  draw(); return el;
}

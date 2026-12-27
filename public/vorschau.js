// Gästeansicht in einem Fenster der Verwaltung, dazu ein QR-Code für das eigene Handy
import { T } from './i18n.js';
import { btn, copy, h, icon, inHa, sheet } from './common.js';

export function guestPreview(D) {
  const e = D.event, side = h('div', { class: 'stack' }, h('div', { class: 'qr' }, h('img', { src: D.qr, alt: T`QR-Code zur Veranstaltung` }), h('b', {}, T`Mit dem Handy testen`)),
    h('p', { class: 'small' }, T`Scanne den Code mit der Kamera. So siehst du alles genau wie deine Gäste, auch die Kamera und das Hochladen.`),
    D.lanOnly && h('p', { class: 'note small' }, T`Das Handy muss dafür im selben WLAN sein wie der Server.`),
    e.codeword && h('p', { class: 'small' }, T`Codewort: `, h('b', {}, e.codeword)),
    h('div', { class: 'row' }, btn(T`Link kopieren`, () => copy(D.join), { ic: 'copy', cls: 'small' }), h('a', { class: 'btn small', href: `/e/${e.code}`, target: '_blank' }, icon('show'), T`Großes Fenster`)),
    h('p', { class: 'small soft' }, T`Machst du hier mit, erscheinst du als Gast in der Liste. Unter „Gästeliste“ kannst du dich wieder entfernen.`));
  // In Home Assistant liegt die Gäste-App unter einer anderen Adresse und lässt sich deshalb nicht einbetten
  const d = inHa ? sheet(T`So sehen es die Gäste`, h('p', { class: 'note small' }, T`In Home Assistant geht die Vorschau nicht im Fenster. Nimm das Handy oder „Großes Fenster“.`), side)
    : sheet(T`So sehen es die Gäste`, h('div', { class: 'viewcols' }, h('div', {}, h('iframe', { class: 'device', src: `/e/${e.code}?lokal=1`, title: T`Gästeansicht`, allow: 'camera; fullscreen; web-share; clipboard-write' })), side));
  if (!inHa) d.classList.add('asview');
}

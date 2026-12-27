// Slideshow als Video abspielen und an einen AirPlay- oder Google-Cast-Bildschirm übergeben. Der Bildschirm holt den Strom danach selbst.
import { T } from './i18n.js';
import { $, castButton, fill, h } from './common.js';
const src = location.pathname.replace(/\/[^/]*$/, '/index.m3u8'), msg = h('p', { class: 'note', hidden: true, role: 'status' }), say = (t) => { msg.textContent = t; msg.hidden = !t; };
const v = h('video', { controls: true, playsinline: true, muted: true, autoplay: true, 'x-webkit-airplay': 'allow' });
document.title = T`Slideshow senden`;
const can = v.canPlayType('application/vnd.apple.mpegurl');
fill($('#app'), h('h1', {}, T`Slideshow senden`), v, msg, can && h('div', { class: 'row' }, castButton(v, 'main')),
  h('div', { class: 'panel' }, h('h2', {}, T`So geht’s`), h('ol', { class: 'steps' }, h('li', {}, T`Warte, bis das Bild läuft, und tippe auf den Knopf.`), h('li', {}, T`Wähle deinen Fernseher, dein Apple TV oder deinen Beamer mit AirPlay aus.`), h('li', {}, T`Danach kannst du dein Handy normal weiter benutzen. Lass diese Seite dabei offen.`)),
    h('p', { class: 'small soft' }, T`Neue Bilder erscheinen nach etwa 20 Sekunden. Handy, Bildschirm und Server müssen sich erreichen können, am einfachsten im selben WLAN. Fernbedienung, Countdown und Fotowand gibt es nur im Browser des Bildschirms.`)));
if (!can) say(T`Dieser Browser kann den Videostrom nicht abspielen. Nimm Safari auf iPhone, iPad oder Mac.`);
else {
  let tries = 0; const start = () => { v.src = `${src}?${Date.now()}`; v.play().catch(() => {}); };
  v.addEventListener('error', () => { if (++tries > 6) say(T`Die Übertragung lässt sich nicht starten. Lade die Seite neu.`); else { say(T`Die Übertragung startet noch …`); setTimeout(start, 3000); } });
  v.addEventListener('playing', () => { tries = 0; say(''); }); start();
}

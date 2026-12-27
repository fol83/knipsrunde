// Verwaltung: Speicherkarte für einen Raspberry Pi 5 vorbereiten
import { T } from './i18n.js';
import { btn, fill, h, icon, inHa, sheet, toast } from './common.js';
import { piFiles, safeUrl } from './raspi-dateien.js';

const save = (name, text) => { const u = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' })); h('a', { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
export function piSheet(address) {
  const direct = document.querySelector('meta[name=direkt]')?.content || '', home = /^http:/.test(direct) ? direct : inHa ? '' : location.origin, o = { role: 'anzeige', url: home || address || '', wifi: '', wifiPw: '', password: '', hd: true };
  const inp = (k, more = {}) => h('input', { value: o[k], autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: (e) => { o[k] = e.target.value; }, ...more }), box = h('div', { class: 'stack' }), li = (...x) => h('li', {}, ...x);
  const roles = h('div', { class: 'choices', role: 'radiogroup', 'aria-label': T`Aufgabe` }, [['anzeige', T`Nur anzeigen`, T`Hängt am Fernseher, Beamer oder Monitor und zeigt die Slideshow dieser Knipsrunde.`], ['server', T`Nur Server`, T`Die Knipsrunde läuft auf dem Raspberry Pi, zum Beispiel neben dem Router.`], ['beides', T`Server und Anzeige`, T`Alles in einem Gerät: Knipsrunde und Slideshow über HDMI.`]].map(([k, n, i]) => h('label', {}, h('input', { type: 'radio', name: 'pirolle', checked: k === o.role, onchange: () => { o.role = k; draw(); } }), h('span', {}, h('b', {}, n), h('small', {}, i)))));
  const get = () => { if (o.role === 'anzeige' && !safeUrl(o.url)) { toast(T`Trage die Adresse deiner Knipsrunde ein.`, true); return; } if (o.wifiPw && o.wifiPw.length < 8) { toast(T`Ein WLAN-Passwort hat mindestens 8 Zeichen.`, true); return; } const f = piFiles(o); save('user-data', f['user-data']); setTimeout(() => save('network-config', f['network-config']), 400); };
  function draw() {
    const server = o.role !== 'anzeige', n = o.role === 'anzeige' ? 'knipsrunde-bild' : 'knipsrunde';
    fill(box, !server && h('label', { class: 'f' }, T`Adresse dieser Knipsrunde`, h('small', {}, T`Am besten die Adresse im Heimnetz, dann läuft die Slideshow auch ohne Internet.`), inp('url', { inputmode: 'url' })),
      h('div', { class: 'two' }, h('label', { class: 'f' }, T`WLAN-Name`, h('small', {}, T`Leer lassen bei Netzwerkkabel`), inp('wifi', { maxlength: 32 })), h('label', { class: 'f' }, T`WLAN-Passwort`, h('small', {}, T`Bleibt in deinem Browser`), inp('wifiPw', { maxlength: 63 }))),
      h('details', {}, h('summary', {}, T`Weitere Einstellungen`), h('div', { class: 'stack', style: 'padding-top:12px' }, o.role !== 'server' && h('label', { class: 'switch' }, h('span', {}, T`Bild in Full HD`, h('small', {}, T`Läuft flüssiger als 4K und reicht auf Fernsehern und Beamern.`)), h('input', { type: 'checkbox', checked: o.hd, onchange: (e) => { o.hd = e.target.checked; } })), h('label', { class: 'f' }, T`Passwort für die Fernwartung`, h('small', {}, T`Nur nötig, wenn du dich per SSH als „runde“ anmelden willst. Leer heißt: keine Anmeldung möglich, das ist am sichersten.`), inp('password', { maxlength: 60 })))),
      h('h3', {}, T`So geht es`), h('ol', { class: 'steps' },
        li(T`Karte beschreiben: Im Raspberry Pi Imager „Raspberry Pi 5“ wählen, dann „Raspberry Pi OS (other)“ und „Raspberry Pi OS Lite (64-bit)“. Die Anpassungen überspringen, die kommen aus den Dateien hier.`, ' ', h('a', { href: 'https://www.raspberrypi.com/software/', target: '_blank', rel: 'noopener' }, T`Imager laden`)),
        li(T`Karte einmal herausziehen und wieder einstecken. Es erscheint ein Laufwerk „bootfs“.`),
        li(server ? T`Diese drei Dateien laden und auf „bootfs“ kopieren. Die vorhandenen ersetzen, die Namen nicht ändern.` : T`Diese zwei Dateien laden und auf „bootfs“ kopieren. Die vorhandenen ersetzen, die Namen nicht ändern.`, h('div', { class: 'row', style: 'padding-top:8px' }, btn(T`Dateien laden`, get, { ic: 'download', cls: 'main' }), server && h('a', { class: 'btn', href: '/api/admin/server/knipsrunde.tar.gz' }, icon('download'), T`App-Paket laden`))),
        li(server ? T`Karte in den Raspberry Pi, Netzteil anschließen, 20 bis 30 Minuten warten. Er startet dabei einmal neu.` : T`Karte in den Raspberry Pi, HDMI und Netzteil anschließen, etwa 10 Minuten warten. Er startet dabei einmal neu.`),
        server ? li(T`Danach im selben Netz öffnen: `, h('b', { class: 'link' }, `http://${n}.local:8430`)) : li(T`Den Code vom Bildschirm hier in deiner Veranstaltung unter „Slideshow“ eingeben. Nach einem Stromausfall geht es ohne neuen Code weiter.`)),
      server && h('p', { class: 'note small' }, T`Für eine echte Feier gehören die Bilder auf eine SSD, Speicherkarten gehen unter Dauerlast eher kaputt. Der Imager beschreibt auch eine SSD am USB-Anschluss, der Raspberry Pi 5 startet davon.`),
      h('p', { class: 'small soft' }, T`Das WLAN-Passwort steht danach auf der Karte. Gib sie nicht aus der Hand.`));
  }
  draw(); return sheet(T`Raspberry Pi 5 einrichten`, h('div', { class: 'stack' }, roles, box));
}

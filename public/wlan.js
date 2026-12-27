// Feiern nur im eigenen WLAN: was Gäste brauchen, warum das Gäste-WLAN meist nicht reicht, und die passende Firewallregel
import { T } from './i18n.js';
import { h } from './common.js';

export function wlanHelp(open = false) {
  const direct = document.querySelector('meta[name=direkt]')?.content || (/^[\d.]+$/.test(location.hostname) ? location.origin : ''), u = direct ? new URL(direct) : null;
  const row = (a, b) => h('tr', {}, h('td', {}, a), h('td', {}, b)), li = (...x) => h('li', {}, ...x);
  return h('details', { open }, h('summary', {}, T`Nur im WLAN feiern: Gäste-WLAN, VLAN und Firewall`), h('div', { class: 'stack small', style: 'padding-top:12px;gap:12px' },
    h('p', {}, T`Ohne Internetadresse erreichen nur Geräte die Knipsrunde, die im selben Netz sind wie der Server. Deine Gäste müssen also in dein WLAN. Mobile Daten reichen nicht.`),
    h('p', {}, h('b', {}, T`Gäste-WLAN: `), T`Es trennt Gäste absichtlich von deinem Heimnetz, auch vom Server. Deshalb klappt es dort nur auf einem dieser Wege:`),
    h('ol', { class: 'steps' }, li(h('b', {}, T`Internetadresse einrichten. `), T`Der einfachste und sicherste Weg: Gäste bleiben im Gäste-WLAN oder nutzen mobile Daten, und dein Heimnetz bleibt zu.`),
      li(h('b', {}, T`Eine Ausnahme in der Firewall. `), T`Wenn dein Router VLANs und eigene Regeln kann, zum Beispiel UniFi, OPNsense oder MikroTik. Erlaube genau diese eine Verbindung:`),
      li(h('b', {}, T`Den Server ins Gästenetz stellen. `), T`Nur sinnvoll mit einem eigenen kleinen Rechner für die Knipsrunde. Ein NAS mit privaten Daten gehört nicht dorthin.`)),
    h('table', { class: 'ruletable' }, h('tbody', {}, row(T`Aktion`, T`Erlauben`), row(T`Von`, T`Gäste-Netz (VLAN der Gäste)`), row(T`Nach`, u ? T`${u.hostname}, nur dieser Server` : T`IP-Adresse des Servers, nur dieses eine Gerät`), row(T`Protokoll und Port`, `TCP ${u ? u.port || '80' : '8430'}`), row(T`Reihenfolge`, T`Vor der Regel, die Gäste vom Heimnetz aussperrt`), row(T`Rückrichtung`, T`Nur Antworten auf bestehende Verbindungen, sonst nichts`))),
    h('ul', { class: 'plain' }, li(T`Gib dem Server im Router eine feste IP-Adresse, sonst läuft die Regel irgendwann ins Leere.`), li(T`Nutze im Gästenetz die IP-Adresse. Namen wie „nas.local“ funktionieren über Netzgrenzen hinweg meist nicht.`), li(T`Öffne nie das ganze Heimnetz für Gäste und nie die Verwaltungsseite deines NAS.`), li(T`Viele einfache Router, auch die FRITZ!Box, kennen für ihr Gäste-WLAN keine solche Ausnahme. Nimm dann den ersten Weg.`)),
    h('a', { href: '/hilfe#netzwerk', target: '_blank' }, T`Mehr dazu in der Hilfe`)));
}

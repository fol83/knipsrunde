// Verwaltung: Chromecast, Apple TV und AirPlay-Fernseher vom Server aus bedienen. Geht in jedem Browser.
import { T } from './i18n.js';
import { api, ask, attempt, btn, dayTime, fill, h, icon, iconBtn, sheet, toast } from './common.js';

const WHY = { weg: T`Antwortet nicht. Ist das Gerät eingeschaltet und im selben Netz?`, koppeln: T`Dieses Gerät muss einmal gekoppelt werden.`, abgelehnt: T`Das Gerät hat die Übertragung abgelehnt.`, fehler: T`Das Bild kommt dort nicht an. Der Fernseher muss die Adresse der Knipsrunde erreichen können.` };
const KIND = { cast: 'Google Cast', airplay: 'AirPlay' };

export function screenPanel(url) {
  let D = null, looking = false; const box = h('div', { class: 'stack' }), browsers = h('div', { class: 'stack' });
  const load = async () => { D = await api('GET', url('/schirme')); paint(); };
  const send = (x) => attempt(async () => { D = await api('POST', url(`/schirme/${x.id}`), { lang: document.documentElement.lang }); paint(); });
  const end = (x) => attempt(async () => { D = await api('POST', url(`/schirme/${x.id}/ende`)); paint(); });
  const search = attempt(async () => { looking = true; paint(); try { D = await api('POST', url('/schirme/suche')); if (!D.found) toast(T`Keinen Bildschirm gefunden. Du kannst die IP-Adresse eintragen.`, true); } finally { looking = false; paint(); } });
  const byIp = () => {
    const ip = h('input', { required: true, inputmode: 'decimal', placeholder: '192.168.1.50', autocomplete: 'off', 'aria-label': T`IP-Adresse` }), go = btn(T`Hinzufügen`, null, { type: 'submit', cls: 'main wide' });
    const d = sheet(T`Bildschirm hinzufügen`, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); go.disabled = true; try { D = await api('POST', url('/schirme/suche'), { ip: ip.value.trim() }); paint(); if (!D.found) throw new Error(T`Unter dieser Adresse antwortet kein Chromecast und kein AirPlay-Gerät.`); d.close(); } finally { go.disabled = false; } }) },
      h('label', { class: 'f' }, T`IP-Adresse`, h('small', {}, T`Steht am Fernseher in den Netzwerkeinstellungen oder im Router.`), ip), go));
  };
  const pair = (x) => attempt(async () => {
    toast(T`Der Fernseher zeigt gleich eine PIN …`); await api('POST', url(`/schirme/${x.id}/koppeln`));
    const pin = h('input', { required: true, inputmode: 'numeric', pattern: '[0-9]{4,8}', maxlength: 8, autocomplete: 'one-time-code', class: 'code', 'aria-label': T`PIN` });
    const d = sheet(T`Mit ${x.name} koppeln`, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); D = await api('POST', url(`/schirme/${x.id}/koppeln`), { pin: pin.value }); d.close(); paint(); toast(T`Gekoppelt. Die Slideshow startet.`); await send(x)(); }) }, h('p', {}, T`Gib die PIN ein, die auf dem Bildschirm steht. Das ist nur einmal nötig.`), h('label', { class: 'f' }, T`PIN`, pin), btn(T`Koppeln und senden`, null, { type: 'submit', cls: 'main wide' })));
    pin.focus();
  });
  const drop = (x) => attempt(async () => { if (await ask(T`${x.name} entfernen?`, T`Der Bildschirm verschwindet aus der Liste. Du kannst ihn jederzeit wieder suchen.`, T`Entfernen`)) { D = await api('DELETE', url(`/schirme/${x.id}`)); paint(); } });
  /** Belegt eine andere Veranstaltung das Gerät, bleibt es dort. Die Hauptverwaltung kann es nach einer Rückfrage übernehmen. */
  const who = (x) => (x.by?.name ? T`Belegt durch „${x.by.name}“` : T`Belegt durch eine andere Veranstaltung`), since = (x) => x.since && T`verbunden seit ${dayTime(x.since)} Uhr`;
  const take = (x) => attempt(async () => { if (!await ask(T`${x.name} übernehmen?`, T`Dort läuft gerade „${x.by?.name || ''}“. Die Slideshow endet dort und startet hier.`, T`Übernehmen`)) return; D = await api('POST', url(`/schirme/${x.id}`), { lang: document.documentElement.lang, nimm: true }); paint(); });
  const state = (x) => (x.state === 'startet' ? T`Verbindet, das dauert bis zu 30 Sekunden …` : x.state === 'laeuft' ? T`Slideshow läuft` : x.state === 'andere' ? [who(x), since(x)].filter(Boolean).join(', ') : x.error ? WHY[x.error] || WHY.fehler : [!x.paired && T`Noch nicht gekoppelt`, KIND[x.kind], /^AppleTV/.test(x.model) ? 'Apple TV' : x.model].filter(Boolean).join(', '));
  const row = (x) => h('div', { class: `row rank ${x.state === 'andere' ? 'taken' : ''}` }, icon(x.state === 'andere' ? 'lock' : 'tv'), h('div', { class: 'grow' }, h('b', {}, x.name), h('span', { class: `small ${x.error && !x.state ? 'warn' : 'soft'}`, style: 'display:block' }, state(x))),
    x.state === 'andere' ? D.boss && btn(T`Übernehmen`, take(x), { cls: 'small' }) : x.state === 'startet' || x.state === 'laeuft' ? btn(T`Stoppen`, end(x), { cls: 'small' }) : x.paired && x.error !== 'koppeln' ? btn(T`Senden`, send(x), { cls: 'small main' }) : D.boss && btn(T`Koppeln und senden`, pair(x), { cls: 'small main' }),
    D.boss && !x.state && iconBtn('close', T`${x.name} entfernen`, drop(x)));
  /** Bildschirme mit Browser: die eigenen und die, die schon anderswo laufen */
  const web = (x) => h('div', { class: `row rank ${x.by ? 'taken' : ''}` }, icon(x.by ? 'lock' : 'tv'), h('div', { class: 'grow' }, h('b', {}, x.dev || T`Bildschirm`), h('span', { class: 'small soft', style: 'display:block' }, [x.by ? who(x) : T`Slideshow läuft`, since(x)].filter(Boolean).join(', '))));
  function paint() {
    fill(browsers, (D.own.length > 0 || D.other.length > 0) && h('div', { class: 'stack', style: 'gap:0' }, D.own.map(web), D.other.map(web)), D.other.length > 0 && h('p', { class: 'small soft' }, T`Wer zuerst verbunden ist, behält das Gerät.`, ' ', D.boss ? h('a', { href: '#/server' }, T`Unter „Server“ ordnest du es neu zu.`) : T`Neu zuordnen kann es die Hauptverwaltung.`));
    fill(box, h('p', { class: 'small soft' }, T`Der Server schickt die Slideshow selbst hin. Das geht mit jedem Browser, auch Chrome und Edge unter Windows, und dein Gerät bleibt frei.`),
      D.list.map(row), looking && h('p', { class: 'small soft', role: 'status' }, T`Suche im Heimnetz …`),
      D.boss ? h('div', { class: 'row' }, btn(D.list.length ? T`Neu suchen` : T`Bildschirme suchen`, search, { ic: 'cast', cls: `small ${D.list.length ? '' : 'main'}`, disabled: looking }), btn(T`IP-Adresse eintragen`, byIp, { cls: 'small' })) : !D.list.length && h('p', { class: 'small soft' }, T`Die Hauptverwaltung kann hier Bildschirme hinzufügen.`),
      !D.airplay && h('p', { class: 'small soft' }, T`Apple TV und AirPlay kann dieser Server noch nicht selbst ansteuern. Dafür braucht er das aktuelle Installationspaket. Aus Safari geht es trotzdem.`),
      h('p', { class: 'small soft' }, T`Neue Bilder erscheinen nach etwa 20 Sekunden. Countdown und Fotowand gibt es nur im Browser des Bildschirms.`));
  }
  load().catch(() => {}); return { el: box, browsers, load };
}

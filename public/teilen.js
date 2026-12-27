// Einladung verschicken: über das Teilen-Menü des Geräts, per WhatsApp, E-Mail, SMS oder zum Kopieren
import { locale, T } from './i18n.js';
import { attempt, btn, copy, fill, h, icon, sheet } from './common.js';
const when = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }), days = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' });

/** file: liefert die Karte als Bild (freiwillig), word: Codewort im Text vorschlagen */
export function shareSheet(D, { file, title = D.event.name, word = true } = {}) {
  const e = D.event, touch = matchMedia('(pointer: coarse)').matches, multi = e.ends - e.starts > 864e5;
  let withWord = Boolean(e.codeword && word), pic = null, own = false;
  const build = () => [T`Du bist eingeladen: ${title}`, '', multi ? T`${days.format(e.starts)} bis ${days.format(e.ends)}` : when.format(e.starts), e.place, '', T`Hier geht es zu unseren gemeinsamen Bildern:`, D.join, withWord && T`Codewort: ${e.codeword}`].filter((x) => x !== false && x !== null && x !== undefined).join('\n').replace(/\n{3,}/g, '\n\n');
  const text = h('textarea', { rows: 9, maxlength: 1500, oninput: () => { own = true; links(); } }, build());
  const apps = h('div', { class: 'sendto' }), native = h('div', { class: 'stack', style: 'gap:8px' });
  const app = (name, href, ic, blank = true) => h('a', { class: 'btn', href, target: blank ? '_blank' : null, rel: 'noopener noreferrer' }, icon(ic), name);
  const save = () => { const u = URL.createObjectURL(pic); h('a', { href: u, download: pic.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60e3); };
  function links() {
    const t = encodeURIComponent(text.value), mail = encodeURIComponent(text.value.replace(/\n/g, '\r\n'));
    fill(apps, app('WhatsApp', `https://wa.me/?text=${t}`, 'share'), app(T`E-Mail`, `mailto:?subject=${encodeURIComponent(T`Einladung: ${title}`)}&body=${mail}`, 'card', false), touch && app('SMS', `sms:?&body=${t}`, 'share', false), app('Telegram', `https://t.me/share/url?url=${encodeURIComponent(D.join)}&text=${encodeURIComponent(text.value.replace(D.join, '').replace(/\n{3,}/g, '\n\n').trim())}`, 'share'),
      btn(T`Text kopieren`, () => copy(text.value, T`Text kopiert`), { ic: 'copy' }), btn(T`Nur Link kopieren`, () => copy(D.join), { ic: 'copy' }), pic && btn(T`Karte speichern`, save, { ic: 'download' }));
    const send = (files) => attempt(async () => { try { await navigator.share({ title, text: text.value, ...(files && { files }) }); } catch (x) { if (x.name !== 'AbortError') throw new Error(T`Teilen geht hier gerade nicht. Nimm einen der Knöpfe darunter.`); } });
    const can = pic && navigator.canShare?.({ files: [pic], text: 'x' });
    fill(native, navigator.share && [can && btn(T`Karte und Text teilen`, send([pic]), { ic: 'share', cls: 'main wide' }), btn(can ? T`Nur Text und Link teilen` : T`Teilen`, send(null), { ic: 'share', cls: can ? 'wide' : 'main wide' })]);
  }
  links();
  const d = sheet(T`Einladung verschicken`, D.lanOnly && h('p', { class: 'note small' }, T`Der Link geht zurzeit nur in deinem WLAN. Verschicke ihn erst, wenn deine Knipsrunde eine Internetadresse hat, sonst können deine Gäste ihn nicht öffnen.`),
    h('label', { class: 'f' }, T`Nachricht`, h('small', {}, T`Der Link steht schon drin. Du kannst alles ändern.`), text),
    e.codeword && h('label', { class: 'switch' }, h('span', {}, T`Codewort mitschicken`, h('small', {}, T`Sicherer ist es, das Codewort getrennt zu sagen.`)), h('input', { type: 'checkbox', checked: withWord, onchange: (x) => { withWord = x.target.checked; if (own) { const line = T`Codewort: ${e.codeword}`; text.value = withWord ? `${text.value.trimEnd()}\n${line}` : text.value.replace(line, '').trimEnd(); } else text.value = build(); links(); } })),
    native, apps, file && h('p', { class: 'small soft' }, T`WhatsApp, E-Mail und Telegram übernehmen über diese Knöpfe Text und Link, aber kein Bild. Speichere die Karte und hänge sie dort an, oder nimm auf dem Handy „Karte und Text teilen“.`));
  d.classList.add('wide');
  // Das Bild liegt schon bereit, wenn jemand auf „Teilen“ tippt. Sonst lehnt das Handy ab, weil der Tipp zu lange her ist.
  if (file) attempt(async () => { pic = await file(); if (d.isConnected) links(); })();
}

// Verwaltung der Fotobox und des Fotodruckers
import { T } from './i18n.js';
import { api, ask, attempt, btn, copy, fill, h, icon, iconBtn, sheet, time, toast } from './common.js';

const P = '/api/admin/drucker';
/** 10 × 15 cm statt jpn_hagaki_100x148mm */
function size(n) {
  const m = /_([\d.]+)x([\d.]+)(mm|in)$/.exec(n); if (!m) return n;
  const k = m[3] === 'in' ? 2.54 : 0.1, f = (x) => (Math.round(x * k * 10) / 10).toLocaleString('de-DE');
  return `${f(m[1])} × ${f(m[2])} cm`;
}
export async function printNow(url, m) {
  const n = h('input', { type: 'number', min: 1, max: 20, value: 1 });
  const d = sheet(T`Drucken`, h('form', { class: 'stack', onsubmit: attempt(async (e) => { e.preventDefault(); await api('POST', url('/print'), { id: m.id, copies: n.value }); d.close(); toast(T`Ist in der Druckwarteschlange`); }) }, m.type === 'video' && h('p', { class: 'soft' }, T`Von einem Video wird das Vorschaubild gedruckt.`), h('label', { class: 'f' }, T`Wie oft?`, n), btn(T`Drucken`, null, { type: 'submit', ic: 'printer', cls: 'main wide' })));
}
export function printerSheet(cur, status, after) {
  const adr = h('input', { maxlength: 200, value: cur?.address || '', placeholder: '192.168.1.50', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), out = h('div', { class: 'stack' });
  let media = cur?.media || '', fit = cur?.fit || 'voll';
  const show = (s) => fill(out, s && [h('div', { class: 'note' }, h('p', {}, h('b', {}, s.ok ? T`${s.model} ist bereit` : s.model || T`Noch nicht bereit`)), s.note && h('p', { class: 'small' }, T(s.note))),
    s.media && [h('label', { class: 'f' }, T`Papier`, h('select', { onchange: (e) => { media = e.target.value; put()(); } }, h('option', { value: '' }, s.auto ? T`Automatisch: ${size(s.auto)}` : T`Automatisch`), s.media.map((n) => h('option', { value: n, selected: n === media }, size(n))))),
      h('label', { class: 'f' }, T`Bild auf dem Papier`, h('select', { onchange: (e) => { fit = e.target.value; put()(); } }, h('option', { value: 'voll', selected: fit === 'voll' }, T`Randlos, schneidet ein wenig ab`), h('option', { value: 'ganz', selected: fit === 'ganz' }, T`Ganzes Bild mit weißem Rand`))),
      btn(T`Testseite drucken`, attempt(async () => { await api('POST', `${P}/test`); toast(T`Testseite gesendet`); }), { ic: 'printer' })]]);
  const put = () => attempt(async (e) => { e?.preventDefault?.(); fill(out, h('p', { class: 'soft' }, T`Frage den Drucker …`)); const r = await api('PUT', P, { address: adr.value, media, fit }).catch((x) => { show(null); throw x; }); show(r.status); after(); });
  const d = sheet(T`Fotodrucker`, h('form', { class: 'stack', onsubmit: put() }, h('p', {}, T`Der Drucker muss im selben Netz wie der Server sein und AirPrint können. Seine IP-Adresse steht im Menü des Druckers oder in deinem Router.`), h('label', { class: 'f' }, T`IP-Adresse des Druckers`, h('small', {}, T`Auch eine ganze Adresse wie ipp://… geht, zum Beispiel für einen Drucker an einem Raspberry Pi.`), adr), btn(T`Verbinden und prüfen`, null, { type: 'submit', cls: 'main wide' })), out,
    cur && btn(T`Drucker entfernen`, attempt(async () => { await api('PUT', P, { address: '' }); d.close(); after(); }), { cls: 'danger wide' }));
  show(status);
}
export function boxView(D, url) {
  const el = h('div', { class: 'cols' }, h('p', { class: 'soft' }, T`Lädt …`)), log = h('div', { class: 'stack', style: 'gap:0' }), stat = h('div');
  let B, status;
  const save = attempt(async (v) => { B = await api('PATCH', url('/box'), v); draw(); });
  const queue = (p) => fill(log, p.list.length ? p.list.slice(0, 12).map((j) => h('div', { class: 'rank' }, h('img', { src: `/m/${j.m}/thumb`, alt: '', style: 'width:52px;height:52px;object-fit:cover;border-radius:6px' }), h('div', { class: 'grow' }, h('b', {}, { wait: T`Wartet`, printing: T`Wird gedruckt`, done: T`Gedruckt`, error: T`Nicht gedruckt` }[j.status]), h('p', { class: 'small soft' }, j.error ? T(j.error) : T`${time(j.created)} Uhr`)),
    j.status === 'error' && iconBtn('printer', T`Noch einmal drucken`, attempt(async () => queue(await api('POST', url(`/prints/${j.id}`))))), ['wait', 'error'].includes(j.status) && iconBtn('trash', T`Aus der Liste nehmen`, attempt(async () => queue(await api('DELETE', url(`/prints/${j.id}`))))))) : h('p', { class: 'soft small' }, T`Noch nichts gedruckt.`));
  const printer = () => fill(stat, !B.printer ? h('p', { class: 'soft' }, T`Mit einem WLAN-Fotodrucker kommen die Bilder der Fotobox sofort auf Papier.`) : status === undefined ? h('p', { class: 'soft' }, T`Frage den Drucker …`) : [h('p', {}, h('b', {}, status?.ok ? T`${status.model} ist bereit` : status?.model || T`Drucker nicht erreichbar`)), (B.prints.hint || status?.note) && h('p', { class: 'small bad' }, T(B.prints.hint || status.note))]);
  const check = async () => { status = undefined; printer(); status = (await api('GET', P)).status; printer(); };
  const choice = (label, k, o, hint) => h('label', { class: 'f' }, label, hint && h('small', {}, hint), h('select', { onchange: (e) => save({ [k]: k === 'secs' ? Number(e.target.value) : e.target.value }) }, Object.entries(o).map(([v, n]) => h('option', { value: v, selected: String(B[k]) === v }, n))));
  function draw() {
    const used = B.prints.used;
    fill(el, h('div', { class: 'stack' }, h('div', { class: 'panel' }, h('h2', {}, T`Tablet verbinden`), h('p', { class: D.event.boxes ? '' : 'soft' }, D.event.boxes ? T`Die Fotobox ist verbunden.` : T`Noch kein Gerät als Fotobox angemeldet.`),
      h('div', { class: 'qr', style: '--box:#FF8A73;--on-box:#1b1f3b' }, h('img', { src: B.qr, alt: T`QR-Code für die Fotobox` }), h('p', {}, T`Mit dem Tablet scannen, fertig.`)),
      h('p', {}, T`Oder am Tablet `, h('b', { class: 'link' }, B.url), T` öffnen und anmelden:`), h('div', { class: 'two' }, h('div', {}, h('p', { class: 'small soft' }, T`Code`), h('p', { class: 'big', style: 'font-size:1.4rem' }, D.event.code)), h('div', {}, h('p', { class: 'small soft' }, T`PIN`), h('p', { class: 'pinbig' }, B.pin))),
      h('p', { class: 'small soft' }, T`Die Fotobox kann nur knipsen und drucken. An die Verwaltung kommt man von dort nicht. Zum Beenden braucht es die PIN.`),
      h('div', { class: 'row' }, btn(T`Link kopieren`, () => copy(B.link), { ic: 'copy', cls: 'small' }), btn(T`Neue PIN`, attempt(async () => { if (await ask(T`Neue PIN erzeugen?`, T`Angemeldete Tablets werden abgemeldet, der alte QR-Code gilt nicht mehr.`, T`Neue PIN`, 'main')) await save({ renew: true }); }), { ic: 'key', cls: 'small' }))),
    h('div', { class: 'panel' }, h('h2', {}, T`Aufnahme`), choice(T`Was können die Gäste machen?`, 'mode', { beide: T`Einzelfoto und 4er-Collage`, einzel: T`Nur Einzelfoto`, collage: T`Nur 4er-Collage` }), choice(T`Countdown`, 'secs', { 2: T`2 Sekunden`, 3: T`3 Sekunden`, 5: T`5 Sekunden`, 8: T`8 Sekunden`, 10: T`10 Sekunden` }),
      h('label', { class: 'switch' }, h('span', {}, T`Rahmen mit Name und Datum`), h('input', { type: 'checkbox', checked: B.frame, onchange: (e) => save({ frame: e.target.checked }) })))),
    h('div', { class: 'stack' }, h('div', { class: 'panel' }, h('h2', {}, T`Fotodrucker`), stat, h('div', { class: 'row' }, !B.boss ? !B.printer && h('p', { class: 'small soft' }, T`Den Drucker richtet die Hauptverwaltung ein.`) : btn(B.printer ? T`Drucker einstellen` : T`Drucker einrichten`, () => printerSheet(B.printer, status, attempt(async () => { B = await api('GET', url('/box')); D.event.printer = Boolean(B.printer); draw(); check(); })), { ic: 'printer', cls: B.printer ? '' : 'main' })),
      B.printer && [choice(T`Bilder der Fotobox drucken`, 'print', { auto: T`Automatisch jedes Bild`, knopf: T`Gäste tippen auf „Drucken“`, aus: T`Nicht drucken` }), h('label', { class: 'f' }, T`Höchstens so viele Ausdrucke`, h('small', {}, T`${used} von ${B.max} verbraucht. Danach knipst die Fotobox ohne Druck weiter.`), h('input', { type: 'number', min: 0, max: 2000, value: B.max, onchange: (e) => save({ max: Number(e.target.value) }) }))]),
    B.printer && h('div', { class: 'panel' }, h('h2', {}, T`Ausdrucke`), h('p', { class: 'small soft' }, T`Jedes andere Bild druckst du unter „Bilder“ aus der Bildansicht.`), log)));
    queue(B.prints); printer();
  }
  const on = (e) => { if (!el.isConnected) return removeEventListener('druck', on); if (B) { B.prints = e.detail; queue(B.prints); printer(); } };
  attempt(async () => { B = await api('GET', url('/box')); draw(); addEventListener('druck', on); if (B.printer) check(); })();
  return el;
}

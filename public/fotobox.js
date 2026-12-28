// Verwaltung der Fotobox und des Fotodruckers
import { T } from './i18n.js';
import { FILTERS, FRAMES, composeBox, css, loadOwn } from './boxlook.js';
import { drawDoc, fresh, prepare } from './entwurf.js';
import { loadDesigns, photoPicker } from './gestalten.js';
import { openEditor } from './werkstatt.js';
import { api, ask, at, attempt, btn, copy, fill, h, icon, iconBtn, sheet, time, toast } from './common.js';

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
/** Beispielbild für die Kacheln: ein Foto der Feier, sonst eine gezeichnete Szene */
async function sample(D) {
  const m = D.media.find((x) => x.type === 'photo' && x.st === 'ready' && x.ok && !x.hid && !x.adult), c = h('canvas', { width: 480, height: 320 }), x = c.getContext('2d');
  const i = m && await new Promise((ok) => { const n = h('img', { src: `/m/${m.id}/thumb`, onload: () => ok(n), onerror: () => ok(null) }); });
  if (i) { const k = Math.max(480 / i.naturalWidth, 320 / i.naturalHeight); x.drawImage(i, (480 - i.naturalWidth * k) / 2, (320 - i.naturalHeight * k) * 0.4, i.naturalWidth * k, i.naturalHeight * k); return c; }
  const g = x.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, '#5fb4ff'); g.addColorStop(0.7, '#ffd9a0'); g.addColorStop(1, '#57b36a'); x.fillStyle = g; x.fillRect(0, 0, 480, 320);
  const dot = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  for (const [a, skin, hair, top] of [[170, '#f2bd93', '#7a3b1e', '#e2375a'], [310, '#a5683c', '#1f1512', '#ffc72e']]) { dot(a, 330, 78, top); dot(a, 168, 66, hair); dot(a, 184, 56, skin); dot(a - 20, 176, 6, '#221a18'); dot(a + 20, 176, 6, '#221a18'); x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.arc(a, 192, 24, 0.35, Math.PI - 0.35); x.stroke(); }
  return c;
}
export function boxView(D, url) {
  const el = h('div', { class: 'cols' }, h('p', { class: 'soft' }, T`Lädt …`)), log = h('div', { class: 'stack', style: 'gap:0' }), stat = h('div');
  let B, status, shot;
  const save = attempt(async (v) => { B = await api('PATCH', url('/box'), v); draw(); });
  const queue = (p) => fill(log, p.list.length ? p.list.slice(0, 12).map((j) => h('div', { class: 'rank' }, h('img', { src: `/m/${j.m}/thumb`, alt: '', style: 'width:52px;height:52px;object-fit:cover;border-radius:6px' }), h('div', { class: 'grow' }, h('b', {}, { wait: T`Wartet`, printing: T`Wird gedruckt`, done: T`Gedruckt`, error: T`Nicht gedruckt` }[j.status]), h('p', { class: 'small soft' }, j.error ? T(j.error) : T`${time(j.created)} Uhr`)),
    j.status === 'error' && iconBtn('printer', T`Noch einmal drucken`, attempt(async () => queue(await api('POST', url(`/prints/${j.id}`))))), ['wait', 'error'].includes(j.status) && iconBtn('trash', T`Aus der Liste nehmen`, attempt(async () => queue(await api('DELETE', url(`/prints/${j.id}`))))))) : h('p', { class: 'soft small' }, T`Noch nichts gedruckt.`));
  const printer = () => fill(stat, !B.printer ? h('p', { class: 'soft' }, T`Mit einem WLAN-Fotodrucker kommen die Bilder der Fotobox sofort auf Papier.`) : status === undefined ? h('p', { class: 'soft' }, T`Frage den Drucker …`) : [h('p', {}, h('b', {}, status?.ok ? T`${status.model} ist bereit` : status?.model || T`Drucker nicht erreichbar`)), (B.prints.hint || status?.note) && h('p', { class: 'small bad' }, T(B.prints.hint || status.note))]);
  const check = async () => { status = undefined; printer(); status = (await api('GET', P)).status; printer(); };
  const choice = (label, k, o, hint) => h('label', { class: 'f' }, label, hint && h('small', {}, hint), h('select', { onchange: (e) => save({ [k]: k === 'secs' ? Number(e.target.value) : e.target.value }) }, Object.entries(o).map(([v, n]) => h('option', { value: v, selected: String(B[k]) === v }, n))));
  /** Kacheln zum An- und Abwählen. Angehakt heißt: Die Gäste dürfen es nehmen. */
  const tiles = (one, many, all, name, pic) => { const l = B[many]; return [h('div', { class: 'boxtiles' }, all.map((k) => { const on = l.includes(k); return h('button', { type: 'button', 'aria-pressed': String(on), onclick: () => { if (on && l.length === 1) return toast(T`Mindestens eins muss übrig bleiben.`); save({ [many]: on ? l.filter((x) => x !== k) : [...l, k] }); } }, pic(k), h('b', {}, name(k)), on && h('span', { class: 'tick' }, icon('check'))); })),
    l.length > 1 ? choice(T`Damit geht es los`, one, Object.fromEntries(all.filter((k) => l.includes(k)).map((k) => [k, name(k)]))) : h('p', { class: 'small soft' }, T`Fest vorgegeben: ${name(l[0])}. Die Gäste sehen dafür keinen Knopf.`)]; };
  const everything = (many, all) => B[many].length < all.length && btn(T`Alle erlauben`, () => save({ [many]: all }), { cls: 'small' });
  const styles = () => { const ev = { name: D.event.name, color: D.event.hex }, fr = Object.keys(FRAMES).filter((k) => k !== 'eigen' || B.own), fi = Object.keys(FILTERS); return h('div', { class: 'panel', 'data-tour': 'rahmen' }, h('h2', {}, T`Rahmen und Filter`), h('p', { class: 'small soft' }, T`Angehakt ist, was die Gäste an der Fotobox wählen dürfen. Lässt du nur eins angehakt, ist es fest vorgegeben.`),
    h('h3', {}, T`Rahmen`), tiles('frame', 'frames', fr, (k) => FRAMES[k].name, (k) => composeBox([shot], 'einzel', { frame: k, filter: 'original', ev, wide: true, scale: 0.2 })), everything('frames', fr), h('div', { class: 'row' }, btn(T`Eigenen Rahmen gestalten`, designFrame, { ic: 'edit' }), B.own && btn(T`Eigenen Rahmen löschen`, attempt(async () => { if (!await ask(T`Eigenen Rahmen löschen?`, T`An der Fotobox steht er dann nicht mehr zur Wahl. Fertige Bilder behalten ihn.`, T`Löschen`)) return; const own = await loadDesigns(url); for (const k of ['rahmenq', 'rahmenh']) await own.drop(k); await refresh(); }), { cls: 'small' })),
    h('h3', {}, T`Filter`), tiles('filter', 'filters', fi, (k) => FILTERS[k][0], (k) => { const c = h('canvas', { width: 480, height: 320, style: `filter:${css(k)}` }); c.getContext('2d').drawImage(shot, 0, 0); return c; }), everything('filters', fi)); };
  const refresh = async () => { B = await api('GET', url('/box')); await loadOwn(B.own, (k, v) => url(`/rahmen/${k}?v=${v}`)); draw(); };
  /** Rahmen quer und hoch im Editor gestalten, danach als Bild mit durchsichtigem Fenster ablegen */
  const designFrame = attempt(async () => {
    const own = await loadDesigns(url), ev = D.event, env = { url, color: ev.hex, sample: shot, text: (i) => (i.b === 'title' ? ev.name : i.b === 'facts' ? new Intl.DateTimeFormat(document.documentElement.lang || 'de', { dateStyle: 'long' }).format(ev.starts) : i.s || '') }, start = (k) => { const h0 = k === 'rahmenq' ? 666.7 : 1500, d = { h: h0, bg: { c: '@' }, items: [] }; const w = fresh('fenster', d, { k: 'rund', rad: 16, x: 30, y: 30, w: 940, h: h0 - 160 }); d.items.push(w, fresh('text', d, { b: 'title', x: 40, y: h0 - 115, w: 620, h: 90, z: 60, al: 'links', wt: 800 }), fresh('text', d, { b: 'facts', f: 'normal', x: 670, y: h0 - 115, w: 290, h: 90, z: 28, al: 'rechts', wt: 600 })); return d; };
    const pages = [['rahmenq', T`Querformat`], ['rahmenh', T`Hochformat`]].map(([key, name]) => ({ key, name, doc: own.all[key]?.doc || start(key) })), was = new Map(pages.map((p) => [p.key, own.all[p.key] ? JSON.stringify(p.doc) : '']));
    const end = await openEditor({ title: T`Eigener Rahmen`, pages, env, windows: true, mm: 150, trip: Boolean(ev.trip), photo: photoPicker(D, url), binds: [['title', T`Name der Feier`], ['facts', T`Datum`]], starts: (p) => [{ name: T`Vorlage`, doc: () => start(p.key) }], save: async (l) => { for (const p of l) { const s = JSON.stringify(p.doc); if (s !== was.get(p.key)) { await own.save(p.key, { doc: p.doc }); was.set(p.key, s); } } } });
    for (const p of end) {
      const w = p.doc.items.find((i) => i.t === 'fenster'); if (!w) continue; await prepare(p.doc, env, true); const c = h('canvas', {}), px = p.key === 'rahmenq' ? 1800 : 1200, k = px / 1000; drawDoc(c, p.doc, env, { px, big: true });
      const r = await fetch(at(url(`/entwurf/${p.key}/bild?fenster=${[w.x, w.y, w.w, w.h].map((n) => Math.round(n * k)).join()}`)), { method: 'PUT', headers: { 'Content-Type': 'image/png' }, body: await new Promise((ok) => { c.toBlob(ok, 'image/png'); }) }); if (!r.ok) throw new Error(T((await r.json().catch(() => ({}))).error || 'Der Server antwortet nicht.'));
    }
    await refresh(); toast(T`Der Rahmen steht jetzt an der Fotobox zur Wahl.`);
  });
  function draw() {
    const used = B.prints.used;
    fill(el, h('div', { class: 'stack' }, h('div', { class: 'panel', 'data-tour': 'tablet' }, h('h2', {}, T`Tablet verbinden`), h('p', { class: D.event.boxes ? '' : 'soft' }, D.event.boxes ? D.event.boxes > 1 ? T`${D.event.boxes} Geräte sind als Fotobox verbunden.` : T`Die Fotobox ist verbunden.` : T`Noch kein Gerät als Fotobox angemeldet.`),
      !B.camera && h('p', { class: 'note small' }, h('b', {}, T`Ohne https bleibt die Kamera aus.`), ' ', T`iPhone, iPad und Android geben die Kamera im Browser nur über eine https-Adresse frei. Richte zuerst unter „Server“ den Zugang ein, dann stimmt auch dieser QR-Code.`),
      h('div', { class: 'qr', style: '--box:#FF8A73;--on-box:#1b1f3b' }, h('img', { src: B.qr, alt: T`QR-Code für die Fotobox` }), h('p', {}, T`Mit dem Tablet scannen, fertig.`)),
      h('p', {}, T`Oder am Tablet `, h('b', { class: 'link' }, B.url), T` öffnen und anmelden:`), h('div', { class: 'two' }, h('div', {}, h('p', { class: 'small soft' }, T`Code`), h('p', { class: 'big', style: 'font-size:1.4rem' }, D.event.code)), h('div', {}, h('p', { class: 'small soft' }, T`PIN`), h('p', { class: 'pinbig' }, B.pin))),
      h('p', { class: 'small soft' }, T`Die Fotobox kann nur knipsen und drucken. An die Verwaltung kommt man von dort nicht. Zum Beenden braucht es die PIN.`),
      h('div', { class: 'row' }, btn(T`Link kopieren`, () => copy(B.link), { ic: 'copy', cls: 'small' }), btn(T`Neue PIN`, attempt(async () => { if (await ask(T`Neue PIN erzeugen?`, T`Angemeldete Tablets werden abgemeldet, der alte QR-Code gilt nicht mehr.`, T`Neue PIN`, 'main')) await save({ renew: true }); }), { ic: 'key', cls: 'small' }))),
    h('div', { class: 'panel' }, h('h2', {}, T`Aufnahme`), choice(T`Was können die Gäste machen?`, 'mode', { beide: T`Einzelfoto und 4er-Collage`, einzel: T`Nur Einzelfoto`, collage: T`Nur 4er-Collage` }), choice(T`Kamera`, 'cam', { vorn: T`Frontkamera, man sieht sich selbst`, hinten: T`Rückkamera, jemand anderes fotografiert` }, T`Damit startet die Fotobox auf jedem Gerät. Am Gerät lässt sich kurz wechseln, nach zwei Minuten gilt wieder diese Einstellung.`), choice(T`Countdown`, 'secs', { 2: T`2 Sekunden`, 3: T`3 Sekunden`, 5: T`5 Sekunden`, 8: T`8 Sekunden`, 10: T`10 Sekunden` }))),
    h('div', { class: 'stack' }, h('div', { class: 'panel' }, h('h2', {}, T`Fotodrucker`), stat, h('div', { class: 'row' }, !B.boss ? !B.printer && h('p', { class: 'small soft' }, T`Den Drucker richtet die Hauptverwaltung ein.`) : btn(B.printer ? T`Drucker einstellen` : T`Drucker einrichten`, () => printerSheet(B.printer, status, attempt(async () => { B = await api('GET', url('/box')); D.event.printer = Boolean(B.printer); draw(); check(); })), { ic: 'printer', cls: B.printer ? '' : 'main' })),
      B.printer && [choice(T`Bilder der Fotobox drucken`, 'print', { auto: T`Automatisch jedes Bild`, knopf: T`Gäste tippen auf „Drucken“`, aus: T`Nicht drucken` }), h('label', { class: 'f' }, T`Höchstens so viele Ausdrucke`, h('small', {}, T`${used} von ${B.max} verbraucht. Danach knipst die Fotobox ohne Druck weiter.`), h('input', { type: 'number', min: 0, max: 2000, value: B.max, onchange: (e) => save({ max: Number(e.target.value) }) }))]),
    styles(), B.printer && h('div', { class: 'panel' }, h('h2', {}, T`Ausdrucke`), h('p', { class: 'small soft' }, T`Jedes andere Bild druckst du unter „Bilder“ aus der Bildansicht.`), log)));
    queue(B.prints); printer();
  }
  const on = (e) => { if (!el.isConnected) return removeEventListener('druck', on); if (B) { B.prints = e.detail; queue(B.prints); printer(); } };
  attempt(async () => { [B, shot] = await Promise.all([api('GET', url('/box')), sample(D)]); await loadOwn(B.own, (k, v) => url(`/rahmen/${k}?v=${v}`)); draw(); addEventListener('druck', on); if (B.printer) check(); })();
  return el;
}

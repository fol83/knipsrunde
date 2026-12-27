// Verwaltung: Einladung gestalten, teilen und drucken
import { locale, T } from './i18n.js';
import { api, ask, at, ApiError, attempt, btn, clock, fill, h, icon, iconBtn, sheet, toast } from './common.js';
import { explode, LAYOUTS, paintCard } from './layouts.js';
import { drawDoc, prepare } from './entwurf.js';
import { dekoOf, loadDesigns, photoPicker, toDoc } from './gestalten.js';
import { openEditor } from './werkstatt.js';
import { OCCASIONS, findOccasions } from './anlass.js';
import { FITS, TEXTS, TRAVEL, WIDE } from './mottos.js';
import { FORMS, printCards } from './druckformen.js';
import { shareSheet } from './teilen.js';
import { wallOf } from './looks.js';

const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(T`Ein Bild lässt sich nicht laden.`)); i.src = at(src); });
// Firefox zeichnet SVG nur mit fester Größe
const qrImage = (uri) => image(`data:image/svg+xml;base64,${btoa(atob(uri.split(',')[1]).replace('<svg ', '<svg width="1000" height="1000" '))}`);
const longDay = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), hm = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
const short = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }), monthName = new Intl.DateTimeFormat(locale, { month: 'long' });
/** Motiv eines Anlasses, mit fester Größe für Firefox */
const motifImage = async (k) => image(`data:image/svg+xml;charset=utf-8,${encodeURIComponent((await (await fetch(at(`/motiv/${k}.svg`))).text()).replace('<svg ', '<svg width="1500" height="1600" '))}`);
const keep = (s) => s.replace(/, (.*)/, (_, d) => `, ${d.replace(/ /g, '\u00a0')}`);
const cache = new Map();

export function cardView(D, url, patchEvent) {
  const e = D.event, src = (id) => url(`/karte/${id}`);
  const v = { layout: 'kamera', format: 'karte', title: null, text: null, when: true, place: true, word: true, link: true, photos: [], motif: null, back: 'so', wifi: '', wifiPw: '', hint: !e.trip, hintText: null, ...e.invite };
  const mine = Object.keys(LAYOUTS).filter((k) => (e.trip ? TRAVEL.includes(k) : !LAYOUTS[k].trip)); if ((!mine.includes(v.layout) && v.layout !== 'eigen') || (e.trip && !e.invite)) v.layout = e.trip ? 'bordkarte' : 'kamera';
  const defHint = T`Hier entstehen Fotos und Videos. Möchtest du nicht aufs Bild, sag es direkt oder bitte einen Admin, Bilder von dir zu löschen. Nehmt Rücksicht und respektiert einander.`;
  let saving, run = 0, own = null;
  const canvas = h('canvas', { role: 'img', 'aria-label': T`Vorschau der Einladung` });
  const save = () => { clearTimeout(saving); saving = setTimeout(attempt(() => patchEvent({ invite: v })), 600); };
  const change = () => { draw(); save(); };
  const flush = async () => { clearTimeout(saving); await patchEvent({ invite: v }); };
  const defText = T`Knips mit! Code scannen, Namen eintragen, losknipsen. Alle Bilder landen in einem gemeinsamen Album.`;
  const motifOf = () => (OCCASIONS[v.motif] ? v.motif : OCCASIONS[e.look] ? e.look : 'eigen');
  let wifiQr = null, wifiFor = '';
  async function data() {
    const load = (id) => { if (!cache.has(id)) cache.set(id, image(src(id)).catch((x) => { cache.delete(id); throw x; })); return cache.get(id); };
    const mo = motifOf(); if (!cache.has(mo)) cache.set(mo, motifImage(mo).catch(() => { cache.delete(mo); return null; }));
    const multi = e.ends - e.starts > 864e5, photos = (await Promise.all(v.photos.map(async (p) => ({ ...p, ref: `k:${p.id}`, img: await load(p.id).catch(() => null) })))).filter((p) => p.img);
    return {
      title: v.title ?? e.name, text: v.text ?? defText, color: e.hex, qr: await qrImage(D.qr), photos, scan: T`Scannen und mitknipsen`, motif: await cache.get(mo), wide: WIDE.includes(mo), wall: wallOf(mo), when: v.when, num: String(new Date(e.starts).getDate()), mon: monthName.format(e.starts), hint: v.hint && (v.hintText ?? defHint), pass: T`Bordkarte`, fields: [[T`Abreise`, short.format(e.starts)], [T`Rückkehr`, short.format(e.ends)], e.place && v.place && [T`Reiseziel`, e.place], v.word && e.codeword && [T`Codewort`, e.codeword]].filter(Boolean),
      sign: { title: T`Hier wird fotografiert`, points: [T`Gäste machen heute Fotos und Videos und teilen sie in einem gemeinsamen Album.`, T`Du möchtest nicht aufs Bild? Sag es den anderen direkt oder wende dich an die Gastgeber. Bilder von dir löschen wir gern.`, T`Bitte nehmt Rücksicht und respektiert einander. Fragt vor allem, bevor ihr Kinder fotografiert.`] },
      how: T`So geht’s`, steps: [v.wifi ? T`Mit dem WLAN „${v.wifi}“ verbinden` : T`Code mit der Kamera scannen`, v.wifi ? T`Zweiten Code scannen, Namen eintragen` : T`Namen eintragen`, T`Losknipsen`], wifi: v.wifi, wifiQr, wifiStep: T`Zuerst ins WLAN`,
      date: v.when ? (multi ? [keep(longDay.format(e.starts)), T`bis ${keep(longDay.format(e.ends))}`] : [keep(longDay.format(e.starts)), T`${hm.format(e.starts)} Uhr`]) : [], place: v.place ? e.place : '',
      word: v.word ? e.codeword : '', wordLabel: T`Codewort`, link: v.link ? T`${new URL(D.join).host}\nCode ${e.code.slice(0, 4)} ${e.code.slice(4)}` : '',
    };
  }
  const H = (side) => (side === 'mini' ? 635.5 : 1414.1), SIDES = { vorn: T`Vorderseite`, rueck: T`Rückseite`, mini: T`Kärtchen`, hinweis: T`Aushang` }, own2 = (side) => v.layout === 'eigen' && own?.all[side]?.doc;
  const envOf = (d) => ({ url, color: d.color, qr: d.qr, wifiQr: d.wifiQr, deko: dekoOf(d, motifOf()), text: (i) => (i.b ? { title: d.title, facts: [...d.date, d.place].filter(Boolean).join('\n'), text: d.text, word: d.word && `${d.wordLabel}: ${d.word}`, link: d.link, hint: v.hintText ?? defHint }[i.b] || '' : i.s) });
  /** Eine Seite der Karte zeichnen, aus der Vorlage oder aus dem eigenen Entwurf */
  async function side(c, d, which = 'vorn', scale = 1, format = 'karte') { const doc = own2(which); if (!doc) return paintCard(c, v.layout === 'eigen' ? 'kamera' : v.layout, format, d, { side: which, scale }); await prepare(doc, envOf(d), true); drawDoc(c, doc, envOf(d), { px: Math.round((which === 'mini' ? 1004 : 1654) * scale), big: true }); }
  async function draw() { const my = ++run, d = await data(); if (my === run) await side(canvas, d, 'vorn', 1, v.format); }
  /** Vorlage in Elemente zerlegen. Texte, die zur Veranstaltung gehören, ändern sich weiter mit. */
  function split(layout, d, which) {
    const x = explode(layout, d, which), e0 = envOf(d), binds = ['title', 'facts', 'text', 'word', 'link', 'hint'].map((b) => [b, e0.text({ b })]).filter(([, t]) => t);
    for (const i of x.items) if (i.t === 'text') { const b = binds.find(([, t]) => t === i.s); if (b) { i.b = b[0]; delete i.s; } } return toDoc(x, H(which));
  }
  const edit = attempt(async (at0) => {
    own ||= await loadDesigns(url); const d = await data(); if (v.wifi && !wifiQr) { await wifiCode(); d.wifiQr = wifiQr; }
    if (v.layout !== 'eigen') { if (own.all.vorn) { if (!await ask(T`Neu aus dieser Vorlage beginnen?`, T`Du hast schon eine eigene Karte gestaltet. Sie wird durch diese Vorlage ersetzt.`, T`Ersetzen`)) return; for (const k of Object.keys(SIDES)) await own.drop(k); } }
    const from = v.layout === 'eigen' ? 'kamera' : v.layout, pages = Object.entries(SIDES).map(([key, name]) => ({ key, name, doc: own.all[key]?.doc || split(from, d, key) })), was = new Map(pages.map((p) => [p.key, own.all[p.key] ? JSON.stringify(p.doc) : '']));
    v.layout = 'eigen'; v.format = 'karte';
    await openEditor({ title: T`Karte gestalten`, pages, at: at0, env: envOf(d), mm: 105, wifi: true, trip: Boolean(e.trip), photo: photoPicker(D, url), binds: [['title', T`Überschrift`], ['facts', T`Termin und Ort`], ['text', T`Einladungstext`], e.codeword && ['word', T`Codewort`], ['link', T`Adresse und Code`], ['hint', T`Foto-Hinweis`]].filter(Boolean),
      starts: (p) => [{ name: T`Leeres Blatt`, doc: { h: H(p.key), bg: { c: '#ffffff' }, items: [] } }, ...(p.key === 'vorn' ? mine.map((k) => ({ name: T(LAYOUTS[k].name), doc: () => split(k, d, 'vorn') })) : [{ name: T`Vorlage`, doc: () => split(from, d, p.key) }])],
      save: async (l) => { for (const p of l) { const s = JSON.stringify(p.doc); if (s !== was.get(p.key)) { await own.save(p.key, { doc: p.doc }); was.set(p.key, s); } } await flush(); } });
    mode(); draw(); thumbs();
  });
  /** WLAN-Code holen, sobald Name oder Passwort gespeichert sind */
  async function wifiCode() { const key = `${v.wifi}\n${v.wifiPw}`; if (key === wifiFor) return; await flush(); const r = v.wifi && await api('GET', url('/wlan')); wifiQr = r?.qr ? await qrImage(r.qr) : null; wifiFor = key; }

  /* Layoutwahl mit echten Vorschauen, passende zum Anlass zuerst */
  const picks = h('div', { class: 'stack', role: 'radiogroup', 'aria-label': T`Layout` });
  async function thumbs() {
    const d = await data(), fits = e.trip ? TRAVEL.slice(0, 5) : ['motiv', ...FITS(motifOf())], rest = mine.filter((k) => !fits.includes(k));
    const tile = (k) => { const c = h('canvas', {}); paintCard(c, k, 'karte', d, { scale: 0.18 }); return h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === v.layout), onclick: () => { v.layout = k; for (const b of picks.querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.k === k)); mode(); change(); }, 'data-k': k }, c, h('span', {}, T(LAYOUTS[k].name))); };
    const mineOwn = () => { const c = h('canvas', {}), was = v.layout; v.layout = 'eigen'; side(c, d, 'vorn', 0.18); v.layout = was; return h('button', { type: 'button', role: 'radio', 'aria-checked': String(v.layout === 'eigen'), 'data-k': 'eigen', onclick: () => { v.layout = 'eigen'; v.format = 'karte'; for (const b of picks.querySelectorAll('[role=radio]')) b.setAttribute('aria-checked', String(b.dataset.k === 'eigen')); mode(); change(); } }, c, h('span', {}, T`Meine Karte`)); };
    fill(picks, h('div', { class: 'cards' }, own?.all.vorn && mineOwn(), h('button', { type: 'button', class: 'newcard', onclick: () => edit() }, h('i', {}, icon('edit')), h('span', {}, own?.all.vorn && v.layout === 'eigen' ? T`Weiter gestalten` : T`Selbst gestalten`))), h('h3', {}, T`Passend zu „${OCCASIONS[motifOf()].name}“`), h('div', { class: 'cards' }, fits.map(tile)), h('h3', {}, T`Weitere Layouts`), h('div', { class: 'cards' }, rest.map(tile)));
  }
  const motifs = h('select', { onchange: () => { v.motif = motifs.value === e.look ? null : motifs.value; texts(); change(); thumbs(); } }, findOccasions('', Boolean(e.trip)).map(([n, keys]) => h('optgroup', { label: n }, keys.map((k) => h('option', { value: k, selected: k === motifOf() }, OCCASIONS[k].name)))));

  /* Fotos */
  const ph = h('div', { class: 'stack' });
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: attempt(async () => { const f = [...file.files]; file.value = ''; for (const x of f) { if (v.photos.length >= LAYOUTS[v.layout].photos) break; await add(x); } }) });
  async function add(x, from) {
    toast(T`Foto wird eingefügt`);
    const r = await fetch(at(url(`/karte${from ? `?from=${from}` : ''}`)), { method: 'POST', body: from ? undefined : x, headers: from ? {} : { 'Content-Type': 'application/octet-stream' } }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (!r?.ok) throw new ApiError(r?.status || 0, j || { error: T`Das Foto konnte nicht übertragen werden.` });
    v.photos.push({ id: j.id, x: 0.5, y: 0.5, z: 1 }); photos(); change(); thumbs();
  }
  function gallery() {
    const list = D.media.filter((m) => m.st === 'ready' && m.ok && !m.hid);
    const d = sheet(T`Bild aus der Galerie`, h('div', { class: 'grid' }, list.map((m) => h('button', { type: 'button', class: 'cell', 'aria-label': T`Bild von ${m.name}`, onclick: attempt(async () => { d.close(); await add(null, m.id); }) }, h('img', { src: `/m/${m.id}/thumb`, alt: '', loading: 'lazy' }), m.type === 'video' && h('span', { class: 'tag' }, clock(m.dur))))));
  }
  function photos() {
    const max = LAYOUTS[v.layout].photos, range = (label, p, k, min, top, step) => h('label', { class: 'f small' }, label, h('input', { type: 'range', min, max: top, step, value: p[k], oninput: (x) => { p[k] = Number(x.target.value); change(); } }));
    fill(ph, h('p', { class: 'small soft' }, !max ? T`Dieses Layout kommt ohne Fotos aus.` : max === 1 ? T`Dieses Layout zeigt ein Foto.` : T`Dieses Layout zeigt bis zu ${max} Fotos.`),
      v.photos.map((p, i) => h('div', { class: `photorow ${i >= max ? 'off' : ''}` }, h('img', { src: src(p.id), alt: '' }), h('details', { class: 'grow' }, h('summary', {}, T`Ausschnitt anpassen`), range(T`Links und rechts`, p, 'x', 0, 1, 0.01), range(T`Hoch und runter`, p, 'y', 0, 1, 0.01), range(T`Zoom`, p, 'z', 1, 3, 0.02)),
        i > 0 && iconBtn('back', T`Nach vorne`, () => { v.photos.splice(i - 1, 0, v.photos.splice(i, 1)[0]); photos(); change(); }), iconBtn('trash', T`Foto entfernen`, attempt(async () => { v.photos.splice(i, 1); photos(); change(); thumbs(); await flush(); await api('DELETE', url(`/karte/${p.id}`)); })))),
      v.photos.length < max && h('div', { class: 'row' }, btn(T`Foto vom Gerät`, () => file.click(), { ic: 'plus' }), D.media.some((m) => m.st === 'ready' && m.ok && !m.hid) && btn(T`Aus der Galerie`, gallery, { ic: 'images' })), file);
  }

  /* Ausgabe */
  const png = async () => { await draw(); return new Promise((ok) => { canvas.toBlob(ok, 'image/png'); }); };
  const name = `${(e.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'Knipsrunde')}_Einladung.png`;
  const file2 = async () => new File([await png()], name, { type: 'image/png' });
  const form = h('select', { onchange: () => forms() }, Object.entries(FORMS).map(([k, f]) => h('option', { value: k }, f.name))), about = h('div', { class: 'stack', style: 'gap:10px' });
  const wn = h('input', { value: v.wifi, maxlength: 32, autocomplete: 'off', oninput: () => { v.wifi = wn.value; save(); } }), wp = h('input', { value: v.wifiPw, maxlength: 63, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: () => { v.wifiPw = wp.value; save(); } });
  const backs = h('select', { onchange: () => { v.back = backs.value; save(); forms(); } }, [['so', T`Anleitung mit großem QR-Code`], ['gleich', T`Dieselbe Karte noch einmal`]].map(([k, n]) => h('option', { value: k, selected: v.back === k }, n)));
  const forms = () => { const f = FORMS[form.value]; fill(about, h('p', { class: 'small soft' }, f.info), f.two && h('label', { class: 'f' }, T`Rückseite`, backs), f.two && v.back === 'so' && h('details', { open: Boolean(v.wifi) }, h('summary', {}, T`WLAN-Code mit aufdrucken`), h('div', { class: 'stack', style: 'padding-top:12px' }, h('p', { class: 'small soft' }, T`Praktisch, wenn deine Gäste ins WLAN müssen. Name und Passwort stehen dann im Code, jeder mit der Karte kann das WLAN benutzen.`), h('label', { class: 'f' }, T`Name des WLANs`, wn), h('label', { class: 'f' }, T`WLAN-Passwort`, wp)))); };
  forms();
  const print = attempt(async () => {
    const f = FORMS[form.value]; if (f.two && v.back === 'so') await wifiCode();
    const d = await data(), make = async (s) => { const c = h('canvas', {}); await side(c, d, s === 'rueck' && v.back === 'gleich' ? 'vorn' : s); return URL.createObjectURL(await new Promise((ok) => { c.toBlob(ok, 'image/png'); })); };
    await printCards(f, make);
  });
  /* Textvorschläge nach Motto */
  const tips = h('div', { class: 'chips2' }), texts = () => fill(tips, TEXTS(motifOf()).map((t) => btn(t, () => { v.text = t; area.value = t; change(); }, { cls: 'small' })));

  const field = (k, def, max, big) => h(big ? 'textarea' : 'input', { maxlength: max, value: v[k] ?? def, oninput: (x) => { v[k] = x.target.value === def ? null : x.target.value; change(); } });
  const sw = (k, label, info) => h('label', { class: 'switch' }, h('span', {}, label, info && h('small', {}, info)), h('input', { type: 'checkbox', checked: v[k], onchange: (x) => { v[k] = x.target.checked; change(); } }));
  const fmt = h('div', { class: 'seg' }); const formats = () => fill(fmt, [['karte', T`Zum Drucken`], ['handy', T`Fürs Handy`]].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(v.format === k), onclick: () => { v.format = k; formats(); change(); } }, l)));
  const area = field('text', defText, 200, true); texts();
  /* Beim eigenen Entwurf stecken Fotos und Anordnung im Editor */
  const photoPanel = h('div', { class: 'panel' }, h('h2', {}, T`Fotos`), ph), ownPanel = h('div', { class: 'panel' }), editB = btn(T`Im Editor bearbeiten`, () => edit(), { ic: 'edit', cls: 'wide' });
  function mode() { const me = v.layout === 'eigen'; photoPanel.hidden = me; fmt.hidden = me; ownPanel.hidden = !me; if (!me) photos(); fill(ownPanel, h('h2', {}, T`Deine Karte`), h('p', { class: 'small soft' }, T`Fotos, Schriften und Anordnung änderst du im Editor. Überschrift, Text und Termin von hier gelten weiter, solange du sie dort nicht überschreibst.`), h('div', { class: 'row' }, Object.entries(SIDES).map(([k, n]) => btn(n, () => edit(k), { cls: 'small' }))), btn(T`Eigenen Entwurf löschen`, attempt(async () => { if (!await ask(T`Entwurf löschen?`, T`Vorderseite, Rückseite, Kärtchen und Aushang kehren zur Vorlage zurück. Das lässt sich nicht rückgängig machen.`, T`Löschen`)) return; for (const k of Object.keys(SIDES)) await own.drop(k); v.layout = e.trip ? 'bordkarte' : 'kamera'; mode(); change(); thumbs(); }), { cls: 'small danger', ic: 'trash' })); }
  formats(); mode(); attempt(async () => { if (v.layout === 'eigen') own = await loadDesigns(url); else loadDesigns(url).then((x) => { own ||= x; if (x.all.vorn) thumbs(); }, () => {}); if (v.layout === 'eigen' && !own.all.vorn) { v.layout = 'kamera'; mode(); } draw().catch((x) => toast(x.message, true)); thumbs().catch(() => {}); })();
  return [h('div', { class: 'stack', 'data-tour': 'karte' }, h('div', { class: 'row' }, h('h2', { class: 'grow' }, T`Layout`), h('label', { class: 'row small', style: 'gap:10px' }, T`Motto`, h('span', {}, motifs))), picks), h('div', { class: 'cols' },
    h('div', { class: 'stack preview' }, fmt, canvas, editB, btn(T`Verschicken`, () => shareSheet(D, { file: file2, title: v.title ?? e.name, word: v.word }), { ic: 'share', cls: 'main wide' }), h('div', { class: 'panel' }, h('h2', {}, T`Drucken`), h('label', { class: 'f' }, T`Format`, form), about, btn(T`Drucken oder als PDF sichern`, print, { ic: 'printer' }))),
    h('div', { class: 'stack' }, photoPanel, ownPanel, h('div', { class: 'panel' }, h('h2', {}, T`Text`), h('label', { class: 'f' }, T`Überschrift`, field('title', e.name, 80)), h('label', { class: 'f' }, T`Einladungstext`, area), h('details', {}, h('summary', {}, T`Textvorschläge zum Motto`), h('div', { style: 'padding-top:10px' }, tips)),
      sw('hint', T`Foto-Hinweis zeigen`, T`Ein Streifen am unteren Rand: Hier wird fotografiert, bitte Rücksicht nehmen.`), h('details', {}, h('summary', {}, T`Text des Foto-Hinweises`), h('div', { style: 'padding-top:10px' }, field('hintText', defHint, 260, true))), sw('when', T`Termin zeigen`), e.place && sw('place', T`Ort zeigen`), e.codeword && sw('word', T`Codewort zeigen`, T`Ohne Aufdruck musst du es deinen Gästen anders mitteilen.`), sw('link', T`Adresse und Code zeigen`, T`Für alle, die den QR-Code nicht scannen können.`), h('p', { class: 'small soft' }, T`Die Farbe und den Termin änderst du unter „Einstellungen“.`))))];
}

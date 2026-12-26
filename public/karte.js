// Verwaltung: Einladung gestalten, teilen und drucken
import { locale, T } from './i18n.js';
import { api, at, ApiError, attempt, btn, clock, fill, h, icon, iconBtn, sheet, toast } from './common.js';
import { LAYOUTS, paintCard } from './layouts.js';

const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(T`Ein Bild lässt sich nicht laden.`)); i.src = at(src); });
// Firefox zeichnet SVG nur mit fester Größe
const qrImage = (uri) => image(`data:image/svg+xml;base64,${btoa(atob(uri.split(',')[1]).replace('<svg ', '<svg width="1000" height="1000" '))}`);
const longDay = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), hm = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
const keep = (s) => s.replace(/, (.*)/, (_, d) => `, ${d.replace(/ /g, '\u00a0')}`);
const cache = new Map();

export function cardView(D, url, patchEvent) {
  const e = D.event, src = (id) => url(`/karte/${id}`);
  const v = { layout: 'kamera', format: 'karte', title: null, text: null, when: true, place: true, word: true, link: true, photos: [], ...e.invite };
  if (!LAYOUTS[v.layout]) v.layout = 'kamera';
  let saving, run = 0;
  const canvas = h('canvas', { role: 'img', 'aria-label': T`Vorschau der Einladung` });
  const save = () => { clearTimeout(saving); saving = setTimeout(attempt(() => patchEvent({ invite: v })), 600); };
  const change = () => { draw(); save(); };
  const flush = async () => { clearTimeout(saving); await patchEvent({ invite: v }); };
  const defText = T`Knips mit! Code scannen, Namen eintragen, losknipsen. Alle Bilder landen in einem gemeinsamen Album.`;
  async function data() {
    const load = (id) => { if (!cache.has(id)) cache.set(id, image(src(id)).catch((x) => { cache.delete(id); throw x; })); return cache.get(id); };
    const multi = e.ends - e.starts > 864e5, photos = (await Promise.all(v.photos.map(async (p) => ({ ...p, img: await load(p.id).catch(() => null) })))).filter((p) => p.img);
    return {
      title: v.title ?? e.name, text: v.text ?? defText, color: e.hex, qr: await qrImage(D.qr), photos, scan: T`Scannen und mitknipsen`,
      date: v.when ? (multi ? [keep(longDay.format(e.starts)), `bis ${keep(longDay.format(e.ends))}`] : [keep(longDay.format(e.starts)), T`${hm.format(e.starts)} Uhr`]) : [], place: v.place ? e.place : '',
      word: v.word ? e.codeword : '', wordLabel: T`Codewort`, link: v.link ? T`${new URL(D.join).host}\nCode ${e.code.slice(0, 4)} ${e.code.slice(4)}` : '',
    };
  }
  async function draw() { const my = ++run, d = await data(); if (my === run) await paintCard(canvas, v.layout, v.format, d); }

  /* Layoutwahl mit echten Vorschauen */
  const picks = h('div', { class: 'cards', role: 'radiogroup', 'aria-label': T`Layout` });
  async function thumbs() {
    const d = await data();
    fill(picks, Object.entries(LAYOUTS).map(([k, l]) => { const c = h('canvas', {}); paintCard(c, k, 'karte', d); return h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === v.layout), onclick: () => { v.layout = k; for (const b of picks.children) b.setAttribute('aria-checked', String(b.dataset.k === k)); photos(); change(); }, 'data-k': k }, c, h('span', {}, T(l.name))); }));
  }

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
    fill(ph, h('p', { class: 'small soft' }, max === 1 ? T`Dieses Layout zeigt ein Foto.` : T`Dieses Layout zeigt bis zu ${max} Fotos.`),
      v.photos.map((p, i) => h('div', { class: `photorow ${i >= max ? 'off' : ''}` }, h('img', { src: src(p.id), alt: '' }), h('details', { class: 'grow' }, h('summary', {}, T`Ausschnitt anpassen`), range(T`Links und rechts`, p, 'x', 0, 1, 0.01), range(T`Hoch und runter`, p, 'y', 0, 1, 0.01), range(T`Zoom`, p, 'z', 1, 3, 0.02)),
        i > 0 && iconBtn('back', T`Nach vorne`, () => { v.photos.splice(i - 1, 0, v.photos.splice(i, 1)[0]); photos(); change(); }), iconBtn('trash', T`Foto entfernen`, attempt(async () => { v.photos.splice(i, 1); photos(); change(); thumbs(); await flush(); await api('DELETE', url(`/karte/${p.id}`)); })))),
      v.photos.length < max && h('div', { class: 'row' }, btn(T`Foto vom Gerät`, () => file.click(), { ic: 'plus' }), D.media.some((m) => m.st === 'ready' && m.ok && !m.hid) && btn(T`Aus der Galerie`, gallery, { ic: 'images' })), file);
  }

  /* Ausgabe */
  const png = async () => { await draw(); return new Promise((ok) => { canvas.toBlob(ok, 'image/png'); }); };
  const name = `${(e.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'Knipsrunde')}_Einladung.png`;
  let ready;
  const share = attempt(async () => {
    const f = ready || new File([await png()], name, { type: 'image/png' }); ready = null;
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ files: [f], title: e.name }); } catch (x) { if (x.name === 'NotAllowedError') { ready = f; toast(T`Fertig. Tippe noch einmal auf „Bild teilen“.`); } else if (x.name !== 'AbortError') throw x; }
      return;
    }
    const u = URL.createObjectURL(f); h('a', { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60e3);
  });
  const per = h('select', { 'aria-label': T`Größe beim Drucken` }, [[1, T`A4, eine pro Blatt`], [2, T`A5, zwei pro Blatt`], [4, T`A6, vier pro Blatt`]].map(([n, l]) => h('option', { value: n }, l)));
  const print = attempt(async () => {
    const old = v.format, c = h('canvas', {}); await paintCard(c, v.layout, 'karte', await data()); v.format = old;
    const u = URL.createObjectURL(await new Promise((ok) => { c.toBlob(ok, 'image/png'); })), n = Number(per.value);
    document.querySelector('.poster')?.remove(); document.querySelector('#seite')?.remove();
    const imgs = Array.from({ length: n }, () => h('img', { src: u, alt: '' }));
    document.head.append(h('style', { id: 'seite' }, `@page { size: A4 ${n === 2 ? 'landscape' : 'portrait'}; margin: 0; }`));
    document.body.append(h('div', { class: `poster n${n}` }, imgs));
    await Promise.all(imgs.map((i) => i.decode().catch(() => {}))); window.print();
  });

  const field = (k, def, max, area) => h(area ? 'textarea' : 'input', { maxlength: max, value: v[k] ?? def, oninput: (x) => { v[k] = x.target.value === def ? null : x.target.value; change(); } });
  const sw = (k, label, info) => h('label', { class: 'switch' }, h('span', {}, label, info && h('small', {}, info)), h('input', { type: 'checkbox', checked: v[k], onchange: (x) => { v[k] = x.target.checked; change(); } }));
  const fmt = h('div', { class: 'seg' }); const formats = () => fill(fmt, [['karte', T`Zum Drucken`], ['handy', T`Fürs Handy`]].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(v.format === k), onclick: () => { v.format = k; formats(); change(); } }, l)));
  formats(); photos(); draw().catch((x) => toast(x.message, true)); thumbs().catch(() => {});
  return [h('div', { class: 'stack' }, h('h2', {}, T`Layout`), picks), h('div', { class: 'cols' },
    h('div', { class: 'stack preview' }, fmt, canvas, h('div', { class: 'row' }, btn(T`Bild teilen`, share, { ic: 'share', cls: 'main grow' })), h('div', { class: 'row' }, h('div', { class: 'grow' }, per), btn(T`Drucken`, print))),
    h('div', { class: 'stack' }, h('div', { class: 'panel' }, h('h2', {}, T`Fotos`), ph), h('div', { class: 'panel' }, h('h2', {}, T`Text`), h('label', { class: 'f' }, T`Überschrift`, field('title', e.name, 80)), h('label', { class: 'f' }, T`Einladungstext`, field('text', defText, 200, true)),
      sw('when', T`Termin zeigen`), e.place && sw('place', T`Ort zeigen`), e.codeword && sw('word', T`Codewort zeigen`, T`Ohne Aufdruck musst du es deinen Gästen anders mitteilen.`), sw('link', T`Adresse und Code zeigen`, T`Für alle, die den QR-Code nicht scannen können.`), h('p', { class: 'small soft' }, T`Die Farbe und den Termin änderst du unter „Einstellungen“.`))))];
}

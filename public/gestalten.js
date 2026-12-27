// Eigene Entwürfe laden, speichern und Bilder dafür aussuchen
import { T } from './i18n.js';
import { api, ApiError, at, attempt, btn, clock, h, sheet, toast } from './common.js';
import { decorate } from './layouts.js';
import { uid } from './entwurf.js';

/** Foto vom Gerät oder aus der Galerie. copy: Galeriebilder als eigene Kopie ablegen, damit der Entwurf auch nach dem Löschen vollständig bleibt. */
export function photoPicker(D, url, { copy = true } = {}) {
  const put = async (body, from) => {
    toast(T`Foto wird eingefügt`);
    const r = await fetch(at(url(`/karte${from ? `?from=${from}` : ''}`)), { method: 'POST', body: from ? undefined : body, headers: from ? {} : { 'Content-Type': 'application/octet-stream' } }).catch(() => null), j = await r?.json().catch(() => null);
    if (!r?.ok) throw new ApiError(r?.status || 0, j || { error: T`Das Foto konnte nicht übertragen werden.` }); return `k:${j.id}`;
  };
  return (use) => {
    const list = D.media.filter((m) => m.st === 'ready' && m.ok && !m.hid && (copy || m.type === 'photo')), file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: attempt(async () => { const f = file.files[0]; file.value = ''; if (!f) return; const ref = await put(f); d.close(); use(ref); }) });
    const d = sheet(T`Foto wählen`, file, btn(T`Foto vom Gerät`, () => file.click(), { ic: 'plus', cls: 'main wide' }), list.length > 0 && [h('h3', {}, T`Aus der Galerie`), h('div', { class: 'grid' }, list.map((m) => h('button', { type: 'button', class: 'cell', 'aria-label': T`Bild von ${m.name}`, onclick: attempt(async () => { d.close(); use(copy ? await put(null, m.id) : `m:${m.id}`); }) }, h('img', { src: `/m/${m.id}/thumb`, alt: '', loading: 'lazy' }), m.type === 'video' && h('span', { class: 'tag' }, clock(m.dur)))))]);
  };
}
/** Alle Entwürfe einer Veranstaltung */
export async function loadDesigns(url) {
  const all = await api('GET', url('/entwurf'));
  return { all, async save(kind, body) { const r = await api('PUT', url(`/entwurf/${kind}`), { ...body, at: all[kind]?.at || 0 }); all[kind] = { ...body, at: r.at }; }, async drop(kind) { if (!all[kind]) return; await api('DELETE', url(`/entwurf/${kind}`)); delete all[kind]; } };
}
const cache = new Map();
/** Schmuck einer Vorlage, einmal gerechnet und dann nur noch kopiert */
export const dekoOf = (data, look) => (c, k, doc, width) => {
  const W = k.side === 'mini' ? 1004 : 1654, H = Math.round(doc.h * W / 1000), px = Math.min(W, width), key = `${JSON.stringify(k)}${data.color}${look}${px}${H}`;
  if (!cache.has(key)) { const x = document.createElement('canvas'); x.width = px; x.height = Math.round(H * px / W); const g = x.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(px / W, px / W); decorate(g, k, data, W, H); cache.set(key, x); while (cache.size > 12) cache.delete(cache.keys().next().value); }
  c.drawImage(cache.get(key), 0, 0, 1000, doc.h);
};
/** Ergebnis von `explode` als Seite für den Editor */
export const toDoc = ({ items, deko }, h) => ({ h, bg: { c: '@', deko }, items: items.map((i) => ({ id: uid(), ...i })) });

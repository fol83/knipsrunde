// Übersicht zum Herunterladen: alles als ZIP oder eine eigene Auswahl
import { locale, T } from './i18n.js';
import { api, at, ApiError, attempt, btn, clock, fill, h, icon, plural, sheet, toast } from './common.js';

const size = (b) => (b > 1e9 ? T`${(b / 1e9).toLocaleString(locale, { maximumFractionDigits: 1 })} GB` : T`${Math.max(1, Math.round(b / 1e6)).toLocaleString(locale)} MB`);
const count = (l) => { const p = l.filter((m) => m.type === 'photo').length, v = l.length - p; return [p && plural(p, T`Foto`, T`Fotos`), v && plural(v, T`Video`, T`Videos`)].filter(Boolean).join(T` und `) || T`Nichts`; };

/**
 * items: Bilder, all: Adresse für „alles“ oder null, pick: Adresse zum Vormerken, zip(sel): Adresse der Auswahl,
 * filters: { Name: Prüfung }, kind: 'web' oder 'orig', sizes: Größen zeigen, blank: in neuem Fenster öffnen
 */
export function downloads({ title, items, all, allLabel, pick, zip, filters, kind = 'web', sizes, blank, extra }) {
  const chosen = new Set(); let on = 'Alle';
  const F = { Alle: () => true, Fotos: (m) => m.type === 'photo', Videos: (m) => m.type === 'video', ...filters };
  const grid = h('div', { class: 'grid pickgrid' }), chips = h('div', { class: 'seg' }), foot = h('div', { class: 'pickbar' }), mark = h('div', { class: 'row' });
  const cells = new Map(items.map((m) => [m.id, h('button', { type: 'button', class: 'cell', 'aria-pressed': 'false', 'aria-label': T`${m.type === 'video' ? T`Video` : T`Foto`} von ${m.name}`, onclick: () => { chosen.has(m.id) ? chosen.delete(m.id) : chosen.add(m.id); draw(); } },
    h('img', { src: `/m/${m.id}/thumb`, alt: '', loading: 'lazy' }), m.type === 'video' && h('span', { class: 'tag' }, clock(m.dur)), h('span', { class: 'tick' }, icon('check')))]));
  const list = () => items.filter(F[on]);
  function draw(refill) {
    if (refill) {
      fill(chips, Object.keys(F).filter((k) => k === 'Alle' || items.some(F[k])).map((k) => h('button', { type: 'button', 'aria-pressed': String(k === on), onclick: () => { on = k; draw(true); } }, `${T(k).replace(/^./, (c) => c.toUpperCase())} ${items.filter(F[k]).length}`)));
      fill(grid, list().map((m) => cells.get(m.id)));
    }
    for (const [id, el] of cells) el.setAttribute('aria-pressed', String(chosen.has(id)));
    const l = list(), full = l.length > 0 && l.every((m) => chosen.has(m.id)), sel = items.filter((m) => chosen.has(m.id));
    fill(mark, h('p', { class: 'grow small soft' }, T`Tippe an, was du haben möchtest.`), btn(full ? T`Keine` : T`Alle markieren`, () => { l.forEach((m) => (full ? chosen.delete(m.id) : chosen.add(m.id))); draw(); }, { cls: 'small' }));
    foot.hidden = !sel.length;
    const phone = navigator.canShare && matchMedia('(pointer: coarse)').matches && kind === 'web' && sel.length <= 30;
    fill(foot, h('b', {}, T`${count(sel)} ausgewählt${sizes ? `, ${size(sel.reduce((s, m) => s + m.size, 0))}` : ''}`), h('div', { class: 'row' }, phone && btn(T`In Fotos sichern`, attempt((e) => toPhotos(sel, e.currentTarget)), { ic: 'share', cls: 'main grow' }), btn(sel.length === 1 ? T`Herunterladen` : T`Als ZIP`, attempt(() => get(sel)), { ic: 'download', cls: `grow ${phone ? '' : 'main'}` })));
  }
  async function get(sel) {
    if (sel.length === 1) { h('a', { href: `/m/${sel[0].id}/${kind}?dl=1&s=${sel[0].s}`, download: '' }).click(); return; }
    const { sel: id } = await api('POST', pick, { ids: sel.map((m) => m.id) }), href = zip(id);
    // In der installierten App muss der Download in einem Browserfenster landen, und das darf nur ein echter Tipp öffnen
    if (blank) { const d = sheet(T`ZIP ist bereit`, h('a', { class: 'btn main wide', href, target: '_blank', onclick: () => d.close() }, icon('download'), T`Jetzt herunterladen`)); return; }
    h('a', { href, download: '' }).click(); toast(T`Der Download startet`);
  }
  /** Auf dem Handy über das Teilen-Menü direkt in die Fotos-App */
  async function toPhotos(sel, b) {
    b.disabled = true; const text = b.lastChild, files = [];
    try {
      for (const m of sel) {
        text.textContent = T`Lade ${files.length + 1} von ${sel.length}`;
        const r = await fetch(at(`/m/${m.id}/web?dl=1&s=${m.s}`)).catch(() => null);
        if (!r?.ok) throw new ApiError(0, { error: T`Ein Bild konnte nicht geladen werden. Versuch es noch einmal oder nimm die ZIP-Datei.` });
        const f = await r.blob(); files.push(new File([f], `${m.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 8)}.${m.type === 'video' ? 'mp4' : 'jpg'}`, { type: f.type }));
      }
    } finally { b.disabled = false; text.textContent = T`In Fotos sichern`; }
    if (!navigator.canShare({ files })) throw new Error(T`So viele Dateien nimmt dein Handy nicht auf einmal. Nimm weniger oder die ZIP-Datei.`);
    const d = sheet(T`Bereit zum Sichern`, h('p', {}, T`Wähle im nächsten Schritt „Bilder sichern“ oder deine Fotos-App.`), btn(T`${count(sel)} sichern`, attempt(async () => { try { await navigator.share({ files }); d.close(); } catch (e) { if (e.name !== 'AbortError') throw new Error(T`Das hat nicht geklappt. Nimm die ZIP-Datei.`); } }), { cls: 'main wide' }));
  }
  const d = sheet(title, all && h('a', { class: 'btn main wide', href: all, target: blank ? '_blank' : null }, icon('download'), allLabel || T`Alles als ZIP (${count(items)}${sizes ? `, ${size(items.reduce((s, m) => s + m.size, 0))}` : ''})`), extra, h('h3', {}, all ? T`Oder einzeln auswählen` : T`Auswählen`), chips, mark, grid, foot);
  d.classList.add('wide'); draw(true);
  return d;
}

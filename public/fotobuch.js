// Fotobuch: Fotos auswählen, Entwurf ansehen und als PDF oder Bilderpaket herunterladen
import { locale, T } from './i18n.js';
import { api, ask, attempt, btn, fill, h, icon, plural, stack } from './common.js';
import { BLEED, FORMATS, fonts, layoutsFor, makePdf, pageDoc, pagesOf, paint } from './buch.js';
import { drawDoc, prepare, uid } from './entwurf.js';
import { loadDesigns, photoPicker } from './gestalten.js';
import { openEditor } from './werkstatt.js';

const dayKey = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short' }), hour = 36e5;
/** Fotos, die sich zum Drucken eignen: freigegeben, scharf, je Serie nur das beste */
export const printable = (D) => stack(D.media.filter((m) => m.type === 'photo' && m.st === 'ready' && m.ok && !m.hid && !m.adult && !m.sus)).map((p) => p[0]);
/** Beste Auswahl, gleichmäßig über Tage oder Stunden verteilt: Favoriten zuerst, dann Herzen, dann Schärfe */
export function choose(list, n, trip) {
  if (list.length <= n) return new Set(list.map((m) => m.id));
  const score = (m) => (m.fav ? 1000 : 0) + m.hearts * 10 + Math.min(5, (m.blur || 0) * 5) - (m.w * m.h < 15e5 ? 200 : 0), by = new Map();
  for (const m of list) { const k = trip ? dayKey.format(m.at) : Math.floor(m.at / hour); if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
  const piles = [...by.values()].map((l) => l.sort((a, b) => score(b) - score(a))), out = new Set(list.filter((m) => m.fav).slice(0, n).map((m) => m.id));
  for (let i = 0; out.size < n && i < list.length; i++) for (const p of piles) if (p[i] && out.size < n) out.add(p[i].id);
  return out;
}
const NAMES = () => ({ q15: T`Quadrat, klein`, q21: T`Quadrat, mittel`, q30: T`Quadrat, groß`, l19: T`Quer, klein`, l28: T`Quer, etwa A4`, l38: T`Quer, sehr groß`, p21: T`Hoch, etwa A4`, p28: T`Hoch, sehr groß` });
const cm = (f) => FORMATS[f].map((x) => (x / 10).toLocaleString(locale)).join(' × ');
export function bookView(D, url) {
  const list = printable(D).sort((a, b) => a.at - b.at), trip = Boolean(D.event.trip), favs = list.filter((m) => m.fav).length;
  if (!list.length) return h('div', { class: 'empty', 'data-tour': 'fotobuch' }, h('h2', {}, T`Noch keine Fotos für ein Buch`), h('p', { class: 'soft' }, T`Sobald freigegebene Fotos da sind, stellst du hier dein Fotobuch zusammen.`));
  const book = { ev: D.event, format: 'l28', title: D.event.name, texts: true }; let own = null, qrImg = null; let density = 'mittel', pages = [], timer;
  const about = (n) => T`etwa ${pagesOf([...choose(list, n, trip)].map((id) => list.find((m) => m.id === id)).sort((a, b) => a.at - b.at), D.event, trip && D.trip).length - 2} Seiten`;
  const sizes = [[40, T`Klein, etwa 40 Fotos`], [80, T`Mittel, etwa 80 Fotos`], [150, T`Groß, etwa 150 Fotos`], favs > 0 && [0, T`Nur Favoriten`, plural(favs, T`Foto`, T`Fotos`)], [1e6, T`Alle geeigneten`, plural(list.length, T`Foto`, T`Fotos`)]].filter((x) => x && (x[0] < list.length || [0, 1e6].includes(x[0])));
  let size = sizes.find((x) => x[0] > 0)[0], chosen; const grid = h('div', { class: 'grid pickgrid pickbox' }), sum = h('b', { 'aria-live': 'polite' }), get = btn(T`Bilderpaket herunterladen`, null, { ic: 'download', cls: 'main' });
  const cells = new Map(list.map((m) => [m.id, h('button', { type: 'button', class: 'cell', 'aria-label': T`Foto von ${m.name}`, onclick: () => { chosen.has(m.id) ? chosen.delete(m.id) : chosen.add(m.id); mark(); } }, h('img', { src: `/m/${m.id}/thumb`, alt: '', loading: 'lazy' }), m.w * m.h < 15e5 && h('span', { class: 'tag' }, T`Klein`), h('span', { class: 'tick' }, icon('check')))]));
  const mark = () => { for (const [id, el] of cells) el.setAttribute('aria-pressed', String(chosen.has(id))); sum.textContent = T`${plural(chosen.size, T`Foto`, T`Fotos`)} ausgewählt`; get.disabled = !chosen.size; pdf.disabled = !chosen.size && !mine(); clearTimeout(timer); timer = setTimeout(plan, 150); };
  const pick = () => { chosen = size === 0 ? new Set(list.filter((m) => m.fav).map((m) => m.id)) : choose(list, size, trip); mark(); };
  const kinds = h('div', { class: 'choices', role: 'radiogroup', 'aria-label': T`Umfang` }, sizes.map(([n, t, i]) => h('label', {}, h('input', { type: 'radio', name: 'umfang', checked: n === size, onchange: () => { size = n; pick(); } }), h('span', {}, h('b', {}, t), h('small', {}, i || about(n))))));
  get.addEventListener('click', attempt(async () => { const { sel } = await api('POST', url('/pick'), { ids: [...chosen] }); h('a', { href: url(`/fotobuch?sel=${sel}`), download: '' }).click(); }));
  if (trip) { let last = ''; const f = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }); fill(grid, list.flatMap((m) => { const d = dayKey.format(m.at), head = d !== last && h('h3', { class: 'gridday' }, f.format(m.at)); last = d; return [head, cells.get(m.id)]; })); } else fill(grid, [...cells.values()]);

  /* ---------- Entwurf ---------- */
  const strip = h('div', { class: 'spreads', tabindex: 0, role: 'group', 'aria-label': T`Vorschau der Seiten` }), info = h('p', { class: 'small soft', 'aria-live': 'polite' }), pdf = btn(T`Entwurf als PDF`, null, { ic: 'download', cls: 'main' });
  const watch = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { watch.unobserve(x.target); x.target.draw(); } }, { rootMargin: '200px' });
  /* Selbst gestaltetes Buch: Die Seiten liegen fest auf dem Server, die Auswahl oben ändert sie nicht mehr */
  const env = () => ({ url, color: D.event.hex, qr: qrImg, text: (i, n) => (i.b === 'seite' ? String(n) : i.b === 'title' ? book.title : i.s || '') });
  const mine = () => own?.all.buch, paintOwn = async (c, page, n, b, { px, big, bleed = 0 }) => { const W = FORMATS[mine().format][0], e = env(); await prepare(page.doc, e, big); drawDoc(c, page.doc, { ...e, text: (i) => e.text(i, n) }, { px: W * px, bleed: bleed / W * 1000, big }); };
  const edit = attempt(async () => {
    own ||= await loadDesigns(url); if (!qrImg) { const i = new Image(); i.src = `data:image/svg+xml;base64,${btoa(atob(D.qr.split(',')[1]).replace('<svg ', '<svg width="1000" height="1000" '))}`; await i.decode().catch(() => {}); qrImg = i; } await fonts();
    const b = mine(), format = b?.format || book.format, name = b?.title || book.title, list2 = b?.pages || pages.map((p, n) => { const d = pageDoc(p, n, { ...book }); for (const i of d.items) i.id = uid(); return { key: uid(), doc: d }; }); if (!list2.length) return;
    await openEditor({ title: T`Fotobuch gestalten`, pages: list2, at: list2[0].key, env: env(), book: true, mm: FORMATS[format][0], trip, photo: photoPicker(D, url, { copy: false }), binds: [['seite', T`Seitenzahl`]], starts: () => layoutsFor(format), pageName: (n, all) => (n === 0 ? T`Titel` : n === all - 1 ? T`Rückseite` : T`Seite ${n}`), save: (l) => own.save('buch', { format, title: name, pages: l }) });
    plan(); state();
  });
  const drop = attempt(async () => { if (!await ask(T`Zurück zum automatischen Entwurf?`, T`Dein selbst gestaltetes Buch wird gelöscht. Das lässt sich nicht rückgängig machen.`, T`Löschen`)) return; await own.drop('buch'); plan(); state(); });
  const mineBox = h('div', { class: 'stack' }), opts = h('div', {});
  function state() { const b = mine(); opts.hidden = Boolean(b); fill(mineBox, b ? [h('p', {}, h('b', {}, T`Dein selbst gestaltetes Buch`), h('br'), h('span', { class: 'small soft' }, T`Das PDF zeigt genau diese Seiten. Eine neue Auswahl oben gilt nur noch für das Bilderpaket.`)), b.pages.length % 2 && h('p', { class: 'small bad' }, T`Die Seitenzahl ist ungerade. Füge eine Seite hinzu oder lösche eine, sonst passt die Rückseite nicht.`), h('div', { class: 'row' }, btn(T`Weiter gestalten`, edit, { ic: 'edit', cls: 'main' }), btn(T`Zurück zum automatischen Entwurf`, drop, { cls: 'small' }))] : [btn(T`Im Editor selbst gestalten`, edit, { ic: 'edit', cls: 'wide' }), h('p', { class: 'small soft' }, T`Übernimmt alle Seiten so, wie du sie hier siehst. Danach verschiebst du Bilder, schreibst Texte und fügst Seiten hinzu.`)]); }
  loadDesigns(url).then((x) => { own = x; if (mine()) { plan(); state(); } }, () => {});
  function plan() {
    if (mine()) {
      watch.disconnect(); const b = mine(), [W, H] = FORMATS[b.format], tall = 230, px = tall / H * Math.min(2, devicePixelRatio || 1), P = b.pages; pages = P;
      const leaf = (n) => { const c = h('canvas', { role: 'img', 'aria-label': n === 0 ? T`Titelseite` : n === P.length - 1 ? T`Rückseite` : T`Seite ${n}`, style: `height:${tall}px;width:${tall * W / H}px` }); c.draw = () => paintOwn(c, P[n], n, null, { px }).catch(() => {}); watch.observe(c); return c; }, out = [h('div', {}, leaf(0))];
      for (let n = 1; n < P.length - 1; n += 2) out.push(h('div', {}, leaf(n), n + 1 < P.length - 1 && leaf(n + 1))); out.push(h('div', {}, leaf(P.length - 1))); fill(strip, out); pdf.disabled = false; info.textContent = T`${P.length - 2} Innenseiten in ${cm(b.format)} cm, dazu Titel- und Rückseite.`; return;
    }
    const l = list.filter((m) => chosen.has(m.id)); watch.disconnect();
    if (!l.length) { pages = []; fill(strip); info.textContent = ''; return; }
    pages = pagesOf(l, D.event, trip && D.trip, density); const [W, H] = FORMATS[book.format], tall = 230, px = tall / H * Math.min(2, devicePixelRatio || 1), my = { ...book };
    const leaf = (i) => { const c = h('canvas', { role: 'img', 'aria-label': i === 0 ? T`Titelseite` : i === pages.length - 1 ? T`Rückseite` : T`Seite ${i}`, style: `height:${tall}px;width:${tall * W / H}px` }); c.draw = () => fonts().then(() => paint(c, pages[i], i, my, { px })).catch(() => {}); watch.observe(c); return c; };
    const at = strip.scrollLeft; fill(strip, h('div', {}, leaf(0)), Array.from({ length: (pages.length - 2) / 2 }, (_, k) => h('div', {}, leaf(k * 2 + 1), leaf(k * 2 + 2))), h('div', {}, leaf(pages.length - 1))); strip.scrollLeft = at;
    info.textContent = T`${pages.length - 2} Innenseiten in ${cm(book.format)} cm, dazu Titel- und Rückseite.`;
  }
  const opt = (label, el, hint) => h('label', { class: 'f' }, label, hint && h('small', {}, hint), el), bleed = h('input', { type: 'checkbox' });
  const names = NAMES(), format = h('select', { onchange: () => { book.format = format.value; plan(); } }, Object.keys(FORMATS).map((f) => h('option', { value: f, selected: f === book.format }, T`${names[f]}, ${cm(f)} cm`)));
  const dense = h('select', { onchange: () => { density = dense.value; plan(); } }, [['luftig', T`Luftig, 1 bis 2 Bilder je Seite`], ['mittel', T`Ausgewogen, 1 bis 3 Bilder je Seite`], ['dicht', T`Dicht, 2 bis 4 Bilder je Seite`]].map(([v, t]) => h('option', { value: v, selected: v === density }, t)));
  const title = h('input', { maxlength: 60, value: book.title, onchange: () => { book.title = title.value.trim(); plan(); } }), texts = h('input', { type: 'checkbox', checked: true, onchange: () => { book.texts = texts.checked; plan(); } });
  pdf.addEventListener('click', attempt(async () => {
    const say = pdf.lastChild, was = say.textContent; pdf.disabled = true;
    try {
      const m = mine(); const blob = await makePdf(pages, m ? { ev: D.event, format: m.format, title: m.title } : { ...book }, { ...(m ? { draw: paintOwn } : {}), bleed: bleed.checked ? BLEED : 0, progress: (i, n) => { say.textContent = T`Seite ${i + 1} von ${n}`; }, stop: () => !pdf.isConnected });
      if (blob) { const u = URL.createObjectURL(blob); h('a', { href: u, download: `${(book.title || D.event.name).replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'Fotobuch'}_${cm(m ? m.format : book.format).replace(' × ', 'x').replaceAll(',', '-')}.pdf` }).click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
    } finally { say.textContent = was; pdf.disabled = !chosen.size && !mine(); }
  }));
  pick(); clearTimeout(timer); plan(); state();
  const step = (n, t, ...x) => h('div', { class: 'panel', 'data-tour': n === 1 ? 'fotobuch' : null }, h('h2', {}, `${n}. ${t}`), x), ul = (l, ol) => h(ol ? 'ol' : 'ul', { class: ol ? 'steps' : 'plain small' }, l.map((t) => h('li', {}, t)));
  return [h('p', { class: 'soft' }, T`Aus euren besten Bildern wird ein gedrucktes Buch. Hier wählst du die Bilder aus und siehst einen Entwurf. Wo du drucken lässt, entscheidest du.`),
    step(1, T`Bilder auswählen`, kinds, h('p', { class: 'small soft' }, T`Ausgewählt werden Favoriten und Bilder mit Herzen, gut über die Zeit verteilt. Doppelte, unscharfe und zurückgehaltene bleiben draußen.`), h('div', { class: 'row between' }, sum, h('span', { class: 'small soft' }, T`Antippen nimmt ein Bild dazu oder lässt es weg.`)), grid),
    step(2, T`Entwurf ansehen`, fill(opts, h('div', { class: 'two bookopts' }, opt(T`Titel`, title), opt(T`Format`, format), opt(T`Bilder je Seite`, dense), h('label', { class: 'switch' }, h('span', {}, trip ? T`Bildtexte und Notizen zeigen` : T`Bildtexte zeigen`), texts))), strip, info, mineBox,
      h('details', {}, h('summary', {}, T`Für die Druckerei`), h('label', { class: 'switch', style: 'padding-top:8px' }, h('span', {}, T`3 mm Beschnitt an allen Seiten`, h('small', {}, T`Nur einschalten, wenn der Anbieter fertige PDF-Seiten annimmt und das verlangt.`)), bleed)), pdf,
      h('p', { class: 'small soft' }, T`Das PDF entsteht auf diesem Gerät. Es zeigt Titelseite, Innenseiten und Rückseite einzeln und eignet sich zum Abstimmen, als Vorlage und für den Druck zu Hause oder im Copyshop.`), trip && h('a', { class: 'btn', href: `/e/${D.event.code}/reise`, target: '_blank' }, icon('book'), T`Reisebuch mit Landkarte ansehen`)),
    step(3, T`Bilder für den Druck laden`, h('p', {}, T`Eine ZIP-Datei mit den ausgewählten Fotos in voller Größe als JPEG, der Reihe nach nummeriert und mit Aufnahmedatum. Dazu eine Textdatei mit Bildunterschriften${trip ? T`, Orten und Notizen` : ''} zum Hineinkopieren.`), get, h('p', { class: 'small soft' }, T`Bei vielen iPhone-Fotos dauert es etwas.`)),
    step(4, T`Buch drucken lassen`, h('p', {}, T`Fotobücher gibt es online, in Drogerien, Fotogeschäften und Copyshops. So geht es bei fast allen:`), ul([
      T`Vergleiche Format, höchste Seitenzahl, Papier, Lieferzeit und den Preis samt Versand. Der Entwurf zeigt dir, wie viele Seiten du brauchst.`, T`Entpacke die ZIP-Datei am Computer.`, T`Lege beim Anbieter ein Buch in deinem Format an und lade alle Bilder aus dem Ordner „Fotos“ hoch.`,
      T`Sortiere nach Dateiname, dann stimmt die Reihenfolge. Viele Programme verteilen die Bilder danach von selbst auf die Seiten.`, T`Gestalte nach, was dir am Entwurf gefällt, und kopiere Bildtexte aus der Textdatei hinein.`, T`Blättere vor dem Bestellen jede Seite durch: Liegen Gesichter in der Mitte am Falz oder zu nah am Rand? Warnt das Programm vor zu kleinen Bildern?`], true),
      h('p', { class: 'small soft' }, T`Nimmt ein Anbieter fertige PDF-Seiten an, prüfe vorher seine Vorgaben zu Maßen, Beschnitt und Seitenzahl. Den Einband verlangen viele als eigene Datei.`),
      h('details', {}, h('summary', {}, T`Papier und Bindung kurz erklärt`), ul([T`Hardcover hält am längsten, Softcover ist leichter und günstiger, geheftet reicht für wenige Seiten.`, T`Mattes Papier spiegelt nicht, glänzendes lässt Farben kräftiger wirken.`, T`Flachbindung (Layflat) lohnt sich, wenn Bilder über beide Seiten laufen.`, T`Fotopapier ist dicker und steifer als gedrucktes Papier, deshalb passen weniger Seiten hinein.`]))),
    h('div', { class: 'panel' }, h('h2', {}, T`Sicher bestellen`), ul([T`Es geht nichts von allein an einen Anbieter. Du lädst die Bilder selbst dort hoch, erst dann verlassen sie deinen Server.`, T`Standorte und Gerätedaten sind aus den Fotos im Paket entfernt.`, T`Frage alle, die groß zu sehen sind, bevor du Bücher verschenkst oder verkaufst. Bei Kindern die Eltern.`, T`Lade Software und Apps nur von der Seite des Anbieters oder aus dem App-Store.`, T`Lösche dein Projekt und die Bilder beim Anbieter, wenn das Buch angekommen ist.`]))];
}

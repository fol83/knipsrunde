// Eigene Entwürfe prüfen: Es kommt nur durch, was der Editor kennt. So landet nichts Fremdes in Karten, Büchern oder Rahmen.
const FACES = ['anybody', 'normal', 'fraunces', 'oswald', 'caveat', 'vibes', 'pacifico'], SHAPES = ['eck', 'rund', 'kreis', 'bogen', 'herz', 'stern', 'blume', 'sechseck', 'dreieck', 'blase', 'band', 'linie'];
const BINDS = ['title', 'facts', 'text', 'word', 'link', 'hint', 'seite'], one = (v, l, d) => (l.includes(v) ? v : d), num = (v, a, b, d) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(b, Math.max(a, Number(v))) : d);
const color = (v, d) => (v === '@' || /^#[0-9a-f]{3,8}$/i.test(v) ? v : d), str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, '').slice(0, n) : '');
const photo = (p) => (/^[km]:[\w-]{8,40}$/.test(p?.ref) ? { ref: p.ref, x: num(p.x, 0, 1, 0.5), y: num(p.y, 0, 1, 0.5), z: num(p.z, 1, 4, 1) } : null);
/** Kinds: 1000 Einheiten sind eine Blattbreite. Elemente dürfen etwas über den Rand ragen. */
export const KINDS = { vorn: 1, rueck: 1, mini: 1, hinweis: 1, rahmenq: 1, rahmenh: 1, buch: 400 };
export function cleanDoc(d, looks) {
  const h = num(d?.h, 200, 4000, 1414), b = d?.bg || {}, bg = { c: color(b.c, '#ffffff') };
  if (color(b.c2)) { bg.c2 = b.c2; bg.a = num(b.a, 0, 360, 180); }
  if (['punkte', 'streifen', 'karo', 'konfetti', 'herzen', 'sterne', 'wellen'].includes(b.m)) Object.assign(bg, { m: b.m, mc: color(b.mc, '#1b1f3b'), mo: num(b.mo, 0, 1, 0.25), ms: num(b.ms, 0.3, 4, 1) });
  if (photo(b.p)) { bg.p = photo(b.p); bg.dim = num(b.dim, 0, 1, 0); }
  if (b.deko && /^\w{2,20}$/.test(b.deko.l)) bg.deko = { l: b.deko.l, side: one(b.deko.side, ['vorn', 'rueck', 'mini', 'hinweis'], 'vorn'), n: Math.round(num(b.deko.n, 0, 6, 0)), title: str(b.deko.title, 80), hint: Boolean(b.deko.hint), word: Boolean(b.deko.word), link: Boolean(b.deko.link), wifi: Boolean(b.deko.wifi) };
  const items = (Array.isArray(d?.items) ? d.items : []).slice(0, 80).map((i, n) => {
    if (!i || !['text', 'foto', 'form', 'motiv', 'qr', 'fenster'].includes(i.t)) return null;
    const o = { id: /^\w{3,30}$/.test(i.id) ? i.id : `e${n}x${Date.now().toString(36)}`, t: i.t, x: num(i.x, -4000, 5000, 0), y: num(i.y, -4000, 8000, 0), w: num(i.w, 4, 6000, 200), h: num(i.h, 2, 6000, 200), r: num(i.r, -360, 360, 0) };
    if (i.lock) o.lock = true; if (i.sh) o.sh = true; if (num(i.o, 0, 1, 1) < 1) o.o = num(i.o, 0.05, 1, 1); if (num(i.rad, 0, 3000, 0)) o.rad = num(i.rad, 0, 3000, 0);
    if (i.t === 'text') { if (BINDS.includes(i.b)) o.b = i.b; else o.s = str(i.s, 600); Object.assign(o, { f: one(i.f, FACES, 'normal'), wt: num(i.wt, 100, 900, 500), st: one(i.st, ['expanded', 'extra-expanded'], ''), z: num(i.z, 4, 1200, 40), c: color(i.c, '#1b1f3b'), al: one(i.al, ['links', 'mitte', 'rechts'], 'links'), va: one(i.va, ['oben', 'mitte', 'unten'], 'oben'), lh: num(i.lh, 0.7, 3, 1.15) }); if (color(i.bg)) o.bg = i.bg; if (i.pad) o.pad = num(i.pad, 0, 400, 0); }
    if (i.t === 'foto') Object.assign(o, { k: one(i.k, SHAPES, 'eck'), p: photo(i.p), bw: num(i.bw, 0, 300, 0), bc: color(i.bc, '#ffffff'), tone: one(i.tone, ['sw', 'sepia', 'warm', 'blass'], ''), dim: num(i.dim, 0, 1, 0), ...(i.pola ? { pola: true } : {}) });
    if (i.t === 'form') Object.assign(o, { k: one(i.k, SHAPES, 'eck'), c: color(i.c, ''), sc: color(i.sc, '#1b1f3b'), sw: num(i.sw, 0, 200, 0), ...(i.dash ? { dash: true } : {}) });
    if (i.t === 'motiv') { if (!looks.includes(i.k)) return null; o.k = i.k; }
    if (i.t === 'qr') Object.assign(o, { k: one(i.k, ['feier', 'wlan'], 'feier'), bg: i.bg === '' ? '' : color(i.bg, '#ffffff') });
    if (i.t === 'fenster') { o.k = one(i.k, SHAPES.filter((x) => x !== 'linie'), 'eck'); o.r = 0; }
    return o;
  }).filter(Boolean);
  return { h, bg, items };
}
/** Ganzer Entwurf: eine Seite, beim Fotobuch viele samt Einstellungen */
export function cleanDesign(kind, b, looks, formats) {
  if (kind !== 'buch') return { doc: cleanDoc(b?.doc, looks) };
  const pages = (Array.isArray(b?.pages) ? b.pages : []).slice(0, KINDS.buch).map((p, n) => ({ key: /^\w{1,30}$/.test(p?.key) ? p.key : `s${n}`, doc: cleanDoc(p?.doc, looks) }));
  return { format: one(b?.format, formats, formats[0]), title: str(b?.title, 60), pages };
}
/** Bilder, die ein Entwurf benutzt */
export const usedIn = (text) => new Set([...String(text).matchAll(/"ref":"k:([\w-]+)"/g)].map((m) => m[1]));

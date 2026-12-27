// Editor für eigene Entwürfe: Elemente antippen, verschieben, drehen, gestalten. Mit Finger, Maus und Tastatur.
import { T } from './i18n.js';
import { attempt, btn, fill, h, icon, iconBtn, sheet, toast } from './common.js';
import { OCCASIONS, findOccasions } from './anlass.js';
import { clone, drawDoc, FACES, fresh, outline, PATTERNS, prepare, SHAPES, uid } from './entwurf.js';

const COLORS = ['#1b1f3b', '#ffffff', '#f6efe3', '#ff5a4e', '#f39c1f', '#ffc72e', '#7bbf4b', '#17806d', '#2b6df5', '#7a4fd0', '#e2558f', '#8a5a3c', '#6b7080'];
const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; }, rad = (d) => d * Math.PI / 180, R = (n) => Math.round(n * 10) / 10;
/** Liegt der Punkt im (gedrehten) Kasten? */
const inside = (i, x, y, more = 0) => { const [a, b] = rot(x - i.x - i.w / 2, y - i.y - i.h / 2, -rad(i.r || 0)); return Math.abs(a) <= i.w / 2 + more && Math.abs(b) <= Math.max(i.h / 2, 14) + more; };

/**
 * o: { title, pages: [{ key, name, doc }], at, env, book, photo(use) öffnet die Bildauswahl, save(pages) speichert, starts(page) Vorlagen: [{ name, doc }], binds: [[schlüssel, name]], tools }
 * Liefert ein Versprechen, das beim Schließen die Seiten zurückgibt.
 */
export function openEditor(o) {
  return new Promise((done) => {
    let pages = o.pages, cur = Math.max(0, pages.findIndex((p) => p.key === o.at)), sel = null, mode = null, scale = 1, saved = JSON.stringify(pages), timer, saving = Promise.resolve(), alive = true;
    const past = [], future = [], doc = () => pages[cur].doc, item = () => doc().items.find((i) => i.id === sel) || null, env = () => ({ ...o.env, page: cur, text: (i) => o.env.text(i, cur) });
    const canvas = h('canvas', { role: 'img', 'aria-label': T`Entwurf` }), over = h('div', { class: 'wover' }), paper = h('div', { class: 'wpaper' }, canvas, over), stage = h('div', { class: 'wstage', tabindex: 0, 'aria-label': T`Zeichenfläche` }, paper);
    const panel = h('div', { class: 'wpanel' }), strip = h('div', { class: 'wstrip', role: 'tablist', 'aria-label': T`Seiten` }), state = h('span', { class: 'small soft', 'aria-live': 'polite' });
    const undoB = iconBtn('undo', T`Rückgängig`, () => step(past, future)), redoB = iconBtn('redo', T`Wiederherstellen`, () => step(future, past));

    /* ---------- Zeichnen ---------- */
    let frame = 0, run = 0;
    const ratio = () => Math.min(2, devicePixelRatio || 1);
    function size() { const b = stage.getBoundingClientRect(), pad = b.width < 600 ? 20 : 56, w = Math.max(80, Math.min(b.width - pad, (b.height - pad) * 1000 / doc().h)); scale = w / 1000; paper.style.width = `${w}px`; paper.style.height = `${doc().h * scale}px`; }
    const now = () => { frame = 0; if (alive) { drawDoc(canvas, doc(), env(), { px: Math.round(1000 * scale * ratio()), edit: true }); marks(); } };
    const draw = () => { frame ||= requestAnimationFrame(now); };
    async function show() { const my = ++run; size(); draw(); await prepare(doc(), o.env); if (my === run) draw(); }
    /* Auswahlrahmen mit Griffen */
    let lines = [];
    function marks() {
      const i = item(), px = (n) => `${n * scale}px`; over.textContent = '';
      for (const [k, v] of lines) over.append(h('i', { class: `wline ${k}`, style: k === 'x' ? `left:${px(v)}` : `top:${px(v)}` }));
      if (!i) return;
      const hs = i.lock ? [] : mode === 'schnitt' ? [] : [[-1, -1], [1, -1], [1, 1], [-1, 1], ...(['qr', 'motiv'].includes(i.t) ? [] : [[0, -1], [1, 0], [0, 1], [-1, 0]])];
      over.append(h('div', { class: `wsel ${i.lock ? 'locked' : ''} ${mode === 'schnitt' ? 'crop' : ''}`, style: `left:${px(i.x)};top:${px(i.y)};width:${px(i.w)};height:${px(i.h)};transform:rotate(${i.r || 0}deg)` },
        hs.filter(([x, y]) => (x && y) || (x ? i.h : i.w) * scale > 60).map(([x, y]) => h('b', { class: x && y ? 'c' : 'e', 'data-x': x, 'data-y': y, style: `left:${(x + 1) * 50}%;top:${(y + 1) * 50}%` })), hs.length && i.t !== 'fenster' && h('b', { class: 'turn', 'data-turn': '1' }, icon('undo'))));
    }

    /* ---------- Änderungen merken ---------- */
    const touch = () => { state.textContent = T`Speichert …`; clearTimeout(timer); timer = setTimeout(store, 900); };
    let last = saved;
    /** Nach jeder abgeschlossenen Änderung aufrufen */
    function commit(quiet) { const s = JSON.stringify(pages); if (s === last) return; past.push([last, cur]); if (past.length > 60) past.shift(); future.length = 0; last = s; if (!quiet) inspect(); buttons(); touch(); thumb(cur); }
    let lazy; const soon = () => { draw(); clearTimeout(lazy); lazy = setTimeout(() => commit(true), 350); };
    function step(from, to) { clearTimeout(lazy); commit(true); const x = from.pop(); if (!x) return; to.push([last, cur]); last = x[0]; pages = JSON.parse(last); cur = Math.min(x[1], pages.length - 1); if (!item()) sel = null; mode = null; buttons(); touch(); tabs(); show(); inspect(); }
    const buttons = () => { undoB.disabled = !past.length; redoB.disabled = !future.length; };
    function store() { clearTimeout(timer); saving = saving.then(async () => { const s = JSON.stringify(pages); if (s === saved) { state.textContent = T`Gespeichert`; return true; } try { await o.save(pages); saved = s; state.textContent = T`Gespeichert`; return true; } catch (e) { state.textContent = T`Nicht gespeichert`; toast(e.message, true); return false; } }); return saving; }

    /* ---------- Zeigen, Ziehen, Drehen ---------- */
    const at = (e) => { const b = paper.getBoundingClientRect(); return [(e.clientX - b.left) / scale, (e.clientY - b.top) / scale]; }, fingers = new Map(); let drag = null;
    const pick = (id, m = null) => { clearTimeout(lazy); commit(true); sel = id; mode = m; draw(); inspect(); };
    function snap(i, x, y) {
      lines = []; if (i.r % 90) return [x, y]; const near = 7 / scale, D = doc(), xs = [[0, 0], [500, 0], [1000, 0], [50, 0], [950, 0]], ys = [[0], [D.h / 2], [D.h], [50], [D.h - 50]];
      for (const j of D.items) if (j !== i && !(j.r || 0)) { xs.push([j.x], [j.x + j.w / 2], [j.x + j.w]); ys.push([j.y], [j.y + j.h / 2], [j.y + j.h]); }
      const best = (v, len, l) => { let b = null; for (const [t] of l) for (const off of [0, len / 2, len]) { const d = t - v - off; if (Math.abs(d) < near && (!b || Math.abs(d) < Math.abs(b[0]))) b = [d, t]; } return b; }, a = best(x, i.w, xs), b = best(y, i.h, ys);
      if (a) { x += a[0]; lines.push(['x', a[1]]); } if (b) { y += b[0]; lines.push(['y', b[1]]); } return [x, y];
    }
    const shiftPhoto = (i, p0, dx, dy) => { const [a, b] = rot(dx, dy, -rad(i.r || 0)), k = 1.4 / (p0.z || 1); i.p.x = Math.min(1, Math.max(0, p0.x - a / i.w * k)); i.p.y = Math.min(1, Math.max(0, p0.y - b / i.h * k)); };
    stage.addEventListener('pointerdown', (e) => {
      if (e.button) return; const [x, y] = at(e); fingers.set(e.pointerId, [x, y]); try { stage.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
      const i = item(), g = e.target.closest?.('.wsel b');
      if (fingers.size === 2 && i && !i.lock) { const [a, b] = [...fingers.values()]; drag = { kind: 'zwei', i0: clone(i), a, b }; return; }
      if (i && !i.lock && g) { drag = g.dataset.turn ? { kind: 'dreh', i0: clone(i) } : { kind: 'zug', i0: clone(i), sx: Number(g.dataset.x), sy: Number(g.dataset.y), x, y }; return; }
      const hits = doc().items.filter((j) => inside(j, x, y, 6)).reverse();
      if (i && inside(i, x, y, 8)) { drag = { kind: mode === 'schnitt' ? 'schnitt' : 'los', i0: clone(i), x, y, next: hits[(hits.indexOf(i) + 1) % Math.max(1, hits.length)] }; return; }
      const top = hits.find((j) => !j.lock) || hits[0]; pick(top?.id || null); drag = top && { kind: 'los', i0: clone(top), x, y, neu: true };
    });
    stage.addEventListener('pointermove', (e) => {
      if (!fingers.has(e.pointerId)) return; const [x, y] = at(e); fingers.set(e.pointerId, [x, y]); const i = item(); if (!drag || !i) return; const s = drag.i0;
      if (i.lock) return;
      if (drag.kind === 'los' || drag.kind === 'schnitt') { if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) * scale < 5) return; drag.moved = true; if (drag.kind === 'schnitt') { shiftPhoto(i, s.p, x - drag.x, y - drag.y); draw(); return; } const [a, b] = snap(i, s.x + x - drag.x, s.y + y - drag.y); i.x = R(a); i.y = R(b); }
      if (drag.kind === 'dreh') { let a = Math.atan2(y - s.y - s.h / 2, x - s.x - s.w / 2) * 180 / Math.PI - 90; a = ((a % 360) + 540) % 360 - 180; const n = Math.round(a / 45) * 45; i.r = Math.abs(a - n) < 4 ? n : Math.round(a); if (i.r === -180) i.r = 180; }
      if (drag.kind === 'zug') {
        const a = rad(s.r || 0), [dx, dy] = rot(x - drag.x, y - drag.y, -a), { sx, sy } = drag; let w = Math.max(16, s.w + sx * dx), hh = Math.max(10, s.h + sy * dy); const corner = sx && sy, fix = corner && (s.t !== 'form' || s.k !== 'eck' || e.shiftKey) && s.t !== 'fenster';
        if (fix || ['qr', 'motiv'].includes(s.t)) { const f = Math.max(0.04, ((w / s.w) + (hh / s.h)) / 2); w = s.w * f; hh = s.h * f; if (s.t === 'text') { i.z = R(Math.max(8, s.z * f)); if (s.pad) i.pad = R(s.pad * f); if (s.rad) i.rad = R(s.rad * f); } if (s.bw) i.bw = R(s.bw * f); }
        const [mx, my] = rot(sx * (w - s.w) / 2, sy * (hh - s.h) / 2, a); i.w = R(w); i.h = R(hh); i.x = R(s.x + s.w / 2 + mx - w / 2); i.y = R(s.y + s.h / 2 + my - hh / 2);
      }
      if (drag.kind === 'zwei' && fingers.size > 1) {
        const [a, b] = [...fingers.values()], d0 = Math.hypot(drag.a[0] - drag.b[0], drag.a[1] - drag.b[1]) || 1, f = Math.min(8, Math.max(0.15, Math.hypot(a[0] - b[0], a[1] - b[1]) / d0)), t = (Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(drag.b[1] - drag.a[1], drag.b[0] - drag.a[0])) * 180 / Math.PI;
        if (mode === 'schnitt') { i.p.z = Math.min(4, Math.max(1, R((s.p.z || 1) * f * 10) / 10)); draw(); return; }
        const cx = s.x + s.w / 2 + (a[0] + b[0] - drag.a[0] - drag.b[0]) / 2, cy = s.y + s.h / 2 + (a[1] + b[1] - drag.a[1] - drag.b[1]) / 2; i.w = R(s.w * f); i.h = R(s.h * f); if (s.z) i.z = R(s.z * f); i.x = R(cx - i.w / 2); i.y = R(cy - i.h / 2);
        if (i.t !== 'fenster') { const r = ((s.r || 0) + t + 540) % 360 - 180, n = Math.round(r / 45) * 45; i.r = Math.abs(r - n) < 5 ? n : Math.round(r); }
      }
      draw();
    });
    const lift = (e) => {
      if (!fingers.delete(e.pointerId)) return; const d = drag; if (fingers.size) { drag = null; commit(); return; } drag = null; lines = [];
      if (d?.kind === 'los' && !d.moved && !d.neu && e.type === 'pointerup') { if (d.next && d.next.id !== sel && !d.next.lock) pick(d.next.id); else if (Date.now() - (lift.t || 0) < 400) deeper(); lift.t = Date.now(); }
      draw(); commit();
    };
    stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift); stage.addEventListener('dblclick', () => deeper());
    /** Doppeltippen: Text bearbeiten, Foto-Ausschnitt schieben */
    const deeper = () => { const i = item(); if (!i) return; if (i.t === 'text') panel.querySelector('textarea')?.focus(); if (i.t === 'foto') { if (i.p) pick(i.id, 'schnitt'); else choose(i); } };
    stage.addEventListener('wheel', (e) => { const i = item(); if (mode !== 'schnitt' || !i?.p) return; e.preventDefault(); i.p.z = Math.min(4, Math.max(1, (i.p.z || 1) * (e.deltaY < 0 ? 1.06 : 0.94))); soon(); }, { passive: false });

    /* ---------- Aktionen ---------- */
    const add = (t, x = {}) => { const n = doc().items.length; if (n >= 80) return toast(T`Mehr als 80 Elemente passen nicht auf eine Seite.`, true); const i = fresh(t, doc(), x); while (doc().items.some((j) => Math.abs(j.x - i.x) < 4 && Math.abs(j.y - i.y) < 4)) { i.x += 24; i.y += 24; } doc().items.push(i); sel = i.id; mode = null; prepare(doc(), o.env).then(draw); commit(); draw(); return i; };
    const choose = (i) => o.photo((ref) => { const p = { ref, x: 0.5, y: 0.5, z: 1 }; if (i) i.p = p; else add('foto', { p }); prepare(doc(), o.env).then(draw); commit(); });
    const remove = () => { doc().items = doc().items.filter((j) => j.id !== sel); sel = null; mode = null; commit(); draw(); };
    const twin = () => { const c = { ...clone(item()), id: uid() }; c.x += 26; c.y += 26; doc().items.push(c); sel = c.id; commit(); draw(); };
    const layer = (d) => { const l = doc().items, a = l.indexOf(item()), b = d === 'vorn' ? l.length - 1 : d === 'hinten' ? 0 : Math.min(l.length - 1, Math.max(0, a + d)); l.splice(b, 0, l.splice(a, 1)[0]); commit(); draw(); };
    const align = (k) => { const i = item(), a = Math.abs(rad(i.r || 0)), bw = Math.abs(i.w * Math.cos(a)) + Math.abs(i.h * Math.sin(a)), bh = Math.abs(i.h * Math.cos(a)) + Math.abs(i.w * Math.sin(a)), H = doc().h, m = 50; const cx = { l: m + bw / 2, c: 500, r: 1000 - m - bw / 2 }[k], cy = { t: m + bh / 2, m: H / 2, b: H - m - bh / 2 }[k]; if (cx) i.x = R(cx - i.w / 2); if (cy) i.y = R(cy - i.h / 2); commit(); draw(); };

    /* ---------- Bausteine der Einstellungen ---------- */
    const set = (t, k, v) => { t[k] = v; soon(); }, group = (n, ...x) => h('section', {}, n && h('h3', {}, n), x);
    const slide = (label, t, k, min, max, st, def = 0) => h('label', { class: 'f small' }, label, h('input', { type: 'range', min, max, step: st, value: t[k] ?? def, oninput: (e) => set(t, k, Number(e.target.value)) }));
    const flip = (label, t, k, on = true, off = false) => h('label', { class: 'switch small' }, h('span', {}, label), h('input', { type: 'checkbox', checked: Boolean(t[k]) === Boolean(on) && Boolean(t[k]), onchange: (e) => { set(t, k, e.target.checked ? on : off); } }));
    const seg = (label, t, k, l) => { const b = h('div', { class: 'seg', role: 'group', 'aria-label': label }); const p = () => fill(b, l.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String((t[k] ?? l[0][0]) === v), onclick: () => { set(t, k, v); p(); } }, n))); p(); return b; };
    const drop = (label, t, k, l) => h('label', { class: 'f small' }, label, h('select', { onchange: (e) => { set(t, k, e.target.value); prepare(doc(), o.env).then(draw); } }, l.map(([v, n]) => h('option', { value: v, selected: String(t[k] ?? '') === v }, n))));
    function color(label, t, k, none) {
      const box = h('div', { class: 'wcolors', role: 'group', 'aria-label': label }); const p = () => { const v = t[k] || ''; fill(box, none !== undefined && h('button', { type: 'button', class: 'none', title: none, 'aria-label': none, 'aria-pressed': String(!v), onclick: () => { set(t, k, ''); p(); } }), h('button', { type: 'button', style: `background:${o.env.color}`, class: 'main', title: T`Farbe der Feier`, 'aria-label': T`Farbe der Feier`, 'aria-pressed': String(v === '@'), onclick: () => { set(t, k, '@'); p(); } }), COLORS.map((c) => h('button', { type: 'button', style: `background:${c}`, 'aria-label': c, 'aria-pressed': String(v === c), onclick: () => { set(t, k, c); p(); } })), h('label', { class: 'own', title: T`Eigene Farbe` }, icon('plus'), h('input', { type: 'color', 'aria-label': T`Eigene Farbe`, value: /^#/.test(v) ? v.slice(0, 7) : '#888888', oninput: (e) => set(t, k, e.target.value), onchange: p }))); }; p();
      return h('div', { class: 'f small' }, h('span', {}, label), box);
    }
    const shapeRow = (t, k, l) => { const b = h('div', { class: 'wshapes', role: 'group', 'aria-label': T`Form` }); const p = () => fill(b, l.map((s) => { const c = h('canvas', { width: 64, height: 64 }), x = c.getContext('2d'); x.translate(10, s === 'band' ? 22 : s === 'linie' ? 30 : 10); outline(x, s, 44, s === 'band' ? 20 : s === 'linie' ? 5 : 44); x.fillStyle = '#7b8094'; x.fill(); return h('button', { type: 'button', title: SHAPES[s], 'aria-label': SHAPES[s], 'aria-pressed': String(t[k] === s), onclick: () => { set(t, k, s); p(); inspectSoon(); } }, c); })); p(); return b; };
    let is; const inspectSoon = () => { clearTimeout(is); is = setTimeout(() => { commit(true); inspect(); }, 0); };

    /* ---------- Einstellungen je Element ---------- */
    const kinds = {
      text(i) {
        const area = h('textarea', { rows: 2, maxlength: 600, 'aria-label': T`Text`, oninput: () => { if (i.b) { delete i.b; note.remove(); } set(i, 's', area.value); } }, ''); area.value = env().text(i);
        const note = h('p', { class: 'small soft' }, T`Folgt den Angaben der Veranstaltung. Tippst du etwas ein, gilt dein Text.`);
        return [group('', area, i.b && note), group(T`Schrift`, h('div', { class: 'wfonts', role: 'group', 'aria-label': T`Schrift` }, Object.entries(FACES).map(([k, [n, css, [a, b]]]) => h('button', { type: 'button', style: `font-family:${css}`, 'aria-pressed': String(i.f === k), onclick: () => { i.f = k; i.wt = Math.min(b, Math.max(a, i.wt)); if (k !== 'anybody') i.st = ''; prepare(doc(), o.env).then(draw); commit(); } }, n))),
          slide(T`Größe`, i, 'z', 12, 260, 1), FACES[i.f][2][0] !== FACES[i.f][2][1] && slide(T`Strichstärke`, i, 'wt', FACES[i.f][2][0], FACES[i.f][2][1], 100), i.f === 'anybody' && seg(T`Breite`, i, 'st', [['', T`Normal`], ['expanded', T`Breit`], ['extra-expanded', T`Sehr breit`]])),
        group(T`Farbe`, color(T`Schrift`, i, 'c'), color(T`Fläche dahinter`, i, 'bg', T`Keine`), i.bg && [slide(T`Ecken`, i, 'rad', 0, 100, 1), slide(T`Innenabstand`, i, 'pad', 0, 80, 1)]),
        group(T`Anordnung`, seg(T`Ausrichtung`, i, 'al', [['links', T`Links`], ['mitte', T`Mitte`], ['rechts', T`Rechts`]]), seg(T`Im Kasten`, i, 'va', [['oben', T`Oben`], ['mitte', T`Mitte`], ['unten', T`Unten`]]), slide(T`Zeilenabstand`, i, 'lh', 0.85, 2, 0.05), flip(T`Schatten`, i, 'sh'))];
      },
      foto(i) {
        if (mode === 'schnitt') return [group(T`Ausschnitt`, h('p', { class: 'small soft' }, T`Zieh das Bild im Rahmen zurecht. Zoomen geht mit zwei Fingern, dem Mausrad oder hier:`), slide(T`Zoom`, i.p, 'z', 1, 4, 0.05, 1), slide(T`Links und rechts`, i.p, 'x', 0, 1, 0.01, 0.5), slide(T`Hoch und runter`, i.p, 'y', 0, 1, 0.01, 0.5), btn(T`Fertig`, () => pick(i.id), { cls: 'main' }))];
        return [group('', h('div', { class: 'row' }, btn(i.p ? T`Foto tauschen` : T`Foto wählen`, () => choose(i), { ic: 'images', cls: i.p ? 'small' : 'main' }), i.p && btn(T`Ausschnitt`, () => pick(i.id, 'schnitt'), { cls: 'small', ic: 'crop' }))),
          group(T`Form`, shapeRow(i, 'k', ['eck', 'rund', 'kreis', 'bogen', 'herz', 'stern', 'blume', 'sechseck']), i.k === 'rund' && slide(T`Ecken`, i, 'rad', 4, 200, 1)),
          group(T`Rand`, slide(T`Breite`, i, 'bw', 0, 40, 1), i.bw > 0 && [color(T`Farbe`, i, 'bc'), i.k === 'eck' && flip(T`Wie ein Sofortbild, unten breiter`, i, 'pola')], flip(T`Schatten`, i, 'sh')),
          group(T`Wirkung`, drop(T`Filter`, i, 'tone', [['', T`Original`], ['sw', T`Schwarz-Weiß`], ['sepia', T`Sepia`], ['warm', T`Warm`], ['blass', T`Blass`]]), slide(T`Unten abdunkeln, damit Text lesbar bleibt`, i, 'dim', 0, 1, 0.05))];
      },
      form: (i) => (i.k === 'linie' ? [group(T`Linie`, color(T`Farbe`, i, 'c'), slide(T`Stärke`, i, 'sw', 1, 40, 1), flip(T`Gestrichelt`, i, 'dash'))] : [group(T`Form`, shapeRow(i, 'k', Object.keys(SHAPES).filter((k) => k !== 'linie')), i.k === 'rund' && slide(T`Ecken`, i, 'rad', 4, 300, 1)), group(T`Farbe`, color(T`Füllung`, i, 'c', T`Keine`), color(T`Rand`, i, 'sc'), slide(T`Randstärke`, i, 'sw', 0, 30, 1), flip(T`Schatten`, i, 'sh'))]),
      motiv: (i) => [group(T`Motiv`, btn(T`Anderes Motiv`, () => motifs((k) => { i.k = k; prepare(doc(), o.env).then(draw); commit(); }), { ic: 'images', cls: 'small' }), flip(T`Schatten`, i, 'sh'))],
      qr: (i) => [group(T`QR-Code`, o.wifi && seg(T`Ziel`, i, 'k', [['feier', T`Zur Feier`], ['wlan', T`Ins WLAN`]]), i.k === 'wlan' && !o.env.wifiQr && h('p', { class: 'small bad' }, T`Trage zuerst Name und Passwort des WLANs ein, unter „Drucken“ bei einem beidseitigen Format.`), color(T`Fläche dahinter`, i, 'bg', T`Keine`), h('p', { class: `small ${i.w * o.mm / 1000 < 18 ? 'bad' : 'soft'}` }, i.w * o.mm / 1000 < 18 ? T`Der Code ist sehr klein. Unter 2 cm Kantenlänge scannen ihn viele Handys schlecht.` : T`Lass rundherum etwas Platz und probiere den Code vor dem Drucken mit dem Handy aus.`))],
      fenster: (i) => [group(T`Kamerabild`, h('p', { class: 'small soft' }, T`Hier erscheint das Foto der Gäste. Elemente darüber liegen vor dem Bild.`), shapeRow(i, 'k', ['eck', 'rund', 'kreis', 'bogen', 'herz', 'stern', 'blume', 'sechseck']), i.k === 'rund' && slide(T`Ecken`, i, 'rad', 4, 300, 1))],
    };
    const NAME = { text: T`Text`, foto: T`Foto`, form: T`Form`, motiv: T`Motiv`, qr: T`QR-Code`, fenster: T`Kamerabild` }, IC = { text: 'text', foto: 'images', form: 'shapes', motiv: 'gift', qr: 'qr', fenster: 'camera' };
    function common(i) {
      return [group(T`Lage`, h('div', { class: 'wicons' }, [['l', 'al', T`An den linken Rand`], ['c', 'ac', T`Waagerecht mittig`], ['r', 'ar', T`An den rechten Rand`], ['t', 'at', T`An den oberen Rand`], ['m', 'am', T`Senkrecht mittig`], ['b', 'ab', T`An den unteren Rand`]].map(([k, ic, n]) => iconBtn(ic, n, () => align(k))), iconBtn('up', T`Eine Ebene nach vorn`, () => layer(1)), iconBtn('down', T`Eine Ebene nach hinten`, () => layer(-1))),
        i.t !== 'fenster' && [slide(T`Drehung`, i, 'r', -180, 180, 1), slide(T`Deckkraft`, i, 'o', 0.1, 1, 0.05, 1)])];
    }
    const listOf = () => h('div', { class: 'wlayers' }, [...doc().items].reverse().map((i) => h('div', { class: 'row', style: 'flex-wrap:nowrap;gap:4px' }, h('button', { type: 'button', class: 'grow', 'aria-pressed': String(i.id === sel), onclick: () => pick(i.id) }, icon(IC[i.t]), h('span', {}, i.t === 'text' ? env().text(i) || NAME.text : i.t === 'motiv' ? OCCASIONS[i.k]?.name || NAME.motiv : i.t === 'form' ? SHAPES[i.k] : NAME[i.t])), iconBtn(i.lock ? 'lock' : 'unlock', i.lock ? T`Entsperren` : T`Sperren`, () => { i.lock = !i.lock; commit(); draw(); }))));
    function page() {
      const b = doc().bg, starts = o.starts?.(pages[cur]) || [];
      return [group(T`Hintergrund`, color(T`Farbe`, b, 'c'), color(T`Verlauf zu`, b, 'c2', T`Kein Verlauf`), slide(T`Richtung des Verlaufs`, b, 'a', 0, 360, 5, 180), drop(T`Muster`, b, 'm', Object.entries(PATTERNS)), b.m && [color(T`Farbe des Musters`, b, 'mc'), slide(T`Größe`, b, 'ms', 0.4, 3, 0.1, 1), slide(T`Deckkraft`, b, 'mo', 0.05, 1, 0.05, 0.25)],
        h('div', { class: 'row' }, btn(b.p ? T`Foto tauschen` : T`Foto als Hintergrund`, () => o.photo((ref) => { b.p = { ref, x: 0.5, y: 0.5, z: 1 }; prepare(doc(), o.env).then(draw); commit(); }), { ic: 'images', cls: 'small' }), b.p && btn(T`Foto entfernen`, () => { delete b.p; commit(); draw(); }, { cls: 'small' })), b.p && [slide(T`Abdunkeln`, b, 'dim', 0, 0.9, 0.05), slide(T`Zoom`, b.p, 'z', 1, 4, 0.05, 1), slide(T`Links und rechts`, b.p, 'x', 0, 1, 0.01), slide(T`Hoch und runter`, b.p, 'y', 0, 1, 0.01)],
        b.deko && btn(T`Schmuck der Vorlage entfernen`, () => { delete b.deko; commit(); draw(); }, { cls: 'small' })),
      group(T`Elemente`, doc().items.length ? listOf() : h('p', { class: 'small soft' }, T`Noch leer. Füge Text, Fotos oder Formen hinzu.`)),
      starts.length > 0 && group(o.book ? T`Seite neu aufteilen` : T`Von vorn anfangen`, h('p', { class: 'small soft' }, T`Ersetzt den Inhalt dieser Seite. Mit „Rückgängig“ kommt er wieder.`), h('div', { class: 'wstarts' }, starts.map((s) => { const c = h('canvas', {}); const make = () => clone(typeof s.doc === 'function' ? s.doc() : s.doc); const D = make(); prepare(D, o.env).then(() => drawDoc(c, D, env(), { px: 150, edit: true })); return h('button', { type: 'button', onclick: () => { const d = make(); for (const i of d.items) i.id ||= uid(); pages[cur].doc = d; sel = null; show(); commit(); } }, c, h('span', {}, s.name)); })))];
    }
    function inspect() {
      const i = item(), y = panel.scrollTop, was = panel.dataset.for; panel.dataset.for = `${sel || cur}${mode || ''}`; dlg.classList.toggle('has', Boolean(i)); if (i) dlg.classList.remove('seite');
      if (!i) fill(panel, page());
      else fill(panel, h('div', { class: 'whead' }, h('h2', { class: 'grow' }, i.t === 'form' ? SHAPES[i.k] : NAME[i.t]), i.t !== 'fenster' && iconBtn('copy', T`Verdoppeln`, twin), iconBtn(i.lock ? 'lock' : 'unlock', i.lock ? T`Entsperren` : T`Sperren`, () => { i.lock = !i.lock; commit(); draw(); }), i.t !== 'fenster' && iconBtn('trash', T`Löschen`, remove), iconBtn('close', T`Auswahl aufheben`, () => pick(null))), i.lock ? h('p', { class: 'small soft' }, T`Dieses Element ist gesperrt und lässt sich nicht verschieben.`) : [kinds[i.t](i), mode !== 'schnitt' && common(i)]);
      panel.scrollTop = was === panel.dataset.for ? y : 0;
    }

    /* ---------- Werkzeuge ---------- */
    const motifs = (use) => { const d = sheet(T`Motiv wählen`, findOccasions('', o.trip).map(([n, keys]) => [h('h3', {}, n), h('div', { class: 'wmotifs' }, keys.map((k) => h('button', { type: 'button', onclick: () => { d.close(); use(k); } }, h('img', { src: `/motiv/${k}.svg`, alt: '', loading: 'lazy' }), h('span', {}, OCCASIONS[k].name))))])); };
    const texts = () => { const d = sheet(T`Text einfügen`, h('div', { class: 'stack' }, btn(T`Eigener Text`, () => { d.close(); add('text', { s: T`Dein Text` }); setTimeout(() => { const a = panel.querySelector('textarea'); a?.focus(); a?.select(); }, 60); }, { cls: 'main wide', ic: 'text' }), btn(T`Große Überschrift`, () => { d.close(); add('text', { s: T`Überschrift`, wt: 800, st: 'extra-expanded', z: 100, h: 160, w: 860, x: 70 }); }, { cls: 'wide' }), o.binds?.length > 0 && [h('h3', {}, T`Aus der Veranstaltung`), h('p', { class: 'small soft' }, T`Diese Texte ändern sich mit, wenn du die Veranstaltung änderst.`), o.binds.map(([k, n]) => btn(n, () => { d.close(); add('text', { b: k, ...(k === 'text' || k === 'hint' ? { f: 'normal', wt: 500, z: 36, h: 160 } : {}) }); }, { cls: 'wide' }))])); };
    const shapes = () => { const d = sheet(T`Form einfügen`, h('div', { class: 'wshapes big' }, Object.keys(SHAPES).map((s) => { const c = h('canvas', { width: 96, height: 96 }), x = c.getContext('2d'); x.translate(14, s === 'band' ? 34 : s === 'linie' ? 45 : 14); outline(x, s, 68, s === 'band' ? 28 : s === 'linie' ? 6 : 68); x.fillStyle = o.env.color; x.fill(); return h('button', { type: 'button', onclick: () => { d.close(); add('form', { k: s }); } }, c, h('span', {}, SHAPES[s])); }))); };
    const tool = (ic, n, f) => h('button', { type: 'button', onclick: f }, icon(ic), h('span', {}, n));
    const tools = h('nav', { class: 'wtools', 'aria-label': T`Einfügen` }, tool('text', T`Text`, texts), tool('images', T`Foto`, () => choose()), tool('shapes', T`Form`, shapes), tool('gift', T`Motiv`, () => motifs((k) => add('motiv', { k }))), !o.windows && tool('qr', 'QR', () => add('qr')), tool('layers', T`Seite`, () => { const was = !sel && dlg.classList.contains('seite'); pick(null); dlg.classList.toggle('seite', !was); }));

    /* ---------- Seiten ---------- */
    const seen = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { seen.unobserve(x.target); x.target.draw?.(); } }, { rootMargin: '200px' });
    let thumbs = []; const thumb = (n) => { clearTimeout(thumb.t); thumb.t = setTimeout(() => thumbs[n]?.draw?.(), 400); };
    const go = (n) => { clearTimeout(lazy); commit(true); cur = n; sel = null; mode = null; tabs(true); show(); inspect(); };
    function tabs(keep) {
      if (pages.length < 2 && !o.book) { strip.hidden = true; return; } strip.setAttribute('class', `wstrip ${o.book ? 'book' : ''}`);
      if (keep && thumbs.length === pages.length) { thumbs.forEach((c, n) => c.parentNode.setAttribute('aria-selected', String(n === cur))); } else {
        thumbs = pages.map((p, n) => { const c = h('canvas', { style: `aspect-ratio:1000/${p.doc.h}` }); c.draw = () => prepare(p.doc, o.env).then(() => drawDoc(c, pages[n]?.doc || p.doc, { ...o.env, page: n, text: (i) => o.env.text(i, n) }, { px: 180, edit: true })); return c; });
        fill(strip, thumbs.map((c, n) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(n === cur), onclick: () => go(n) }, c, h('span', {}, o.pageName ? o.pageName(n, pages.length) : pages[n].name))), o.book && h('div', { class: 'wpageops' }, iconBtn('plus', T`Seite einfügen`, () => { pages.splice(cur + 1, 0, { key: uid(), doc: { h: doc().h, bg: { c: '#ffffff' }, items: [] } }); go2(cur + 1); }), iconBtn('copy', T`Seite verdoppeln`, () => { pages.splice(cur + 1, 0, { key: uid(), doc: clone(doc()) }); go2(cur + 1); }), iconBtn('back', T`Seite nach vorn`, () => move(-1)), iconBtn('next', T`Seite nach hinten`, () => move(1)), iconBtn('trash', T`Seite löschen`, () => { if (pages.length < 3) return toast(T`Titel und Rückseite bleiben.`, true); pages.splice(cur, 1); go2(Math.min(cur, pages.length - 1)); })));
        for (const c of thumbs) seen.observe(c);
      }
      strip.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    const go2 = (n) => { cur = n; sel = null; mode = null; commit(true); tabs(); show(); inspect(); }, move = (d) => { const b = cur + d; if (b < 0 || b >= pages.length) return; pages.splice(b, 0, pages.splice(cur, 1)[0]); go2(b); };

    /* ---------- Tastatur und Fenster ---------- */
    const finish = attempt(async () => { clearTimeout(lazy); commit(true); if (await store() === false) return; alive = false; dlg.close(); });
    const dlg = h('dialog', { class: 'werk', 'aria-label': o.title }, h('header', {}, btn(T`Fertig`, finish, { cls: 'main small' }), h('div', { class: 'grow' }, h('b', {}, o.title), state), undoB, redoB), h('div', { class: 'wmain' }, tools, h('div', { class: 'wmid' }, stage, strip), panel));
    dlg.addEventListener('keydown', (e) => {
      const typing = /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox', mod = e.ctrlKey || e.metaKey, i = item(), k = e.key.toLowerCase();
      if (mod && !typing && k === 'z') { e.preventDefault(); if (e.shiftKey) step(future, past); else step(past, future); return; } if (mod && !typing && k === 'y') { e.preventDefault(); step(future, past); return; }
      if (e.key === 'Escape') { e.preventDefault(); if (typing) e.target.blur(); else if (mode) pick(sel); else if (sel) pick(null); return; }
      if (typing || !i || i.lock || e.target.type === 'range') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && i.t !== 'fenster') { e.preventDefault(); remove(); } if (mod && k === 'd' && i.t !== 'fenster') { e.preventDefault(); twin(); }
      const m = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (m) { e.preventDefault(); const n = e.shiftKey ? 25 : 4; i.x += m[0] * n; i.y += m[1] * n; soon(); }
    });
    dlg.addEventListener('cancel', (e) => e.preventDefault());
    const ro = new ResizeObserver(() => { size(); draw(); });
    dlg.addEventListener('close', () => { alive = false; ro.disconnect(); seen.disconnect(); clearTimeout(timer); dlg.remove(); document.documentElement.classList.remove('nowerk'); done(pages); });
    document.body.append(dlg); document.documentElement.classList.add('nowerk'); dlg.showModal(); ro.observe(stage); buttons(); state.textContent = T`Gespeichert`; tabs(); inspect(); show(); stage.focus({ preventScroll: true });
  });
}

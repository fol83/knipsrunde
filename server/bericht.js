// Bericht einer Veranstaltung: Zahlen, Verlauf, gemeinsame Momente und Auszeichnungen, dazu Tabellen für Excel.
// Einzelne Personen kommen nur mit dem vor, was alle Gäste ohnehin sehen: Bilder, Herzen darauf und gelöste Aufgaben.
// Wer wem ein Herz gegeben oder wer nichts geknipst hat, steht nicht darin.
import { all, get } from './db.js';
import { originalOf } from './archive.js';
import { dayOf } from './reise.js';
import path from 'node:path';

const MIN = 60e3, HOUR = 60 * MIN, AROUND = 12 * HOUR, NEAR = 2 * MIN;
const open = (m) => m.status === 'ready' && m.approved && !m.hidden && !m.adult;
const LIST = 'SELECT m.id, m.guest_id g, m.challenge_id ch, m.type, m.size, m.dur, m.caption, m.status, m.approved, m.hidden, m.adult, m.flag, m.grp, m.taken, m.created, m.day, m.town, m.cc, m.fav, m.file, m.event_id, g.name, (SELECT COUNT(*) FROM hearts h WHERE h.media_id = m.id) hearts FROM media m JOIN guests g ON g.id = m.guest_id WHERE m.event_id = ? ORDER BY m.taken, m.id';
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0);

/** Bilder je Zeitabschnitt. Der Abschnitt ist so lang, dass es höchstens 48 Balken werden, ab zwei Tagen zählt der Kalendertag. */
export function curve(list, ev) {
  if (!list.length) return null;
  const at = (m) => m.taken, first = Math.min(ev.starts, at(list[0])), last = Math.max(Math.min(ev.ends, Date.now()), at(list.at(-1))), step = ev.trip ? 0 : [5, 10, 15, 30, 60].find((s) => (last - first) / (s * MIN) <= 48) || 0, by = new Map();
  if (!step) {
    for (let t = Date.parse(`${dayOf(first)}T12:00:00Z`), n = 0; t <= Date.parse(`${dayOf(last)}T12:00:00Z`) && n < 400; t += 24 * HOUR, n++) by.set(new Date(t).toISOString().slice(0, 10), 0);
    for (const m of list) { const d = (ev.trip && m.day) || dayOf(at(m)); if (by.has(d)) by.set(d, by.get(d) + 1); }
  } else {
    const s = step * MIN, slot = (t) => Math.floor(t / s) * s;
    for (let t = slot(first); t <= last; t += s) by.set(t, 0);
    for (const m of list) by.set(slot(at(m)), (by.get(slot(at(m))) || 0) + 1);
  }
  const bars = [...by].map(([t, n]) => ({ t, n })), peak = bars.reduce((a, b) => (b.n > a.n ? b : a));
  return { step, bars, peak };
}

/** Derselbe Moment aus mehreren Blickwinkeln: mindestens drei Leute knipsen innerhalb von zwei Minuten. Die mit den meisten Blickwinkeln zuerst. */
export function moments(list, most = 4) {
  const found = [], n = new Map(); let a = 0;
  for (let b = 0; b < list.length; b++) {
    n.set(list[b].g, (n.get(list[b].g) || 0) + 1);
    while (list[b].taken - list[a].taken > NEAR) { const g = list[a++].g, k = n.get(g) - 1; if (k) n.set(g, k); else n.delete(g); }
    if (n.size >= 3) found.push({ a, b, people: n.size });
  }
  found.sort((x, y) => y.people - x.people || (x.b - x.a) - (y.b - y.a) || x.a - y.a);
  const out = [];
  for (const f of found) {
    // Zwischen zwei gezeigten Momenten liegen mindestens zehn Minuten, sonst wären es immer dieselben
    if (out.length >= most) break; if (out.some((o) => list[f.a].taken < o.to + 10 * MIN && list[f.b].taken > o.from - 10 * MIN)) continue;
    const best = new Map(); for (const m of list.slice(f.a, f.b + 1)) { const old = best.get(m.g); if (!old || m.hearts > old.hearts) best.set(m.g, m); }
    out.push({ from: list[f.a].taken, to: list[f.b].taken, people: f.people, pics: [...best.values()].sort((x, y) => y.hearts - x.hearts || x.taken - y.taken).slice(0, 6).map(pic) });
  }
  return out.sort((x, y) => x.from - y.from);
}
const pic = (m) => ({ id: m.id, name: m.name, type: m.type, hearts: m.hearts, at: m.taken });

/** Auszeichnungen zum Vorlesen. Jede gibt es nur, wenn sie eindeutig ist. */
function awards(list, tasks, party, last) {
  const out = [], who = new Map(); for (const m of list) { const x = who.get(m.g) || { name: m.name, n: 0, hearts: 0, videos: 0, late: 0, tasks: new Set() }; who.set(m.g, x); x.n++; x.hearts += m.hearts; x.videos += m.type === 'video' ? 1 : 0; x.late += party && m.taken >= last - HOUR && m.taken <= last ? 1 : 0; if (m.ch) x.tasks.add(m.ch); }
  const best = (k, f, min) => { const l = [...who.values()].map((x) => ({ name: x.name, n: f(x) })).filter((x) => x.n >= min).sort((a, b) => b.n - a.n); if (l.length && l[0].n > (l[1]?.n || 0)) out.push({ k, ...l[0] }); };
  best('bilder', (x) => x.n, 3); best('herzen', (x) => x.hearts, 3); best('schnitt', (x) => (x.n >= 5 ? Math.round(x.hearts / x.n * 10) / 10 : 0), 1); best('filme', (x) => x.videos, 2);
  if (tasks.length > 1) best('aufgaben', (x) => x.tasks.size, 2);
  if (party && list.length > 9) { out.push({ k: 'erstes', name: list[0].name, at: list[0].taken }); best('eule', (x) => x.late, 3); }
  return out;
}

const brief = (ev, boxId) => {
  const r = get("SELECT COUNT(*) media, COUNT(DISTINCT CASE WHEN guest_id != ?2 THEN guest_id END) active, COALESCE(SUM((SELECT COUNT(*) FROM hearts WHERE media_id = m.id)), 0) hearts FROM media m WHERE event_id = ?1 AND status = 'ready' AND approved = 1 AND hidden = 0 AND adult = 0", ev.id, boxId);
  return { id: ev.id, name: ev.name, starts: ev.starts, guests: get('SELECT COUNT(*) n FROM guests WHERE event_id = ? AND id != ?', ev.id, boxId).n, ...r };
};

/** box: Gast-Nummer der Fotobox, ranking: Rangliste, usage: Übertragenes je Gast, near: frühere Veranstaltungen zum Vergleich */
export function report(ev, { box = 0, ranking = [], usage = [], near = [] }) {
  const every = all(LIST, ev.id), list = every.filter(open), party = list.filter((m) => m.taken >= ev.starts - AROUND && m.taken <= ev.ends + AROUND), own = list.filter((m) => m.g !== box), people = new Set(own.map((m) => m.g));
  const chs = all("SELECT * FROM challenges WHERE event_id = ? AND state != 'draft' ORDER BY sort, id", ev.id).filter((c) => !c.starts || c.starts <= Date.now()), groups = new Map(); for (const m of list) if (m.grp && m.grp !== '-') groups.set(m.grp, (groups.get(m.grp) || 0) + 1);
  const tasks = chs.map((c) => { const l = own.filter((m) => m.ch === c.id), f = l.reduce((a, m) => (!a || m.created < a.created ? m : a), null); return { id: c.id, title: c.title, points: c.points, media: l.length, guests: new Set(l.map((m) => m.g)).size, first: f && { name: f.name, at: f.created } }; });
  const c = curve(party, ev), ways = {}; for (const u of usage) if (u.way && u.id !== box) ways[u.way] = (ways[u.way] || 0) + 1;
  return {
    at: Date.now(), event: { id: ev.id, name: ev.name, place: ev.place, starts: ev.starts, ends: ev.ends, trip: Boolean(ev.trip), running: Date.now() >= ev.starts && Date.now() <= ev.ends },
    guests: ranking.length, active: people.size, media: list.length, photos: list.filter((m) => m.type === 'photo').length, videos: list.filter((m) => m.type === 'video').length, secs: Math.round(sum(list, (m) => (m.type === 'video' ? m.dur : 0))),
    hearts: sum(list, (m) => m.hearts), loved: list.filter((m) => m.hearts).length, captions: list.filter((m) => m.caption).length, bytes: sum(every, (m) => m.size), box: list.filter((m) => m.g === box).length, prints: get("SELECT COUNT(*) n FROM prints WHERE event_id = ? AND status = 'done'", ev.id)?.n || 0,
    span: party.length ? { first: party[0].taken, last: party.at(-1).taken } : null, outside: list.length - party.length, curve: c, moments: ev.trip ? [] : moments(party),
    top: [...list].filter((m) => m.hearts).sort((a, b) => b.hearts - a.hearts || a.taken - b.taken).slice(0, 6).map(pic), awards: awards(own, tasks, !ev.trip, Math.min(party.at(-1)?.taken || 0, ev.ends)), tasks,
    places: [...list.filter((m) => m.town).reduce((a, m) => { const k = `${m.town}|${m.cc}`, x = a.get(k) || { name: m.town, cc: m.cc, n: 0 }; x.n++; return a.set(k, x); }, new Map()).values()].sort((a, b) => b.n - a.n).slice(0, 10),
    care: { similar: sum([...groups.values()], (n) => n - 1), wait: every.filter((m) => m.status === 'ready' && !m.approved && !m.hidden).length, hidden: every.filter((m) => m.hidden).length, adult: every.filter((m) => m.adult && !m.hidden).length, failed: every.filter((m) => m.status === 'failed').length },
    traffic: { up: sum(usage, (u) => u.up), down: sum(usage, (u) => u.down), ways }, before: near.length ? [brief(ev, box), ...near.map((e) => brief(e, e.boxId))] : [],
  };
}

const clock = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeStyle: 'medium', timeZone: process.env.TZ || 'Europe/Berlin' });
/** Tabelle für Excel und Numbers. Namen und Texte kommen von Gästen: Was wie eine Formel beginnt, wird als Text gekennzeichnet. */
export function table(ev, part, ranking, t, lang) {
  const sep = lang === 'en' ? ',' : ';', cell = (v) => { let x = typeof v === 'number' ? String(v).replace('.', lang === 'en' ? '.' : ',') : String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(x)) x = `'${x}`; return /["\r\n;,]/.test(x) ? `"${x.replaceAll('"', '""')}"` : x; };
  const rows = [], list = all(LIST, ev.id).filter((m) => m.status === 'ready');
  if (part === 'gaeste') {
    rows.push([t('Platz'), t('Name'), t('Fotos'), t('Videos'), t('Herzen'), t('Challenges'), t('Extrapunkte'), t('Punkte')]); const shown = list.filter(open);
    ranking.forEach((r, i) => { const mine = shown.filter((m) => m.g === r.id); rows.push([i + 1, r.name, mine.filter((m) => m.type === 'photo').length, mine.filter((m) => m.type === 'video').length, r.hearts, new Set(mine.map((m) => m.ch).filter(Boolean)).size, r.extra, r.points]); });
  } else {
    const ch = new Map(all('SELECT id, title FROM challenges WHERE event_id = ?', ev.id).map((c) => [c.id, c.title]));
    rows.push([t('Aufgenommen'), t('Name'), t('Art'), t('Bildtext'), t('Challenge'), t('Herzen'), t('Favorit'), t('Ort'), t('Megabyte'), t('Datei')]);
    for (const m of list) rows.push([clock.format(m.taken), m.name, m.type === 'video' ? t('Video') : t('Foto'), m.caption, ch.get(m.ch) || '', m.hearts, m.fav ? t('Ja') : '', ev.trip ? m.town || '' : '', Math.round(m.size / 1e5) / 10, m.file ? path.basename(originalOf(m)) : '']);
  }
  return `\ufeff${rows.map((r) => r.map(cell).join(sep)).join('\r\n')}\r\n`;
}

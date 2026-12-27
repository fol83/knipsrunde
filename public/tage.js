// Eine Reise nach Tagen geordnet: Bilder, Orte, Notizen, Route und Zahlen
import { locale } from './i18n.js';
import { stack } from './common.js';
import { km } from '../../karte/globus.js';

const utc = (d) => Date.parse(`${d}T12:00:00Z`);
export const nextDay = (d, n = 1) => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10);
const fmt = (o) => { const f = new Intl.DateTimeFormat(locale, { ...o, timeZone: 'UTC' }); return (d) => f.format(utc(d)); };
export const longDay = fmt({ weekday: 'long', day: 'numeric', month: 'long' }), shortDay = fmt({ day: 'numeric', month: 'long' }), fullDay = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
const lands = new Intl.DisplayNames([locale], { type: 'region' });
export const land = (cc) => { try { return lands.of(cc); } catch { return cc; } };

export function days(S) {
  const t = S.trip, media = S.media.filter((m) => m.st === 'ready' && m.ok && !m.hid).sort((a, b) => a.at - b.at), list = [], by = new Map();
  for (let d = t.from, n = 1; d <= t.to && n < 400; d = nextDay(d), n++) { const x = { day: d, n, media: [], notes: t.notes.filter((o) => o.day === d), own: t.places.find((p) => p.day === d) || null, places: [] }; list.push(x); by.set(d, x); }
  const route = [], other = [];
  const visit = (p, m, d) => { const l = route.at(-1); if (l && (l.name === p.name && l.cc === p.cc || km(l, p) < 3)) { l.media += m ? 1 : 0; } else route.push({ ...p, media: m ? 1 : 0, first: m, day: d }); };
  for (const m of media) { const x = by.get(m.day); if (x) x.media.push(m); else other.push(m); }
  for (const x of list) {
    const spots = x.media.filter((m) => m.geo);
    if (x.own && !spots.length) visit(x.own, x.media[0] || null, x.day); else for (const m of spots) visit(m.geo, m, x.day);
    const seen = new Map(); if (x.own) seen.set(x.own.name + x.own.cc, x.own);
    for (const m of spots) if (m.geo.name && !seen.has(m.geo.name + m.geo.cc)) seen.set(m.geo.name + m.geo.cc, m.geo);
    x.places = [...seen.values()];
    x.piles = S.event.stack ? stack(x.media) : x.media.map((m) => [m]);
    x.filled = x.media.length > 0 || x.notes.length > 0;
  }
  const towns = new Set(list.flatMap((x) => x.places.map((p) => p.name + p.cc))), cc = [...new Set([...list.flatMap((x) => x.places), ...route].map((p) => p.cc).filter(Boolean))];
  let way = 0; for (let i = 1; i < route.length; i++) way += km(route[i - 1], route[i]);
  return { list, other, route, media, stats: { filled: list.filter((x) => x.filled).length, towns: towns.size, lands: cc, km: Math.round(way) } };
}

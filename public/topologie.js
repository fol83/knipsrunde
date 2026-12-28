// Verwaltung: Wer hängt wie an der Knipsrunde? Links alles aus dem Heimnetz, rechts alles, was über das Internet kommt.
import { T, locale } from './i18n.js';
import { api, ask, attempt, avatar, btn, dayTime, fill, h, icon, plural, sheet, toast } from './common.js';

const S = '/api/admin/server/geraete';
export const WAY = {
  wlan: ['wifi', T`Direkt im Heimnetz`], nah: ['globe', T`Im Heimnetz, aber über die Internetadresse`], tailscale: ['globe', T`Unterwegs, über Tailscale`], tunnel: ['globe', T`Unterwegs, über Cloudflare`], netz: ['globe', T`Unterwegs, über das Internet`],
};
const NET = { wifi: T`WLAN`, ethernet: T`Kabel`, cellular: T`Mobilfunk` };
const KIND = { tv: [T`Bildschirm`, 'tv'], box: [T`Fotobox`, 'camera'], cast: ['Google Cast', 'cast'], airplay: ['AirPlay', 'cast'], neu: [T`Wartet auf Zuordnung`, 'tv'], gast: [T`Gast`, 'user'] };
const n1 = (n) => n.toLocaleString(locale, { maximumFractionDigits: n < 10 ? 1 : 0 });
const WHY = { weg: T`Antwortet nicht. Ist das Gerät eingeschaltet und im selben Netz?`, koppeln: T`Dieses Gerät muss einmal gekoppelt werden.`, abgelehnt: T`Das Gerät hat die Übertragung abgelehnt.` };
/** 0 gut, 1 auffällig, 2 schlecht. Dazu in Worten, was los ist. */
export function health(d) {
  const l = [], big = ['tv', 'cast', 'airplay'].includes(d.kind), add = (n, t) => l.push([n, t]);
  if (d.quiet) add(2, T`Antwortet gerade nicht`);
  if (d.error) add(2, WHY[d.error] || T`Das Bild kommt dort nicht an.`);
  if (d.ms > 800) add(2, T`Sehr lange Antwortzeit: ${d.ms} ms`); else if (d.ms > 300) add(1, T`Lange Antwortzeit: ${d.ms} ms`);
  if (d.mbit !== null && d.mbit !== undefined) { if (d.mbit < (big ? 2 : 0.8)) add(2, T`Sehr langsame Verbindung: ${n1(d.mbit)} Mbit/s`); else if (d.mbit < (big ? 6 : 2)) add(1, T`Langsame Verbindung: ${n1(d.mbit)} Mbit/s`); }
  if (d.late >= 2) add(2, T`Die Übertragung stockt`);
  if (d.kind === 'tv' && d.fps && d.fps < 15) add(1, T`Das Gerät kommt mit der Slideshow kaum mit: ${Math.round(d.fps)} Bilder je Sekunde`);
  return { level: l.reduce((a, [n]) => Math.max(a, n), 0), notes: l.sort((a, b) => b[0] - a[0]).map(([, t]) => t) };
}
const nameOf = (d) => (d.kind === 'gast' ? d.name : d.kind === 'neu' ? T`Code ${d.code}` : d.name || KIND[d.kind][0]);
const dot = (d) => { const v = health(d).level; return h('span', { class: `tdot l${v}`, title: [T`Verbindung gut`, T`Auffällig`, T`Problem`][v] }); };
const speed = (d) => [d.ms !== null && d.ms !== undefined && `${d.ms} ms`, d.mbit && `${d.mbit > 100 ? '> 100' : n1(d.mbit)} Mbit/s`].filter(Boolean).join(', ');
const wire = (d) => d.net && h('span', { class: `twire ${d.net}` }, NET[d.net]);

/** root: Karte des Servers oben, evs: Veranstaltungen nach Nummer, pick: Tipp auf ein Gerät */
export function map(devices, { root, evs = new Map(), pick }) {
  const node = (d) => { const e = evs.get(d.ev), busy = d.ev || d.kind === 'neu'; return h('button', { type: 'button', class: `tnode ${busy ? '' : 'off'} ${d.kind === 'neu' ? 'new' : ''}`, onclick: () => pick(d) }, h('span', { class: 'tic', style: e ? `--box:${e.hex}` : '' }, icon(KIND[d.kind][1])),
    h('span', { class: 'grow' }, h('b', {}, nameOf(d)), h('small', {}, d.kind === 'neu' ? T`Antippen und zuordnen` : e ? e.name : T`Gerade nicht verbunden`), h('small', { class: 'soft' }, [d.dev, speed(d)].filter(Boolean).join(', '))), wire(d), busy || d.error ? dot(d) : null); };
  const person = (d) => { const e = evs.get(d.ev); return h('button', { type: 'button', class: 'tguest', style: e ? `--box:${e.hex}` : '', onclick: () => pick(d) }, h('span', { class: 'tav' }, avatar(d.name), dot(d)), h('b', {}, d.name), h('small', { class: 'soft' }, NET[d.net] || d.dev.split(', ').pop() || '')); };
  const group = (way, l) => { const dev = l.filter((d) => d.kind !== 'gast').sort((a, b) => Boolean(b.ev) - Boolean(a.ev)), ppl = l.filter((d) => d.kind === 'gast'); let all = false; const crowd = h('div', { class: 'tcrowd' }), paint = () => fill(crowd, (all ? ppl : ppl.slice(0, 24)).map(person), !all && ppl.length > 24 && btn(T`Alle ${ppl.length} zeigen`, () => { all = true; paint(); }, { cls: 'small' })); paint();
    return h('div', { class: 'tway' }, way && h('p', { class: 'tcap' }, icon(WAY[way][0]), WAY[way][1], h('span', { class: 'num soft' }, l.length)), dev.map(node), ppl.length > 0 && crowd); };
  const home = devices.filter((d) => d.way === 'wlan'), far = ['nah', 'tailscale', 'tunnel', 'netz'].map((w) => [w, devices.filter((d) => d.way === w)]).filter(([, l]) => l.length), n = far.reduce((a, [, l]) => a + l.length, 0);
  const zone = (ic, name, count, empty, ...x) => h('section', { class: 'tzone' }, h('h3', {}, h('span', { class: 'thub' }, icon(ic)), name, h('span', { class: 'num soft' }, count)), count ? x : h('p', { class: 'small soft' }, empty));
  return h('div', { class: 'topo' }, h('div', { class: 'troot' }, h('span', { class: 'thub big' }, icon('server')), root), h('div', { class: 'tzones' },
    zone('wifi', T`Heimnetz`, home.length, T`Hier ist gerade niemand verbunden.`, group(null, home)), zone('globe', T`Internet`, n, T`Von unterwegs ist gerade niemand verbunden.`, far.map(([w, l]) => group(w, l)))));
}
/* ---------- Auslastung ---------- */
const GB = 1024 ** 3, gb = (n) => n1(n / GB);
/** Jeder Wert als Anteil bis zu seinem Limit. Ab warn wird es eng, ab bad ist Schluss. */
const gauges = (s) => { const spare = Math.max(0, s.disk.free - s.disk.min), room = Math.max(1, s.disk.total - s.disk.min); return [
  [T`Prozessor`, s.cpu, T`${s.cpu} % von ${plural(s.cores, T`Kern`, T`Kernen`)}`, 75, 92, T`Der Prozessor ist fast voll ausgelastet. Neue Bilder und Übertragungen dauern länger.`],
  [T`Arbeitsspeicher`, s.mem.used / s.mem.total * 100, T`${gb(s.mem.used)} von ${gb(s.mem.total)} GB belegt`, 85, 95, T`Der Arbeitsspeicher ist fast voll. Beende andere Programme auf dem Server.`],
  [T`Speicherplatz`, 100 - spare / room * 100, T`Noch ${gb(spare)} GB für Bilder`, 90, 97, T`Der Speicherplatz wird knapp. Ist er aufgebraucht, nimmt die Knipsrunde keine Bilder mehr an.`],
  [T`Reaktion`, Math.min(100, s.jam / 2), s.jam < 1 ? T`unter 1 ms Wartezeit` : T`${n1(s.jam)} ms Wartezeit`, 25, 60, T`Anfragen müssen warten, bis der Server Zeit hat.`],
  [T`Direkt auf Fernseher`, s.streams.now / s.streams.max * 100, T`${s.streams.now} von ${s.streams.max} Veranstaltungen`, 101, 101, ''],
  [T`Bilder in Arbeit`, Math.min(100, s.work * 2), s.work ? plural(s.work, T`Bild`, T`Bilder`) : T`Nichts zu tun`, 40, 90, T`Viele Bilder warten auf ihre Vorbereitung. Sie erscheinen nach und nach.`]].map(([name, pct, text, warn, bad, why]) => ({ name, pct: Math.max(0, Math.min(100, pct)), text, why, level: pct >= bad ? 2 : pct >= warn ? 1 : 0 })); };
export function loadPanel() {
  const el = h('section', { class: 'tload', 'aria-label': T`Auslastung des Servers` });
  const draw = (s) => { const g = gauges(s), top = Math.max(...g.map((x) => x.level)); fill(el, h('p', { class: 'row' }, h('span', { class: `tdot l${top}` }), h('b', { class: 'grow' }, [T`Auslastung: alles im grünen Bereich`, T`Auslastung: es wird eng`, T`Auslastung: am Limit`][top]), h('span', { class: 'small soft' }, T`${plural(s.people, T`Gast`, T`Gäste`)} verbunden`)),
    h('div', { class: 'tgauges' }, g.map((x) => h('div', { class: 'tgauge' }, h('b', {}, x.name), h('div', { class: 'gbar', role: 'meter', 'aria-label': x.name, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(x.pct) }, h('i', { class: `l${x.level}`, style: `width:${x.pct}%` })), h('small', { class: 'soft' }, x.text)))),
    g.filter((x) => x.level && x.why).map((x) => h('p', { class: `small ${x.level > 1 ? 'warn' : ''}` }, x.why))); };
  return { el, draw };
}
const legend = () => h('p', { class: 'small soft tlegend' }, h('span', { class: 'tdot l0' }), T`gut`, h('span', { class: 'tdot l1' }), T`auffällig`, h('span', { class: 'tdot l2' }), T`Problem`);
const hint = () => h('details', {}, h('summary', {}, T`Was bedeuten die Werte?`), h('div', { class: 'stack small soft', style: 'padding-top:8px;gap:8px' }, h('p', {}, T`Die Antwortzeit misst, wie schnell ein Gerät auf den Server reagiert. Unter 300 ms ist alles in Ordnung. Mbit/s ist das Tempo der letzten Bilder. Beides wird alle 20 Sekunden erneuert.`),
  h('p', {}, T`Ob ein Gerät am WLAN oder am Kabel hängt, verrät der Browser nur auf Android. iPhone, iPad, Computer und Fernseher melden es nicht, dort steht nur „Heimnetz“.`), h('p', {}, T`IP-Adressen von Gästen werden weder angezeigt noch gespeichert.`)));
const facts = (rows) => h('dl', { class: 'tfacts' }, rows.filter(([, v]) => v).map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
const details = (d, e) => { const x = health(d); return [x.notes.length > 0 && h('div', { class: 'note' }, x.notes.map((t) => h('p', { class: 'small' }, t))), facts([[T`Veranstaltung`, e?.name], [T`Weg`, WAY[d.way]?.[1]], [T`Anschluss`, NET[d.net]], [T`Gerät`, [KIND[d.kind][0], d.dev].filter(Boolean).join(', ')], [T`IP-Adresse`, d.ip], [T`Verbunden seit`, d.since && (d.ev || d.kind === 'neu') && T`${dayTime(d.since)} Uhr`],
  [T`Antwortzeit`, d.ms !== null && d.ms !== undefined && `${d.ms} ms`], [T`Tempo`, d.mbit && `${n1(d.mbit)} Mbit/s`], [T`Auflösung`, d.w && `${d.w} × ${d.h}`], [T`Bilder je Sekunde`, d.kind === 'tv' && d.fps && Math.round(d.fps)]])]; };

/** Alle Geräte auf der Server-Seite, mit Trennen und Zuordnen */
export function devicePanel() {
  const el = h('div', { class: 'panel topopanel', 'data-tour': 'geraete' }), view = h('div', { class: 'stack' }), load1 = loadPanel(); let D, only = 'alle', evOnly = '';
  const evs = () => new Map(D.events.map((e) => [e.id, e]));
  const act = (d, what, body) => attempt(async () => { await api('POST', `${S}/${encodeURIComponent(d.id)}/${what}`, body); setTimeout(() => load().catch(() => {}), 1200); });
  const pick = (d) => {
    const map1 = evs(), e = map1.get(d.ev), can = d.kind !== 'gast' && (d.kind !== 'airplay' || d.paired), order = { laeuft: 0, geplant: 1, vorbei: 2 };
    const list = D.events.filter((x) => x.id !== d.ev && (d.kind !== 'box' || !x.trip)).sort((a, b) => order[a.phase] - order[b.phase]), sel = h('select', {}, list.map((x) => h('option', { value: x.id }, `${x.name}${x.phase === 'laeuft' ? `, ${T`läuft gerade`}` : x.phase === 'vorbei' ? `, ${T`vorbei`}` : ''}`)));
    const give = attempt(async () => { const to = map1.get(Number(sel.value)); if (e && !await ask(T`Bildschirm umziehen?`, T`Er zeigt gerade „${e.name}“ und wechselt dann zu „${to.name}“.`, T`Umziehen`, 'main')) return; await act(d, 'zuordnen', { ev: to.id, lang: document.documentElement.lang })(); toast(T`${nameOf(d)} gehört jetzt zu „${to.name}“`); sh.close(); });
    const sh = sheet(nameOf(d), h('div', { class: 'stack' }, d.kind === 'neu' && h('p', {}, T`Dieser Bildschirm zeigt den Code ${d.code} und wartet. Vergleiche ihn, bevor du ihn zuordnest.`), details(d, e),
      d.kind === 'airplay' && !d.paired && h('p', { class: 'note small' }, T`Kopple dieses Gerät zuerst in einer Veranstaltung unter „Slideshow“.`),
      can && list.length > 0 && h('div', { class: 'stack', style: 'gap:10px' }, h('label', { class: 'f' }, d.ev ? T`Zu einer anderen Veranstaltung` : T`Veranstaltung zuordnen`, sel), btn(d.ev ? T`Umziehen` : T`Zuordnen`, give, { cls: d.ev ? '' : 'main', ic: 'tv' })),
      d.kind !== 'gast' && d.kind !== 'neu' && d.ev && h('div', { class: 'row' }, d.kind === 'tv' && btn(T`Welcher ist das?`, act(d, 'zeigen', { text: T`Dieser Bildschirm: ${e?.name || ''}` }), { ic: 'show' }), btn(T`Trennen`, attempt(async () => { if (!await ask(T`${nameOf(d)} trennen?`, d.kind === 'box' ? T`Das Gerät zeigt danach wieder die Anmeldung der Fotobox.` : T`Die Slideshow endet dort. Du kannst den Bildschirm jederzeit neu verbinden.`, T`Trennen`)) return; await act(d, 'trennen')(); toast(T`Getrennt`); sh.close(); }), { cls: 'danger' })),
      e && h('a', { class: 'btn', href: `#/e/${e.id}/${d.kind === 'gast' ? 'gaeste' : d.kind === 'box' ? 'fotobox' : 'slideshow'}`, onclick: () => sh.close() }, T`Zur Veranstaltung`)));
  };
  const tab = (k, n) => h('button', { type: 'button', 'aria-pressed': String(only === k), onclick: () => { only = k; draw(); } }, n);
  function draw() {
    const map1 = evs(), all = D.devices, l = all.filter((d) => (only === 'alle' || (only === 'gaeste') === (d.kind === 'gast')) && (!evOnly || String(d.ev) === evOnly || d.kind === 'neu')), used = D.events.filter((e) => all.some((d) => d.ev === e.id)), bad = l.map((d) => [d, health(d)]).filter(([d, x]) => x.level && (d.ev || d.error)).sort((a, b) => b[1].level - a[1].level);
    fill(view, h('div', { class: 'row topofilter' }, h('div', { class: 'seg' }, tab('alle', T`Alle`), tab('geraete', T`Geräte`), tab('gaeste', T`Gäste`)), used.length > 1 && h('select', { 'aria-label': T`Veranstaltung`, onchange: (e) => { evOnly = e.target.value; draw(); } }, h('option', { value: '' }, T`Alle Veranstaltungen`), used.map((e) => h('option', { value: e.id, selected: String(e.id) === evOnly }, e.name)))),
      bad.length > 0 && h('div', { class: 'tbad' }, bad.slice(0, 5).map(([d, x]) => h('button', { type: 'button', onclick: () => pick(d) }, dot(d), h('span', {}, h('b', {}, `${nameOf(d)}: `), x.notes[0])))),
      map(l, { evs: map1, pick, root: h('div', {}, h('b', {}, T`Dein Server`), h('small', { class: 'soft link' }, D.address || D.home || T`Nur im Heimnetz`), h('small', { class: 'soft' }, T`Prozessor ${D.server.cpu} %, Arbeitsspeicher ${Math.round(D.server.mem.used / D.server.mem.total * 100)} %`)) }), legend(), hint());
  }
  const load = async () => { D = await api('GET', S); load1.draw(D.server); if (!view.contains(document.activeElement) || document.activeElement.tagName !== 'SELECT') draw(); };
  const again = setInterval(() => { if (!el.isConnected) return clearInterval(again); if (!document.hidden) load().catch(() => {}); }, 6e3);
  fill(el, h('h2', {}, T`Geräte und Verbindungen`), h('p', { class: 'small soft' }, T`Alle Slideshows, Fotoboxen und Gäste, über alle Veranstaltungen. Tippe ein Gerät an, um es zu trennen oder zuzuordnen.`), load1.el, view);
  return { el, load };
}
/** Dieselbe Ansicht nur mit den Gästen einer Veranstaltung */
export function guestMap(guests) {
  const pick = (d) => sheet(d.name, h('div', { class: 'stack' }, details(d)));
  return h('div', { class: 'stack' }, map(guests.map((g) => ({ ...g, kind: 'gast', dev: g.dev || '' })), { pick, root: h('div', {}, h('b', {}, T`Dein Server`), h('small', { class: 'soft' }, T`${plural(guests.length, T`Gast`, T`Gäste`)} gerade verbunden`)) }), legend(), hint());
}

// Passkey für dieses Gerät oder ein Handy anlegen. Steht im Assistenten und unter „Anmeldung“.
import { T } from './i18n.js';
import { api, attempt, btn, fill, h, inHa } from './common.js';
import { canPasskey, createPasskey, sure } from './konto.js';

const K = '/api/admin/konto';
/** Welcher Passwort-Manager den Passkey bekommt, entscheidet, auf welchen Geräten er gilt */
export const managers = (open) => h('details', { open }, h('summary', {}, T`Wo wird der Passkey gespeichert? Hinweis zu Passwort-Managern`), h('div', { class: 'stack small', style: 'padding-top:12px;gap:10px' },
  h('p', {}, T`Beim Anlegen fragt dein Gerät, wohin der Passkey soll. Davon hängt ab, wo er später gilt:`),
  h('ul', { class: 'plain' }, h('li', {}, h('b', {}, 'Apple Passwörter: '), T`auf iPhone, iPad und Mac mit demselben Apple Account.`), h('li', {}, h('b', {}, 'Google Passwortmanager: '), T`auf Android und in Chrome mit demselben Google-Konto.`),
    h('li', {}, h('b', {}, 'Windows Hello: '), T`meist nur an diesem einen PC.`), h('li', {}, h('b', {}, '1Password, Bitwarden, Dashlane …: '), T`auf allen Geräten, auf denen du diesen Manager nutzt.`)),
  h('p', {}, T`Ist ein Passwort-Manager installiert, meldet sich oft zuerst sein Fenster. Willst du ihn nicht benutzen, schließe es dort oder wähle „Anderes Gerät“ beziehungsweise „Gerät verwenden“. Dann fragt das Gerät selbst.`),
  h('p', {}, T`Teilst du den Tresor mit anderen, können sie sich mit dem Passkey auch hier anmelden. Lege ihn dann lieber in deinen eigenen Bereich.`),
  h('p', {}, T`Behalte dein Passwort als Reserve, zum Beispiel falls ein Handy verloren geht.`)));

/** Zwei Wege: hier auf diesem Gerät oder per QR-Code auf dem Handy. next: nach dem Wechsel im Assistenten weitermachen */
export function pairDevice(c, draw, next = false) {
  const has = () => c.passkeys.length > 0, phone = h('div', { class: 'stack' });
  const link = () => sure(() => api('POST', `${K}/geraet`), c.can && has());
  const here = c.can ? [canPasskey() ? btn(T`Passkey auf diesem Gerät anlegen`, attempt(async () => { await createPasskey(has()); Object.assign(c, await api('GET', K)); draw(); }), { ic: 'key', cls: 'main' }) : h('p', { class: 'note small' }, T`Dieser Browser kann keine Passkeys. Nimm einen aktuellen Browser oder nur das Handy.`)]
    : [h('p', { class: 'small soft' }, next ? T`Du wechselst dafür zu ${c.address} und bist dort gleich angemeldet. Danach geht die Einrichtung dort weiter.` : T`Dafür öffnet sich ${c.address}. Du bist dort gleich angemeldet und legst den Passkey mit einem Tipp an.`), btn(T`Passkey auf diesem Gerät anlegen`, attempt(async () => { const w = inHa ? open('', '_blank') : null; let r; try { r = await link(); } catch (e) { w?.close(); throw e; } const u = next ? `${r.link}/weiter` : r.link; if (w) w.location.href = u; else location.href = u; }), { ic: 'key', cls: 'main' })];
  const code = attempt(async () => {
    const r = await link(), old = new Set(c.passkeys.map((p) => p.id)), say = h('p', { class: 'note', role: 'status' }, T`Warte auf das andere Gerät …`);
    fill(phone, h('ol', { class: 'steps small' }, h('li', {}, T`Scanne den Code mit der Kamera und öffne den Link.`), h('li', {}, T`Tippe dort auf „Passkey anlegen“ und bestätige.`)), h('div', { class: 'qr' }, h('img', { src: r.qr, alt: T`QR-Code zum Anmelden eines weiteren Geräts` })), h('p', { class: 'small soft' }, T`Der Code gilt einmal und zehn Minuten. Zeig ihn niemandem, denn er meldet das Gerät als Verwalter an.`), say, btn(T`Neuer Code`, code, { cls: 'small' }));
    const look = async () => {
      if (!say.isConnected) return;
      Object.assign(c, await api('GET', K).catch(() => c)); const fresh = c.passkeys.find((p) => !old.has(p.id));
      if (fresh) { fill(phone, h('p', { class: 'note good', role: 'status' }, h('b', {}, T`Geklappt!`), ' ', T`„${fresh.name}“ hat jetzt einen Passkey.`), btn(T`Noch ein Gerät`, code, { cls: 'small' })); draw(); return; }
      if (Date.now() > r.until) { fill(phone, h('p', { class: 'note' }, T`Der Code ist abgelaufen.`), btn(T`Neuer Code`, code, { cls: 'small' })); return; }
      setTimeout(look, 2500);
    };
    look();
  });
  fill(phone, btn(T`Code für das Handy anzeigen`, code, { ic: 'camera' }));
  return { here, phone };
}

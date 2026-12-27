// Benachrichtigungen für Gäste: beim ersten Mal fragen, danach im Menü ändern
import { lang, T } from './i18n.js';
import { api, attempt, btn, h, icon, sheet, toast } from './common.js';
import { canInstall, install, installed, ios } from './install.js';

const TOPICS = () => [['aufgaben', T`Challenges`, T`Wenn eine Aufgabe startet, und kurz davor`], ['feier', T`Rund um die Feier`, T`Beginn, fertiger Film und wann die Galerie schließt`]];
const mem = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* dann fragt sie wieder */ } } };
const can = () => isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
/** o: { code, root, key } */
export function pushFor({ code, root, key }) {
  const K = `kr-push-${code}`, chosen = () => (mem.get(K) || '').split(',').filter((t) => TOPICS().some(([k]) => k === t));
  const sub = async (make) => { const r = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; const s = await r.pushManager.getSubscription(); return s || !make ? s : r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }); };
  async function save(topics) {
    if (topics.length) {
      if (await Notification.requestPermission() !== 'granted') throw new Error(T`Dein Handy erlaubt keine Meldungen. Das änderst du in den Einstellungen des Browsers oder der App.`);
      const s = await sub(true); await api('POST', `${root}/push`, { sub: s.toJSON(), topics, lang });
    } else { const s = await sub(false).catch(() => null); if (s) await api('POST', `${root}/push/aus`, { endpoint: s.endpoint }); }
    mem.set(K, topics.join() || 'aus');
  }
  const switches = (on) => TOPICS().map(([k, n, i]) => h('label', { class: 'switch' }, h('span', {}, n, h('small', {}, i)), h('input', { type: 'checkbox', name: k, checked: on.includes(k) }))), read = (el) => [...el.querySelectorAll('input[type=checkbox]:checked')].map((x) => x.name);
  const wait = key && ios && !installed() && canInstall();
  return {
    /** Beim ersten Mal nachfragen. Auf dem iPhone geht es nur mit der App auf dem Home-Bildschirm. */
    ask() {
      if (!key || mem.get(K) || (!can() && !wait) || (can() && Notification.permission === 'denied')) return;
      const late = () => { if (!mem.get(K)) mem.set(K, 'aus'); };
      if (!can()) { const d = sheet(T`Nichts verpassen?`, h('p', {}, T`Mit Benachrichtigungen erfährst du sofort, wenn eine Challenge startet. Auf dem iPhone geht das, sobald die Seite auf deinem Home-Bildschirm liegt.`), btn(T`Auf den Home-Bildschirm`, () => { d.close(); install(); }, { ic: 'plus', cls: 'main wide' }), btn(T`Nein danke`, () => d.close(), { cls: 'wide' })); d.addEventListener('close', late); return; }
      const box = h('div', { class: 'stack' }, switches(['aufgaben', 'feier'])), d = sheet(T`Nichts verpassen?`, h('p', {}, T`Sollen wir dir Bescheid sagen, wenn etwas Wichtiges ansteht?`), box, btn(T`Ja, Bescheid sagen`, attempt(async () => { const t = read(box); d.close(); await save(t); if (t.length) toast(T`Alles klar, wir melden uns.`); }), { ic: 'bell', cls: 'main wide' }), btn(T`Nein danke`, () => d.close(), { cls: 'wide' }), h('p', { class: 'small soft' }, T`Das änderst du jederzeit oben rechts im Menü.`)); d.addEventListener('close', late);
    },
    /** Abschnitt im Menü */
    panel() {
      if (!key || (!can() && !wait)) return null;
      if (!can()) return h('div', { class: 'stack' }, h('h3', {}, T`Benachrichtigungen`), h('p', { class: 'small soft' }, T`Auf dem iPhone geht das, sobald die Seite auf deinem Home-Bildschirm liegt.`));
      const off = Notification.permission === 'denied', box = h('div', { class: 'stack' }, switches(off ? [] : chosen())); box.addEventListener('change', attempt(async (e) => { try { await save(read(box)); toast(read(box).length ? T`Gespeichert` : T`Benachrichtigungen sind aus`); } catch (x) { e.target.checked = !e.target.checked; throw x; } }));
      return h('div', { class: 'stack' }, h('h3', {}, icon('bell'), ' ', T`Benachrichtigungen`), off ? h('p', { class: 'small soft' }, T`Dein Handy erlaubt keine Meldungen. Das änderst du in den Einstellungen des Browsers oder der App.`) : box);
    },
    /** Neuer Schlüssel oder abgelaufene Anmeldung: still erneuern */
    async renew() { const t = chosen(); if (!t.length || !can() || Notification.permission !== 'granted') return; try { const s = await sub(true); await api('POST', `${root}/push`, { sub: s.toJSON(), topics: t, lang }); } catch { /* beim nächsten Besuch wieder */ } },
  };
}

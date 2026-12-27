// Die Web-App auf den Home-Bildschirm legen
import { T } from './i18n.js';
import { btn, inHa, h, icon, sheet, toast } from './common.js';

let prompt = null, changed = () => {};
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; });
addEventListener('appinstalled', () => { prompt = null; dismiss(); toast(T`Liegt jetzt auf deinem Home-Bildschirm`); changed(); });
export const onInstallChange = (fn) => { changed = fn; };

const ua = navigator.userAgent;
export const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const android = /Android/.test(ua);
// Browser, die in WhatsApp, Instagram und Co. stecken, können nichts installieren
const inApp = /Instagram|FBAN|FBAV|WhatsApp|Snapchat|TikTok|; wv\)/i.test(ua);
export const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
export const canInstall = () => !installed() && !inHa && (ios || android || Boolean(prompt));

const KEY = `kr-app-${location.pathname.split('/')[2] || 'admin'}`;
export const dismissed = () => { try { return Boolean(localStorage.getItem(KEY)); } catch { return false; } };
export const dismiss = () => { try { localStorage.setItem(KEY, '1'); } catch { /* dann eben beim nächsten Mal wieder */ } };

export async function install() {
  if (prompt) {
    const p = prompt; prompt = null;
    p.prompt();
    const { outcome } = await p.userChoice;
    if (outcome !== 'accepted') { dismiss(); changed(); }
    return;
  }
  const b = (t) => h('b', {}, t);
  const steps = inApp ? [[T`Öffne diese Seite zuerst im richtigen Browser: Tippe auf das Menü und wähle `, b(ios ? T`„In Safari öffnen“` : T`„Im Browser öffnen“`), '.'], [T`Tippe dort wieder auf `, b(T`„Auf den Home-Bildschirm“`), '.']]
    : ios ? [[T`Tippe auf `, b(T`Teilen`), ' ', icon('share'), T`. Siehst du das Symbol nicht, tippe zuerst auf die drei Punkte.`], [T`Wähle `, b(T`„Zum Home-Bildschirm“`), T`. Du musst dafür etwas scrollen.`], [T`Tippe auf `, b(T`„Hinzufügen“`), '.']]
      : [[T`Öffne das `, b(T`Menü`), T` deines Browsers. Meist sind das drei Punkte oder Striche.`], [T`Wähle `, b(T`„App installieren“`), T` oder `, b(T`„Zum Startbildschirm hinzufügen“`), '.'], [T`Bestätige mit `, b(T`„Hinzufügen“`), T` oder `, b('„Installieren“'), '.']];
  const d = sheet(T`Auf den Home-Bildschirm`, h('ol', { class: 'steps big-steps' }, steps.map((s) => h('li', {}, s))), h('p', { class: 'soft small' }, T`Danach öffnest du alles mit einem Tipp auf das Symbol, ohne QR-Code.`), btn(T`Alles klar`, () => d.close(), { cls: 'main wide' }));
}

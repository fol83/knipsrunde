// Von selbst auf den besten Weg wechseln: im WLAN der Feier direkt zum Server, unterwegs über die öffentliche Adresse
import { T } from './i18n.js';
import { btn, h, iconBtn } from './common.js';
import { installed } from './install.js';

let bar, timer, asked = false;
const drop = () => { bar?.remove(); bar = null; };
function show(text, label, go) { drop(); bar = h('div', { class: 'wegbar', role: 'status' }, h('p', { class: 'grow' }, text), label && btn(label, go, { cls: 'main small' }), iconBtn('close', T`Schließen`, drop)); document.body.append(bar); }
/** Über das Mobilfunknetz? Android verrät die Verbindung, beim iPhone zählt nur, ob es ein fremdes Netz ist. */
export const roaming = (weg) => Boolean(weg?.mobil) && !['wifi', 'ethernet'].includes(navigator.connection?.type);
/** get() liefert { weg, key }, busy() sagt, ob gerade etwas hochlädt */
export function ways(code, get, busy) {
  const there = (base, more = '') => { const { key } = get(); location.replace(`${base}/e/${code}?g=${encodeURIComponent(key)}${more}`); };
  const { weg } = get(); if (!weg) return;
  // Als App vom Home-Bildschirm würde ein Wechsel die Browserleiste einblenden
  if (weg.home && weg.direkt && !installed() && !asked && !sessionStorage.getItem('weg')) { asked = true; if (weg.known && !busy()) { sessionStorage.setItem('weg', '1'); there(weg.home, '&direkt=1'); return; } show(T`Du bist im WLAN der Feier. Direkt verbunden laden die Bilder schneller.`, T`Verbinden`, () => { sessionStorage.setItem('weg', '1'); there(weg.home, '&direkt=1'); }); }
  if (roaming(weg) && !sessionStorage.getItem('volumen')) { sessionStorage.setItem('volumen', '1'); show(T`Du bist nicht im WLAN der Feier. Fotos und Videos laufen dann über dein Datenvolumen.`); }
  if (ways.on) return; ways.on = true;
  addEventListener('verbindung', (e) => {
    clearTimeout(timer); if (e.detail) { if (bar?.dataset.lost) drop(); return; }
    const look = async () => {
      const w = get().weg; if (busy() && navigator.onLine) { timer = setTimeout(look, 5000); return; }
      // WLAN verlassen: Antwortet die öffentliche Adresse, geht es dort weiter
      if (w.public) { try { await fetch(`${w.public}/api/health`, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(6000) }); there(w.public); return; } catch { /* auch dort nichts */ } timer = setTimeout(look, 8000); return; }
      if (w.home) { show(T`Keine Verbindung über das Internet. Bist du noch im WLAN der Feier?`, T`Dort weitermachen`, () => there(w.home, '&direkt=1')); bar.dataset.lost = '1'; }
    };
    timer = setTimeout(look, 6000);
  });
}

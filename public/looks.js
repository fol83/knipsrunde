// Gestaltung nach Anlass. Das Aussehen steht in ios.css, die Motive liegen in motiv/, Namen und Suche in anlass.js.
import { at } from './common.js';
const DARK = ['party', 'winter', 'festival', 'retro', 'halloween', 'silvester', 'zuckerfest'];
const FORM = {
  edel: ['hochzeit', 'verlobung', 'hochzeitstag', 'petersilie', 'silber', 'gold', 'taufe', 'kommunion', 'konfirmation', 'wein'],
  rund: ['kinder', 'babyparty', 'einschulung', 'ostern', 'karneval', 'kirmes'],
};
/** Zieht einem Element Motiv, Schrift und Farbe eines Anlasses an */
export function dress(el, look, color) {
  const key = /^[a-z]+$/.test(look || '') ? look : 'party', form = Object.keys(FORM).find((f) => FORM[f].includes(key));
  el.dataset.look = key; el.toggleAttribute('data-dark', DARK.includes(key)); if (form) el.dataset.form = form; else delete el.dataset.form;
  el.style.setProperty('--box', color); el.style.setProperty('--motif', `url(${at(`/motiv/${key}.svg`)})`);
}
/** Stellt Farbe und Anlass für die ganze Seite ein */
export const setLook = (ev) => dress(document.documentElement, ev.look, ev.color);

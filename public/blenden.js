// Übergänge zwischen zwei Bildern: dieselbe Auswahl für Slideshow und Erinnerungsfilm
import { T } from './i18n.js';
import { h } from './common.js';

export const BLENDEN = { zufall: T`Zufällig`, fade: T`Überblenden`, zoom: T`Überblenden mit langsamem Zoom`, blur: T`Unschärfe`, near: T`Heranholen`, slide: T`Schieben`, up: T`Hochschieben`, wipe: T`Wischen`, diagonal: T`Schräg wischen`, circle: T`Kreis`, blinds: T`Streifen`, flip: T`Aufklappen`, black: T`Kurz über Schwarz`, none: T`Ohne, harter Schnitt` };
/** Auswahl mit kleiner Vorführung daneben, damit man nicht raten muss */
export function blendenWahl(value, change, film) {
  const keys = Object.keys(BLENDEN).filter((k) => !film || k !== 'zoom'), a = h('i', {}, '1'), b = h('i', { style: 'background:#2b6df5;color:#fff' }, '2'), demo = h('span', { class: 'blende', 'aria-hidden': 'true' }, a, b); let n = 0;
  const pool = keys.filter((k) => !['zufall', 'none', 'black'].includes(k)), sel = h('select', { onchange: () => { change(sel.value); play(); } }, keys.map((k) => h('option', { value: k, selected: k === value }, BLENDEN[k])));
  function play() {
    if (!demo.isConnected) return; const [below, above] = n++ % 2 ? [b, a] : [a, b]; below.className = ''; above.className = ''; demo.append(above); void above.offsetWidth;
    above.className = `t-${sel.value === 'zufall' ? pool[Math.floor(Math.random() * pool.length)] : sel.value}`; clearTimeout(play.t); play.t = setTimeout(play, 2200);
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(play, 600);
  return h('div', { class: 'row blendenwahl' }, h('label', { class: 'f grow' }, T`Übergang`, sel), demo);
}

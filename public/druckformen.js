// Druckbögen für die Einladungskarte: einzeln, beidseitig, als Aufsteller und als kleine Kärtchen
import { T } from './i18n.js';
import { h } from './common.js';
const kurz = T`Im Druckfenster „Beidseitig“ und „über die kurze Kante spiegeln“ wählen.`, lang = T`Im Druckfenster „Beidseitig“ und „über die lange Kante spiegeln“ wählen.`, V = 'vorn', R = 'rueck';
/** cells: Seiten eines Bogens von links oben nach rechts unten. „^“ steht auf dem Kopf. marks: Schnitt- und Falzmarken */
export const FORMS = {
  a4: { name: T`A4, eine pro Blatt`, info: T`Als Aushang für Tür, Tresen oder Kühlschrank.`, cols: 1, pages: [[V]] },
  a5: { name: T`A5, zwei pro Blatt`, info: T`Einmal in der Mitte durchschneiden. Passt in Aufsteller im Format A5.`, cols: 2, side: 'quer', pages: [[V, V]], marks: 'v' },
  a5zwei: { name: T`A5 beidseitig, zwei pro Blatt`, info: `${T`Für durchsichtige Tischaufsteller, die man von beiden Seiten sieht.`} ${kurz}`, cols: 2, side: 'quer', pages: [[V, V], [R, R]], marks: 'v', two: true },
  a6: { name: T`A6, vier pro Blatt`, info: T`Postkartengröße, zum Verteilen oder Verschicken. Zweimal schneiden.`, cols: 2, pages: [[V, V, V, V]], marks: 'vw' },
  a6zwei: { name: T`A6 beidseitig, vier pro Blatt`, info: `${T`Für kleine Tischaufsteller oder als Handzettel.`} ${lang}`, cols: 2, pages: [[V, V, V, V], [R, R, R, R]], marks: 'vw', two: true },
  zelt: { name: T`Tischzelt A6, zwei pro Blatt`, info: T`Steht von allein: senkrecht durchschneiden, quer in der Mitte falten. Einseitig drucken, am besten auf Karton ab 160 g.`, cols: 2, pages: [[`${R}^`, `${R}^`, V, V]], marks: 'vw', two: true },
  buch: { name: T`Klappaufsteller A5, einer pro Blatt`, info: T`Steht wie ein aufgestelltes Buch: in der Mitte falten, bedruckte Seite nach außen. Einseitig drucken, am besten auf Karton.`, cols: 2, side: 'quer', pages: [[R, V]], marks: 'v', two: true },
  mini: { name: T`QR-Kärtchen, zehn pro Blatt`, info: T`So groß wie Visitenkarten (85 × 54 mm). Für jeden Platz am Tisch, als Aufkleber oder Anhänger.`, cols: 2, small: true, pages: [Array(10).fill('mini')] },
  hinweis: { name: T`Foto-Hinweis als Aushang, A4`, info: T`Für den Eingang: Hier wird fotografiert, wer das nicht möchte, sagt Bescheid.`, cols: 1, pages: [['hinweis']] },
  a3: { name: T`A3, Plakat`, info: T`Für Eingang oder Festzelt. Dein Drucker muss A3 können, sonst als PDF sichern und im Copyshop drucken.`, cols: 1, side: 'a3', pages: [[V]] },
};
/** make(seite) liefert die Adresse eines fertigen Bildes */
export async function printCards(f, make) {
  const urls = {}; for (const s of new Set(f.pages.flat().map((x) => x.replace('^', '')))) urls[s] = await make(s);
  document.querySelector('.poster')?.remove(); document.querySelector('#seite')?.remove();
  document.head.append(h('style', { id: 'seite' }, `@page { size: ${f.side === 'a3' ? 'A3' : 'A4'} ${f.side === 'quer' ? 'landscape' : 'portrait'}; margin: 0; }`));
  const rows = Math.ceil(f.pages[0].length / f.cols), mark = (c, st) => h('i', { class: c, style: st });
  const box = h('div', { class: 'poster' }, f.pages.map((p) => h('div', { class: `bogen ${f.side || ''} ${f.small ? 'klein' : ''}`, style: f.small ? 'grid-template-columns:85mm 85mm' : `grid-template:repeat(${rows},1fr)/repeat(${f.cols},1fr)` }, p.map((s) => h('img', { src: urls[s.replace('^', '')], alt: '', class: s.endsWith('^') ? 'kopf' : null })),
    f.marks?.includes('v') && [mark('v', 'top:0'), mark('v', 'bottom:0')], f.marks?.includes('w') && [mark('w', 'left:0'), mark('w', 'right:0')])));
  document.body.append(box); await Promise.all([...box.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  addEventListener('afterprint', () => setTimeout(() => Object.values(urls).forEach((u) => URL.revokeObjectURL(u)), 60e3), { once: true });
  window.print();
}

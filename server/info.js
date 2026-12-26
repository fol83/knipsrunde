// Angaben zur App und der Kartendienst
import fs from 'node:fs';

const { version, source, support } = JSON.parse(fs.readFileSync(new URL('./version.json', import.meta.url), 'utf8'));
const link = (u) => (/^https:\/\//.test(u || '') ? u : '');
export const ABOUT = { version, source: link(source), support: link(support) };

/* KARTEN_URL: leer = OpenStreetMap, „aus“ = nur die gezeichnete Karte, sonst eine Vorlage mit {z}, {x} und {y} */
const OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', wish = (process.env.KARTEN_URL || '').trim();
const full = /\{z\}/.test(wish) ? wish : `${wish.replace(/\/+$/, '')}/{z}/{x}/{y}.png`;
export const MAPS = !wish ? OSM : /^(aus|off|0)$/i.test(wish) ? '' : /^https?:\/\//.test(full) ? full : OSM;
export const CREDIT = MAPS ? (process.env.KARTEN_HINWEIS || '© OpenStreetMap-Mitwirkende').slice(0, 200) : '';

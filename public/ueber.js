// Lizenzseite: Version, Hinweise zum Projekt, Quellcode und die Texte der verwendeten Bausteine
import { at } from './common.js';
const $ = (id) => document.getElementById(id), text = (u) => fetch(at(u)).then((r) => (r.ok ? r.text() : ''));
const a = await (await fetch(at('/api/ueber'))).json();
$('v').textContent = `Version ${a.version}. Freie Software unter der GNU AGPL-3.0, ohne Gewähr. / Free software under the GNU AGPL-3.0, without warranty.`;
$('p').textContent = 'Privates Hobbyprojekt, zum größten Teil von einer KI geschrieben (Vibecoding). Es steht keine Firma dahinter, und niemand Unabhängiges hat die Sicherheit geprüft. / Private hobby project, mostly written by an AI (vibe coding). There is no company behind it, and nobody independent has reviewed its security.';
if (history.length > 1) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Zurück / Back'; b.onclick = () => history.back(); $('l').append(b); }
for (const [name, href] of [['Projekt auf GitHub / Project on GitHub', a.source], ['Über das Projekt / About', '/hilfe#projekt']]) if (href) { const x = document.createElement('a'); x.className = 'btn'; x.href = at(href); if (/^https:/.test(href)) { x.target = '_blank'; x.rel = 'noopener'; } x.textContent = name; $('l').append(x); }
$('a').textContent = await text('/lizenz/AGPL-3.0.txt'); $('d').textContent = await text('/lizenz/DRITTE.txt');

// Lizenzseite: Version, Hinweise zum Projekt, Quellcode und die Texte der verwendeten Bausteine
const $ = (id) => document.getElementById(id), text = (u) => fetch(u).then((r) => (r.ok ? r.text() : ''));
const a = await (await fetch('/api/ueber')).json();
$('v').textContent = `Version ${a.version}. Freie Software unter der GNU AGPL-3.0, ohne Gewähr. / Free software under the GNU AGPL-3.0, without warranty.`;
$('p').textContent = 'Privates Hobbyprojekt, zum größten Teil von einer KI geschrieben (Vibecoding). Es steht keine Firma dahinter, und niemand Unabhängiges hat die Sicherheit geprüft. / Private hobby project, mostly written by an AI (vibe coding). There is no company behind it, and nobody independent has reviewed its security.';
for (const [name, href] of [['Quellcode / Source code', a.source], ['Über das Projekt / About', '/hilfe#projekt']]) if (href) { const x = document.createElement('a'); x.className = 'btn'; x.href = href; x.textContent = name; $('l').append(x); }
$('a').textContent = await text('/lizenz/AGPL-3.0.txt'); $('d').textContent = await text('/lizenz/DRITTE.txt');

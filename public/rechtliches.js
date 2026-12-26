import { T } from './i18n.js';
import { legal } from './common.js';
const which = location.pathname.slice(1), title = which === 'impressum' ? T`Impressum` : T`Datenschutz`;
document.title = document.getElementById('h').textContent = title;
const r = await (await fetch('/api/rechtliches')).json();
document.getElementById('t').textContent = r[which] || T`Hier ist noch nichts hinterlegt.`;
document.getElementById('n').append(legal());

import { T } from './i18n.js';
import { $, api, fill, h, icon, legal } from './common.js';
fill($('#feat'), [['images', T`Gemeinsame Galerie`], ['tv', T`Live auf dem Bildschirm`], ['trophy', T`Fotoaufgaben mit Punkten`], ['printer', T`Fotobox mit Ausdruck`]].map(([i, t]) => h('p', {}, icon(i), t)));
$('#f').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = $('#code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (['ADMIN', 'VERWALTUNG'].includes(code)) { location.href = '/admin'; return; }
  try { await api('GET', `/api/e/${code || '-'}`); location.href = `/e/${code}`; } catch (x) { $('#err').textContent = x.message; $('#err').hidden = false; }
});
document.querySelector('#f .glass').append(legal());
// Hat der Betreiber seiner Knipsrunde einen Namen gegeben, steht er hier
api('GET', '/api/ueber').then((a) => { if (a.name) document.title = $('#f h1').textContent = a.name; }).catch(() => {});

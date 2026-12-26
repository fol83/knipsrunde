// Handy-Test: Wird diese Seite unter der öffentlichen Adresse geöffnet, erfährt es der Einrichtungs-Assistent
import { T } from './i18n.js';
import { api } from './common.js';
const $ = (id) => document.getElementById(id);
try {
  await api('POST', `/api/handytest/${encodeURIComponent(location.hash.slice(1) || '-')}`);
  $('h').textContent = T`Geklappt!`; $('t').textContent = T`Dein Handy hat die Knipsrunde erreicht. War das WLAN dabei aus, ist sie auch von unterwegs erreichbar. Du kannst diese Seite schließen.`;
} catch (e) { $('t').textContent = e.message; }
document.title = T`Handy-Test`;

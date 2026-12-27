// Nimmt Push-Meldungen entgegen und zeigt sie an. Speichert nichts zwischen und greift in keinen Seitenaufruf ein.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* leere Meldung */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Knipsrunde', { body: d.body || '', tag: d.tag, renotify: Boolean(d.tag), icon: '/icon-192.png', badge: '/icon-192.png', data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const to = new URL(e.notification.data?.url || '/', self.location.origin);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const w = l.find((c) => new URL(c.url).pathname.startsWith(to.pathname)); return w ? w.focus() : self.clients.openWindow(to.href); }));
});

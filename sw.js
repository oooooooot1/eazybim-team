/* نظام فريق eazyBIM: Service Worker للإشعارات وتثبيت التطبيق. ما يخزّن أي بيانات. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const data = e.notification.data || null;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope)) || cs[0];
    if (c) { c.postMessage({ ntf: data }); return c.focus(); }
    return self.clients.openWindow('./');
  }));
});

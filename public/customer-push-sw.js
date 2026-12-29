/* No credentials or route/identity data are stored in this worker. */
self.addEventListener('push', event => {
  let message;
  try { message = event.data?.json(); } catch { return; }
  if (!message || typeof message.title !== 'string' || typeof message.body !== 'string') return;
  event.waitUntil(self.registration.showNotification(message.title.slice(0, 200), {
    body: message.body.slice(0, 1000), tag: typeof message.tag === 'string' ? message.tag : 'ymo-schedule',
    icon: '/favicon.ico', data: {url: '/schedule'},
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    const target = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (target) { await target.navigate('/schedule'); await target.focus(); }
    else await self.clients.openWindow('/schedule');
  })());
});

// Elite Chat service worker.
// Two jobs: (1) satisfy PWA installability (Chrome requires a controlling SW
// with a fetch handler before it'll offer "Add to Home Screen"), and
// (2) receive + display Web Push notifications, even when the app is closed.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Pass-through fetch handler — required for installability, but we don't do
// any offline caching here (out of scope for this feature).
self.addEventListener('fetch', () => {});

// --- Push notifications ---

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'Elite', body: event.data.text() };
  }

  const { title, body, icon, badge, tag, data } = payload;

  event.waitUntil(
    (async () => {
      // WhatsApp-style behavior: if the user already has this exact
      // conversation open and focused, don't pop a system notification —
      // they're already looking at the message.
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const alreadyViewing = windows.some(
        (w) => w.focused && data?.url && w.url.includes(data.url)
      );
      if (alreadyViewing) return;

      await self.registration.showNotification(title || 'Elite', {
        body,
        icon: icon || '/logo.svg',
        badge: badge || '/logo.svg',
        tag,
        renotify: Boolean(tag),
        data,
      });
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/chat';

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });

      // Focus an existing tab if we have one, navigating it to the thread.
      for (const w of windows) {
        if ('focus' in w) {
          await w.focus();
          if ('navigate' in w) {
            try {
              await w.navigate(targetUrl);
            } catch {
              // Some browsers restrict cross-origin navigate; ignore.
            }
          }
          return;
        }
      }

      // No open tab — open a new one.
      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});

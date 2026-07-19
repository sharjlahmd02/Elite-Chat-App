import * as api from '../api';

/** Converts a base64url VAPID key into the Uint8Array applicationServerKey expects. */
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  return navigator.serviceWorker.register('/sw.js');
}

/**
 * Requests notification permission (if needed) and subscribes this device
 * to Web Push, saving the subscription on the server. No-ops quietly if the
 * browser doesn't support push or the user declines/ignores the prompt —
 * this is a nice-to-have, never a blocker for using the app.
 */
export async function enablePushNotifications() {
  if (!isPushSupported()) return { ok: false, reason: 'unsupported' };

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return { ok: false, reason: 'denied' };

    const registration = await registerServiceWorker();
    if (!registration) return { ok: false, reason: 'no-sw' };
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const { data } = await api.getVapidPublicKey();
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(data.publicKey),
      });
    }

    await api.subscribePush(subscription.toJSON());
    return { ok: true };
  } catch (err) {
    console.warn('[push] enable failed:', err.message);
    return { ok: false, reason: 'error' };
  }
}

/** Unsubscribes this device (e.g. on logout) so it stops receiving pushes. */
export async function disablePushNotifications() {
  if (!isPushSupported()) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return;

    await api.unsubscribePush(subscription.endpoint).catch(() => {});
    await subscription.unsubscribe();
  } catch (err) {
    console.warn('[push] disable failed:', err.message);
  }
}

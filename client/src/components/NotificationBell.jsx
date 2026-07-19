import { useEffect, useState } from 'react';
import { isPushSupported, enablePushNotifications } from '../utils/push';
import { useToast } from '../context/ToastContext';

/**
 * Push notifications are auto-requested on login (SocketContext), but some
 * browsers (notably Safari/iOS) only allow the permission prompt in direct
 * response to a user gesture — so we also expose a manual button here as a
 * fallback / way to retry after an earlier dismissal.
 */
export default function NotificationBell() {
  const showToast = useToast();
  const [permission, setPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    if (!isPushSupported()) setPermission('unsupported');
  }, []);

  if (!isPushSupported() || permission === 'granted') return null;

  const handleClick = async () => {
    if (permission === 'denied') {
      showToast('Notifications are blocked. Enable them in your browser/site settings.', {
        type: 'error',
      });
      return;
    }
    const result = await enablePushNotifications();
    setPermission(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
    if (result.ok) {
      showToast('Notifications enabled', { type: 'success' });
    } else if (result.reason === 'denied') {
      showToast('Notifications permission was not granted', { type: 'error' });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Enable notifications"
      title="Enable notifications"
      className="flex h-11 w-11 items-center justify-center rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 01-3.46 0" />
        <path d="M2 2l20 20" opacity={permission === 'denied' ? 1 : 0} />
      </svg>
    </button>
  );
}

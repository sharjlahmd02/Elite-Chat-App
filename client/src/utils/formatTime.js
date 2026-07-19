// Formats presence and message timestamps per spec 3.6:
// "last seen today at 3:45 PM" / "last seen yesterday at ..." / "last seen on 12 Jul"

export function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function timeOnly(date) {
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatLastSeen(dateInput) {
  if (!dateInput) return 'last seen recently';
  const date = new Date(dateInput);
  const now = new Date();

  if (isSameDay(date, now)) {
    return `last seen today at ${timeOnly(date)}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) {
    return `last seen yesterday at ${timeOnly(date)}`;
  }

  const dayMonth = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return `last seen on ${dayMonth}`;
}

export function formatMessageTime(dateInput) {
  return timeOnly(new Date(dateInput));
}

export function formatChatListTime(dateInput) {
  const date = new Date(dateInput);
  const now = new Date();

  if (isSameDay(date, now)) return timeOnly(date);

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) return 'Yesterday';

  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

// "Today" / "Yesterday" / "12 July 2026" divider shown between messages
// from different calendar days, like WhatsApp/iMessage.
export function formatDateDivider(dateInput) {
  const date = new Date(dateInput);
  const now = new Date();

  if (isSameDay(date, now)) return 'Today';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) return 'Yesterday';

  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

// Full "12 July 2026, 3:45 PM" — used in the hover tooltip for clustered messages.
export function formatFullTimestamp(dateInput) {
  const date = new Date(dateInput);
  return `${date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}, ${timeOnly(date)}`;
}

const TEN_MINUTES_MS = 10 * 60 * 1000;

/**
 * WhatsApp-style rule: the timestamp is printed (always visible) on a
 * message when it's the first message of the conversation, the first of a
 * new calendar day, or when 10+ minutes have passed since the previous
 * message. Otherwise it's only revealed on hover.
 */
export function shouldPrintTimestamp(currentDate, previousDate) {
  if (!previousDate) return true;
  const curr = new Date(currentDate);
  const prev = new Date(previousDate);
  if (!isSameDay(curr, prev)) return true;
  return curr.getTime() - prev.getTime() >= TEN_MINUTES_MS;
}

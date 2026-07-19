// Deterministic initials + color generation, per spec section 3.3.

const PALETTE = [
  '#6B7280', // slate
  '#8D7B68', // taupe
  '#6E8B74', // sage
  '#7A6C8F', // muted plum
  '#5D8AA8', // steel blue
  '#B08968', // clay
  '#5C7A5C', // olive green
  '#8F6B6B', // dusty rose
  '#6B7A8F', // slate blue
  '#9C8B5E', // muted gold
];

const GROUP_COLOR = '#4B5563'; // fixed neutral for groups, per spec 3.3

/**
 * Derive initials from a full name.
 * "Ali Basit" -> "AB"
 * "Madonna" -> "MA"
 */
function getInitials(fullName = '') {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * Group initials: first two letters of the group name.
 */
function getGroupInitials(name = '') {
  const trimmed = name.trim();
  if (!trimmed) return 'GR';
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return trimmed.slice(0, 2).toUpperCase();
}

/**
 * Simple deterministic string hash -> index into palette.
 */
function hashString(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; // 32-bit int
  }
  return Math.abs(hash);
}

function getAvatarColor(username = '') {
  const idx = hashString(username) % PALETTE.length;
  return PALETTE[idx];
}

module.exports = {
  PALETTE,
  GROUP_COLOR,
  getInitials,
  getGroupInitials,
  getAvatarColor,
};

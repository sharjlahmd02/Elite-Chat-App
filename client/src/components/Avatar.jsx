// Circular initials avatar, per spec 3.3. Used for users and groups.
// Groups get a distinct ring style so they're visually distinguishable
// from individuals, per spec.

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
};

export default function Avatar({
  initials = '?',
  color = '#6B7280',
  size = 'md',
  isGroup = false,
  online,
  className = '',
}) {
  return (
    <div className={`relative inline-flex flex-shrink-0 ${className}`}>
      <div
        className={`flex items-center justify-center rounded-full font-semibold text-white select-none ${SIZES[size]} ${
          isGroup ? 'ring-2 ring-offset-2 ring-offset-panel-light dark:ring-offset-panel-dark ring-neutral-300 dark:ring-neutral-600' : ''
        }`}
        style={{ backgroundColor: color }}
      >
        {initials}
      </div>
      {typeof online === 'boolean' && !isGroup && (
        <span
          className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-panel-light dark:border-panel-dark ${
            online ? 'bg-green-500' : 'bg-neutral-400 dark:bg-neutral-600'
          }`}
          aria-label={online ? 'online' : 'offline'}
        />
      )}
    </div>
  );
}

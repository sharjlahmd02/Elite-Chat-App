// Reusable confirmation modal — used for logout, delete-for-everyone, etc.

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4 animate-overlay-in"
      onClick={onCancel}
    >
      <div
        className="card w-full max-w-sm p-6 text-center shadow-xl animate-sheet-in"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold">{title}</h2>
        {message && (
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">{message}</p>
        )}
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 rounded-md px-4 py-2.5 text-sm font-medium text-white transition-colors min-h-[44px] ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-accent hover:bg-accent-hover'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

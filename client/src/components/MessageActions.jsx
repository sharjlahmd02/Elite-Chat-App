import { useEffect, useRef, useState } from 'react';

export default function MessageActions({ isOwn, canEdit, onEdit, onDeleteForMe, onDeleteForEveryone }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-label="Message actions"
        className={`flex h-7 w-7 items-center justify-center rounded-full opacity-60 transition-opacity hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 ${
          open ? '!opacity-100' : ''
        } ${isOwn ? 'text-white/80 hover:bg-white/15' : 'text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-700'}`}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="5" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="12" cy="19" r="1.8" />
        </svg>
      </button>

      {open && (
        <div
          className={`absolute z-20 mt-1 w-44 overflow-hidden rounded-md border border-border-light dark:border-border-dark bg-panel-light dark:bg-panel-dark shadow-lg ${
            isOwn ? 'right-0' : 'left-0'
          }`}
        >
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onEdit();
              }}
              className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              Edit
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDeleteForMe();
            }}
            className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            Delete for me
          </button>
          {isOwn && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onDeleteForEveryone();
              }}
              className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              Delete for everyone
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import Avatar from './Avatar';
import * as api from '../api';

export default function NewChatModal({ onClose, onSelectUser }) {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listApprovedUsers().then(({ data }) => {
      setUsers(data.users);
      setLoading(false);
    });
  }, []);

  const filtered = users.filter(
    (u) =>
      u.fullName.toLowerCase().includes(query.toLowerCase()) ||
      u.username.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4 animate-overlay-in">
      <div className="card flex h-[85vh] sm:h-[70vh] w-full sm:max-w-md flex-col rounded-t-2xl sm:rounded-lg overflow-hidden shadow-2xl animate-sheet-in">
        <div className="flex items-center justify-between border-b border-border-light dark:border-border-dark px-4 py-3">
          <h2 className="text-base font-semibold">New chat</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="border-b border-border-light dark:border-border-dark p-3">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contacts"
            className="input-field"
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex justify-center py-8">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            </div>
          )}
          {!loading && filtered.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-neutral-400">No users found.</p>
          )}
          {filtered.map((u) => (
            <button
              key={u._id}
              type="button"
              onClick={() => onSelectUser(u)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900"
            >
              <Avatar initials={u.avatarInitials} color={u.avatarColor} online={u.isOnline} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{u.fullName}</p>
                <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">@{u.username}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

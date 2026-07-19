import { useMemo, useState } from 'react';
import Avatar from './Avatar';
import Logo from './Logo';
import { formatChatListTime } from '../utils/formatTime';

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="h-10 w-10 flex-shrink-0 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3 w-2/5 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-2.5 w-3/5 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      </div>
    </div>
  );
}

export default function ChatList({
  conversations,
  contacts = [],
  activeId,
  loading = false,
  onSelect,
  onSelectContact,
  onNewChat,
}) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();

  const filteredConversations = useMemo(() => {
    if (!query) return conversations;
    return conversations.filter((c) => c.title?.toLowerCase().includes(query));
  }, [conversations, query]);

  // When searching, also surface approved contacts who don't have an
  // existing conversation yet — tapping one starts a fresh chat.
  const matchingNewContacts = useMemo(() => {
    if (!query) return [];
    const existingUserIds = new Set(
      conversations.filter((c) => c.kind === 'dm').map((c) => String(c.otherUserId))
    );
    return contacts.filter(
      (u) =>
        !existingUserIds.has(String(u._id)) &&
        (u.fullName.toLowerCase().includes(query) || u.username.toLowerCase().includes(query))
    );
  }, [contacts, conversations, query]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2.5">
          <Logo size="sm" />
          <h1 className="text-lg font-semibold tracking-tight">Elite</h1>
        </div>
        <button
          type="button"
          onClick={onNewChat}
          aria-label="New chat"
          className="flex h-10 w-10 items-center justify-center rounded-full text-accent transition-colors hover:bg-neutral-100 active:scale-95 dark:hover:bg-neutral-800"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>

      <div className="px-3 pb-3">
        <div className="relative">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats or contacts"
            className="w-full rounded-full border-0 bg-neutral-100 dark:bg-neutral-800/70 py-2.5 pl-9 pr-9 text-[15px] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent/40 min-h-[42px]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-neutral-300 text-white hover:bg-neutral-400 dark:bg-neutral-600 dark:hover:bg-neutral-500"
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div>
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        )}

        {!loading && filteredConversations.length === 0 && matchingNewContacts.length === 0 && (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-neutral-400">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">
              {query ? 'No matches found' : 'No conversations yet'}
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              {query ? 'Try a different name or username.' : 'Start a new chat to get going.'}
            </p>
          </div>
        )}

        {!loading &&
          filteredConversations.map((c) => {
            const isActive = String(c.id) === String(activeId);
            const hasUnread = c.unreadCount > 0;
            const preview = c.lastMessage?.deletedForEveryone
              ? 'This message was deleted'
              : c.lastMessage?.type === 'image'
              ? '📷 Photo'
              : c.lastMessage?.type === 'voice'
              ? '🎤 Voice message'
              : c.lastMessage?.text || 'No messages yet';

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelect(c)}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                  isActive
                    ? 'bg-neutral-100 dark:bg-neutral-800'
                    : 'hover:bg-neutral-50 dark:hover:bg-neutral-900'
                }`}
              >
                <Avatar
                  initials={c.avatarInitials}
                  color={c.avatarColor}
                  isGroup={c.kind === 'group'}
                  online={c.kind === 'dm' ? c.isOnline : undefined}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`truncate text-[15px] ${
                        hasUnread ? 'font-semibold text-neutral-900 dark:text-white' : 'font-medium'
                      }`}
                    >
                      {c.title}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-[13px] ${
                        hasUnread
                          ? 'font-medium text-neutral-700 dark:text-neutral-300'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {preview}
                    </p>
                    <div className="flex flex-shrink-0 flex-col items-end gap-1">
                      {c.lastMessage && (
                        <span
                          className={`text-[11px] ${
                            hasUnread ? 'font-medium text-accent' : 'text-neutral-400'
                          }`}
                        >
                          {formatChatListTime(c.lastMessage.createdAt)}
                        </span>
                      )}
                      {hasUnread && (
                        <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1.5 text-[10px] font-semibold text-white">
                          {c.unreadCount > 99 ? '99+' : c.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}

        {!loading && matchingNewContacts.length > 0 && (
          <>
            <p className="px-4 pb-1 pt-3 text-xs font-medium uppercase tracking-wide text-neutral-400">
              Contacts
            </p>
            {matchingNewContacts.map((u) => (
              <button
                key={u._id}
                type="button"
                onClick={() => onSelectContact(u)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                <Avatar initials={u.avatarInitials} color={u.avatarColor} online={u.isOnline} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{u.fullName}</p>
                  <p className="truncate text-[13px] text-neutral-500 dark:text-neutral-400">
                    @{u.username}
                  </p>
                </div>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

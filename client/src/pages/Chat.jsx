import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ChatList from '../components/ChatList';
import ChatWindow from '../components/ChatWindow';
import NewChatModal from '../components/NewChatModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Avatar from '../components/Avatar';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import NotificationBell from '../components/NotificationBell';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import * as api from '../api';

export default function Chat() {
  const { user, doLogout } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [presenceMap, setPresenceMap] = useState({}); // userId -> { isOnline, lastSeen }
  const [loading, setLoading] = useState(true);

  const refreshConversations = useCallback(async () => {
    const { data } = await api.listConversations();
    setConversations(data.conversations);
    setLoading(false);
  }, []);

  const refreshContacts = useCallback(async () => {
    const { data } = await api.listApprovedUsers();
    setContacts(data.users);
  }, []);

  useEffect(() => {
    refreshConversations();
    refreshContacts();
  }, [refreshConversations, refreshContacts]);

  // Deep-link support: opening a notification (or any /chat?conversation=..
  // or /chat?group=.. link) jumps straight to that thread.
  useEffect(() => {
    if (loading || conversations.length === 0) return;
    const convoId = searchParams.get('conversation');
    const groupId = searchParams.get('group');
    if (!convoId && !groupId) return;

    const targetId = convoId || groupId;
    const target = conversations.find((c) => String(c.id) === targetId);
    if (target) setActiveConversation(target);

    setSearchParams({}, { replace: true });
  }, [loading, conversations, searchParams, setSearchParams]);

  // Live presence updates
  useEffect(() => {
    if (!socket) return;
    const handlePresence = ({ userId, isOnline, lastSeen }) => {
      setPresenceMap((prev) => ({ ...prev, [userId]: { isOnline, lastSeen } }));
    };
    socket.on('presence:update', handlePresence);
    return () => socket.off('presence:update', handlePresence);
  }, [socket]);

  // Refresh chat list preview whenever a new/edited/deleted message arrives anywhere
  useEffect(() => {
    if (!socket) return;
    const refresh = () => refreshConversations();
    socket.on('message:receive', refresh);
    socket.on('message:edited', refresh);
    socket.on('message:deleted', refresh);
    socket.on('group:created', refresh);
    return () => {
      socket.off('message:receive', refresh);
      socket.off('message:edited', refresh);
      socket.off('message:deleted', refresh);
      socket.off('group:created', refresh);
    };
  }, [socket, refreshConversations]);

  const handleSelectConversation = (c) => {
    setActiveConversation(c);
    if (c.unreadCount > 0) {
      setConversations((prev) =>
        prev.map((conv) => (String(conv.id) === String(c.id) ? { ...conv, unreadCount: 0 } : conv))
      );
    }
  };

  const handleSelectNewUser = async (u) => {
    const { data } = await api.startConversation(u._id);
    setShowNewChat(false);
    await refreshConversations();
    setActiveConversation({
      kind: 'dm',
      id: data.conversation._id,
      title: u.fullName,
      avatarInitials: u.avatarInitials,
      avatarColor: u.avatarColor,
      isOnline: u.isOnline,
      lastSeen: u.lastSeen,
      otherUserId: u._id,
    });
  };

  const handleLogoutConfirmed = () => {
    setShowLogoutConfirm(false);
    doLogout();
    navigate('/login');
  };

  const activePresence = activeConversation?.otherUserId
    ? presenceMap[activeConversation.otherUserId]
    : undefined;

  return (
    <div className="flex h-screen overflow-hidden bg-surface dark:bg-surface-dark">
      {/* Sidebar: chat list — hidden on mobile when a conversation is active */}
      <div
        className={`w-full flex-col border-r border-border-light dark:border-border-dark md:flex md:w-[360px] md:flex-shrink-0 ${
          activeConversation ? 'hidden' : 'flex'
        }`}
      >
        <ChatList
          conversations={conversations.map((c) => {
            if (c.kind === 'dm' && presenceMap[c.otherUserId]) {
              return { ...c, ...presenceMap[c.otherUserId] };
            }
            return c;
          })}
          contacts={contacts}
          activeId={activeConversation?.id}
          loading={loading}
          onSelect={handleSelectConversation}
          onSelectContact={handleSelectNewUser}
          onNewChat={() => setShowNewChat(true)}
        />

        <div className="flex items-center justify-between border-t border-border-light dark:border-border-dark px-4 py-3">
          <button
            type="button"
            onClick={() => user.role === 'admin' && navigate('/admin')}
            className="flex min-w-0 items-center gap-2.5 text-left"
            disabled={user.role !== 'admin'}
          >
            <Avatar initials={user.avatarInitials} color={user.avatarColor} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.fullName}</p>
              {user.role === 'admin' && (
                <p className="text-xs text-accent">Admin panel →</p>
              )}
            </div>
          </button>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              aria-label="Log out"
              className="flex h-11 w-11 items-center justify-center rounded-md text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Main panel: active conversation */}
      <div className={`flex-1 flex-col md:flex ${activeConversation ? 'flex' : 'hidden'}`}>
        {activeConversation ? (
          <ChatWindow
            conversation={activeConversation}
            onBack={() => setActiveConversation(null)}
            presenceOverride={activePresence}
            onRead={refreshConversations}
          />
        ) : (
          <div className="hidden h-full flex-col items-center justify-center gap-3 md:flex">
            <div className="opacity-30">
              <Logo size="xl" />
            </div>
            <p className="text-sm text-neutral-400">Select a conversation to start chatting</p>
          </div>
        )}
      </div>

      {showNewChat && (
        <NewChatModal onClose={() => setShowNewChat(false)} onSelectUser={handleSelectNewUser} />
      )}

      {showLogoutConfirm && (
        <ConfirmDialog
          title="Log out of Elite?"
          message="You'll need to sign in again to access your conversations."
          confirmLabel="Log out"
          danger
          onConfirm={handleLogoutConfirmed}
          onCancel={() => setShowLogoutConfirm(false)}
        />
      )}
    </div>
  );
}

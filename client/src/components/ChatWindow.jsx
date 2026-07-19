import { useEffect, useRef, useState, useCallback } from 'react';
import Avatar from './Avatar';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import { formatLastSeen, formatDateDivider, shouldPrintTimestamp, isSameDay } from '../utils/formatTime';
import * as api from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';

export default function ChatWindow({ conversation, onBack, presenceOverride, onRead }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const showToast = useToast();
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [typingUser, setTypingUser] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const scrollRef = useRef(null);
  const bottomRef = useRef(null);
  const prevScrollHeight = useRef(0);

  const isGroup = conversation.kind === 'group';

  const markAsRead = useCallback(() => {
    if (!socket) return;
    socket.emit(
      'conversation:read',
      isGroup ? { groupId: conversation.id } : { conversationId: conversation.id },
      (ack) => {
        if (ack?.ok) onRead?.();
      }
    );
  }, [socket, conversation.id, isGroup, onRead]);

  const loadMessages = useCallback(
    async (pageNum) => {
      const { data } = await api.getMessages(conversation.id, {
        type: isGroup ? 'group' : 'dm',
        page: pageNum,
      });
      return data;
    },
    [conversation.id, isGroup]
  );

  // Initial load + reset on conversation switch
  useEffect(() => {
    setMessages([]);
    setPage(1);
    setHasMore(true);
    setLoading(true);
    setEditingMessage(null);

    loadMessages(1).then((data) => {
      setMessages(data.messages);
      setHasMore(data.messages.length === data.pageSize);
      setLoading(false);
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'auto' });
      });
      markAsRead();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id, loadMessages]);

  // Live incoming / edited / deleted messages
  useEffect(() => {
    if (!socket) return;

    const belongsHere = (msg) =>
      isGroup ? String(msg.group) === String(conversation.id) : String(msg.conversation) === String(conversation.id);

    const handleReceive = (msg) => {
      if (!belongsHere(msg)) return;
      setMessages((prev) => [...prev, msg]);
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }));
      if (String(msg.sender?._id || msg.sender) !== String(user.id)) {
        markAsRead();
      }
    };

    const handleEdited = (msg) => {
      if (!belongsHere(msg)) return;
      setMessages((prev) => prev.map((m) => (m._id === msg._id ? msg : m)));
    };

    const handleDeleted = ({ messageId, mode }) => {
      setMessages((prev) => {
        if (mode === 'everyone') {
          return prev.map((m) =>
            m._id === messageId ? { ...m, deletedForEveryone: true, text: undefined, imageUrl: undefined, audioUrl: undefined } : m
          );
        }
        // "me" — just remove it from this view
        return prev.filter((m) => m._id !== messageId);
      });
    };

    const handleTypingStart = ({ userId, conversationId, groupId }) => {
      const match = isGroup ? groupId === conversation.id : conversationId === conversation.id;
      if (match && userId !== user.id) setTypingUser(userId);
    };
    const handleTypingStop = ({ conversationId, groupId }) => {
      const match = isGroup ? groupId === conversation.id : conversationId === conversation.id;
      if (match) setTypingUser(null);
    };

    socket.on('message:receive', handleReceive);
    socket.on('message:edited', handleEdited);
    socket.on('message:deleted', handleDeleted);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);

    return () => {
      socket.off('message:receive', handleReceive);
      socket.off('message:edited', handleEdited);
      socket.off('message:deleted', handleDeleted);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
    };
  }, [socket, conversation.id, isGroup, user.id, markAsRead]);

  const loadOlder = async () => {
    if (!hasMore || loading) return;
    const container = scrollRef.current;
    prevScrollHeight.current = container?.scrollHeight || 0;

    const nextPage = page + 1;
    const data = await loadMessages(nextPage);
    setMessages((prev) => [...data.messages, ...prev]);
    setPage(nextPage);
    setHasMore(data.messages.length === data.pageSize);

    requestAnimationFrame(() => {
      if (container) {
        container.scrollTop = container.scrollHeight - prevScrollHeight.current;
      }
    });
  };

  const handleScroll = (e) => {
    if (e.target.scrollTop < 80) loadOlder();
  };

  const sendViaSocket = (payload) => {
    if (!socket) return;
    socket.emit(
      'message:send',
      {
        ...(isGroup ? { groupId: conversation.id } : { conversationId: conversation.id }),
        ...payload,
      },
      (ack) => {
        if (!ack?.ok) {
          console.error('Send failed:', ack?.error);
          showToast(ack?.error || 'Failed to send message. Please try again.');
        }
      }
    );
  };

  const handleSendText = (text) => sendViaSocket({ type: 'text', text });
  const handleSendImage = (imageUrl) => sendViaSocket({ type: 'image', imageUrl });
  const handleSendVoice = (audioUrl, audioDuration) =>
    sendViaSocket({ type: 'voice', audioUrl, audioDuration });

  const handleTypingStart = () => {
    socket?.emit('typing:start', isGroup ? { groupId: conversation.id } : { conversationId: conversation.id });
  };
  const handleTypingStop = () => {
    socket?.emit('typing:stop', isGroup ? { groupId: conversation.id } : { conversationId: conversation.id });
  };

  // --- Edit / delete ---
  const handleStartEdit = (message) => setEditingMessage(message);
  const handleCancelEdit = () => setEditingMessage(null);

  const handleSaveEdit = (messageId, text) => {
    socket?.emit('message:edit', { messageId, text }, (ack) => {
      if (!ack?.ok) showToast(ack?.error || 'Failed to edit message');
    });
    setEditingMessage(null);
  };

  const handleDeleteForMe = (message) => {
    socket?.emit('message:delete', { messageId: message._id, mode: 'me' }, (ack) => {
      if (!ack?.ok) showToast(ack?.error || 'Failed to delete message');
    });
  };

  const handleDeleteForEveryone = (message) => {
    socket?.emit('message:delete', { messageId: message._id, mode: 'everyone' }, (ack) => {
      if (!ack?.ok) showToast(ack?.error || 'Failed to delete message');
    });
  };

  const online = presenceOverride?.isOnline ?? conversation.isOnline;
  const lastSeen = presenceOverride?.lastSeen ?? conversation.lastSeen;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border-light dark:border-border-dark px-4 py-3">
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 md:hidden"
          aria-label="Back"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <Avatar
          initials={conversation.avatarInitials}
          color={conversation.avatarColor}
          isGroup={isGroup}
          online={!isGroup ? online : undefined}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{conversation.title}</p>
          <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
            {isGroup
              ? `${conversation.memberCount || ''} members`
              : typingUser
              ? 'typing…'
              : online
              ? 'online'
              : formatLastSeen(lastSeen)}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 space-y-1 overflow-y-auto py-4">
        {loading && (
          <div className="flex justify-center py-6">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          </div>
        )}
        {!loading &&
          messages.map((m, idx) => {
            const prev = messages[idx - 1];
            const showDateDivider = !prev || !isSameDay(new Date(m.createdAt), new Date(prev.createdAt));
            const printTimestamp = showDateDivider || shouldPrintTimestamp(m.createdAt, prev?.createdAt);

            return (
              <div key={m._id} className="animate-message-in">
                {showDateDivider && (
                  <div className="my-3 flex justify-center">
                    <span className="rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {formatDateDivider(m.createdAt)}
                    </span>
                  </div>
                )}
                <MessageBubble
                  message={m}
                  isOwn={String(m.sender?._id || m.sender) === String(user.id)}
                  showSenderName={isGroup && String(m.sender?._id || m.sender) !== String(prev?.sender?._id)}
                  printTimestamp={printTimestamp}
                  onImageClick={setLightboxUrl}
                  onEdit={handleStartEdit}
                  onDeleteForMe={handleDeleteForMe}
                  onDeleteForEveryone={handleDeleteForEveryone}
                />
              </div>
            );
          })}
        <div ref={bottomRef} />
      </div>

      <MessageInput
        onSendText={handleSendText}
        onSendVoice={handleSendVoice}
        onSendImage={handleSendImage}
        onTypingStart={handleTypingStart}
        onTypingStop={handleTypingStop}
        editingMessage={editingMessage}
        onSaveEdit={handleSaveEdit}
        onCancelEdit={handleCancelEdit}
      />

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <img src={lightboxUrl} alt="Full size attachment" className="max-h-full max-w-full rounded-lg object-contain" />
        </div>
      )}
    </div>
  );
}

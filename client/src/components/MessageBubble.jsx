import { useState } from 'react';
import { formatMessageTime, formatFullTimestamp } from '../utils/formatTime';
import AudioPlayer from './AudioPlayer';
import MessageActions from './MessageActions';
import ConfirmDialog from './ConfirmDialog';

export default function MessageBubble({
  message,
  isOwn,
  showSenderName,
  printTimestamp,
  onImageClick,
  onEdit,
  onDeleteForMe,
  onDeleteForEveryone,
}) {
  const [confirmEveryone, setConfirmEveryone] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isDeleted = message.deletedForEveryone;
  const canEdit = isOwn && message.type === 'text' && !isDeleted;
  const showTimestamp = printTimestamp || revealed;

  const toggleReveal = () => {
    if (!printTimestamp) setRevealed((r) => !r);
  };

  return (
    <div className={`group flex ${isOwn ? 'justify-end' : 'justify-start'} px-2`}>
      <div className={`max-w-[75%] sm:max-w-[60%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
        {showSenderName && !isOwn && (
          <span className="mb-1 ml-3 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {message.sender?.fullName}
          </span>
        )}

        <div className={`flex items-center gap-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
          <div
            onClick={toggleReveal}
            title={showTimestamp ? undefined : formatFullTimestamp(message.createdAt)}
            className={`cursor-pointer rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words shadow-sm ${
              isDeleted
                ? 'italic text-neutral-400 dark:text-neutral-500 border border-dashed border-neutral-300 dark:border-neutral-600 bg-transparent shadow-none'
                : isOwn
                ? 'bg-bubble-sent text-white rounded-br-sm'
                : 'bg-bubble-received dark:bg-bubble-receivedDark text-neutral-900 dark:text-neutral-100 rounded-bl-sm'
            }`}
          >
            {isDeleted && (
              <p className="flex items-center gap-1.5">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="4" y="7" width="16" height="14" rx="2" />
                  <path d="M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3M9 11v6M15 11v6" />
                </svg>
                This message was deleted
              </p>
            )}

            {!isDeleted && message.type === 'text' && (
              <p className="whitespace-pre-wrap">
                {message.text}
                {message.edited && (
                  <span
                    className={`ml-1.5 text-[10px] italic ${
                      isOwn ? 'text-white/70' : 'text-neutral-400'
                    }`}
                  >
                    (edited)
                  </span>
                )}
              </p>
            )}

            {!isDeleted && message.type === 'image' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onImageClick?.(message.imageUrl);
                }}
                className="block overflow-hidden rounded-lg"
              >
                <img
                  src={message.imageUrl}
                  alt="Shared attachment"
                  className="max-h-64 w-full object-cover"
                  loading="lazy"
                />
              </button>
            )}

            {!isDeleted && message.type === 'voice' && (
              <div onClick={(e) => e.stopPropagation()}>
                <AudioPlayer src={message.audioUrl} isOwn={isOwn} />
              </div>
            )}
          </div>

          {!isDeleted && (
            <MessageActions
              isOwn={isOwn}
              canEdit={canEdit}
              onEdit={() => onEdit?.(message)}
              onDeleteForMe={() => onDeleteForMe?.(message)}
              onDeleteForEveryone={() => setConfirmEveryone(true)}
            />
          )}
        </div>

        <span
          className={`mt-1 text-[11px] text-neutral-400 dark:text-neutral-500 transition-opacity ${
            isOwn ? 'mr-1 self-end' : 'ml-1 self-start'
          } ${showTimestamp ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
        >
          {formatMessageTime(message.createdAt)}
        </span>
      </div>

      {confirmEveryone && (
        <ConfirmDialog
          title="Delete this message for everyone?"
          message="This can't be undone. Other participants will see that the message was deleted."
          confirmLabel="Delete for everyone"
          danger
          onConfirm={() => {
            setConfirmEveryone(false);
            onDeleteForEveryone?.(message);
          }}
          onCancel={() => setConfirmEveryone(false)}
        />
      )}
    </div>
  );
}

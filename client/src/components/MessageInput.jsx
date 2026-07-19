import { useEffect, useRef, useState } from 'react';
import * as api from '../api';
import { useToast } from '../context/ToastContext';

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function formatTimer(seconds) {
  const m = Math.floor(seconds / 60);
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// Simple deterministic pseudo-waveform so bars don't all pulse in lockstep.
const WAVE_HEIGHTS = [40, 70, 100, 60, 90, 50, 80, 45, 65, 95];

export default function MessageInput({
  onSendText,
  onSendVoice,
  onSendImage,
  onTypingStart,
  onTypingStop,
  editingMessage,
  onSaveEdit,
  onCancelEdit,
}) {
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const fileInputRef = useRef(null);
  const typingTimeout = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const textareaRef = useRef(null);

  const isEditing = Boolean(editingMessage);
  const showToast = useToast();

  // Populate the input when entering edit mode.
  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.text || '');
      textareaRef.current?.focus();
    } else {
      setText('');
    }
  }, [editingMessage]);

  const handleTextChange = (e) => {
    setText(e.target.value);
    if (!isEditing) {
      onTypingStart?.();
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => onTypingStop?.(), 1500);
    }
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (isEditing) {
      onSaveEdit(editingMessage._id, trimmed);
    } else {
      onSendText(trimmed);
      onTypingStop?.();
    }
    setText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Escape' && isEditing) {
      onCancelEdit();
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('Unsupported image type. Allowed: jpg, png, webp, gif.');
      return;
    }
    if (file.size > MAX_SIZE) {
      showToast('Image exceeds the 10MB limit.');
      return;
    }

    setUploading(true);
    setProgress(0);
    try {
      const { data } = await api.uploadImage(file, (evt) => {
        setProgress(Math.round((evt.loaded * 100) / evt.total));
      });
      onSendImage(data.url);
    } catch (err) {
      showToast(err.response?.data?.message || 'Image upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  // --- Voice recording ---
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.start();
      mediaRecorderRef.current = { recorder, stream };
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch (err) {
      showToast('Microphone access is required to send a voice message.');
    }
  };

  const stopRecording = (send) => {
    const ref = mediaRecorderRef.current;
    if (!ref) return;
    const { recorder, stream } = ref;

    clearInterval(recordTimerRef.current);
    const finalSeconds = recordSeconds;

    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      setRecording(false);
      setRecordSeconds(0);
      mediaRecorderRef.current = null;

      if (!send || finalSeconds < 1) return;

      const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
      const ext = blob.type.includes('webm') ? 'webm' : blob.type.includes('ogg') ? 'ogg' : 'm4a';
      const file = new File([blob], `voice-message.${ext}`, { type: blob.type });

      setUploading(true);
      setProgress(0);
      try {
        const { data } = await api.uploadAudio(file, (evt) => {
          setProgress(Math.round((evt.loaded * 100) / evt.total));
        });
        onSendVoice(data.url, finalSeconds);
      } catch (err) {
        showToast(err.response?.data?.message || 'Voice message upload failed.');
      } finally {
        setUploading(false);
        setProgress(0);
      }
    };

    recorder.stop();
  };

  useEffect(() => () => clearInterval(recordTimerRef.current), []);

  // Shared wrapper: sticky + explicit safe-area padding as a fallback in case
  // the `safe-bottom` utility class isn't fully covering notch/gesture-bar phones.
  const wrapperClass =
    'sticky bottom-0 left-0 right-0 z-20 w-full safe-bottom border-t border-border-light dark:border-border-dark bg-panel-light dark:bg-panel-dark';
  const wrapperStyle = { paddingBottom: 'env(safe-area-inset-bottom, 0px)' };

  if (recording) {
    return (
      <div className={wrapperClass} style={wrapperStyle}>
        <div className="flex w-full min-w-0 items-center gap-2 px-3 py-3 sm:gap-3 sm:px-4">
          <button
            type="button"
            onClick={() => stopRecording(false)}
            aria-label="Cancel recording"
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-red-500 hover:bg-red-50 active:bg-red-100 dark:hover:bg-red-950/30"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full bg-red-50 px-3 py-2 dark:bg-red-950/20">
            <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
            </span>

            <span className="flex-shrink-0 whitespace-nowrap text-sm font-medium tabular-nums text-neutral-700 dark:text-neutral-200">
              {formatTimer(recordSeconds)}
            </span>

            {/* Waveform, hidden on very narrow screens so it never crowds the buttons */}
            <div className="hidden min-w-0 flex-1 items-center gap-[3px] overflow-hidden xs:flex">
              {WAVE_HEIGHTS.map((h, i) => (
                <span
                  key={i}
                  className="w-[3px] flex-shrink-0 rounded-full bg-red-400/70 dark:bg-red-400/60"
                  style={{
                    height: `${Math.max(20, h * 0.3)}%`,
                    animation: `voice-wave 1s ease-in-out ${i * 0.08}s infinite alternate`,
                  }}
                />
              ))}
            </div>

            <span className="ml-auto flex-shrink-0 truncate text-xs text-neutral-500 dark:text-neutral-400">
              Recording
            </span>
          </div>

          <button
            type="button"
            onClick={() => stopRecording(true)}
            aria-label="Send voice message"
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover active:scale-95"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" />
            </svg>
          </button>
        </div>

        <style>{`
          @keyframes voice-wave {
            from { transform: scaleY(0.4); }
            to { transform: scaleY(1); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className={wrapperClass} style={wrapperStyle}>
      {isEditing && (
        <div className="flex items-center justify-between border-b border-border-light dark:border-border-dark bg-neutral-50 dark:bg-neutral-900 px-4 py-2">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
              <path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Editing message
          </div>
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
          >
            Cancel
          </button>
        </div>
      )}

      <div className="flex w-full min-w-0 items-end gap-2 px-3 py-3">
        {!isEditing && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            aria-label="Attach image"
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
          >
            {uploading ? (
              <span className="text-xs font-medium tabular-nums">{progress}%</span>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
              </svg>
            )}
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleFileSelect}
        />

        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          placeholder={isEditing ? 'Edit message' : 'Type a message'}
          className="input-field max-h-32 min-w-0 flex-1 resize-none py-2.5"
        />

        {text.trim() ? (
          <button
            type="button"
            onClick={handleSend}
            aria-label={isEditing ? 'Save edit' : 'Send message'}
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover active:scale-95"
          >
            {isEditing ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" />
              </svg>
            )}
          </button>
        ) : (
          !isEditing && (
            <button
              type="button"
              onClick={startRecording}
              disabled={uploading}
              aria-label="Record voice message"
              className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-accent text-white disabled:opacity-40 transition-colors hover:bg-accent-hover active:scale-95"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" />
              </svg>
            </button>
          )
        )}
      </div>
    </div>
  );
}
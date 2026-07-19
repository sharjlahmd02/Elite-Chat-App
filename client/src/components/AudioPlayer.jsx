import { useEffect, useRef, useState } from 'react';

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
}

export default function AudioPlayer({ src, isOwn }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onLoaded = () => setDuration(audio.duration || 0);
    const onTime = () => setCurrentTime(audio.currentTime);
    const onEnd = () => {
      setPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnd);
    return () => {
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnd);
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play();
      setPlaying(true);
    }
  };

  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const ratio = Number(e.target.value) / 100;
    audio.currentTime = ratio * duration;
    setCurrentTime(audio.currentTime);
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;
  const iconColor = isOwn ? 'text-white' : 'text-neutral-700 dark:text-neutral-200';
  const trackColor = isOwn ? 'bg-white/30' : 'bg-neutral-300 dark:bg-neutral-600';

  return (
    <div className="flex w-56 items-center gap-2.5 sm:w-64">
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${iconColor} ${
          isOwn ? 'bg-white/15' : 'bg-neutral-200 dark:bg-neutral-700'
        }`}
      >
        {playing ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="5" width="4" height="14" />
            <rect x="14" y="5" width="4" height="14" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      <div className="flex-1">
        <input
          type="range"
          min={0}
          max={100}
          value={progress}
          onChange={handleSeek}
          className={`h-1 w-full cursor-pointer appearance-none rounded-full ${trackColor}`}
          style={{
            background: `linear-gradient(to right, ${isOwn ? '#ffffff' : '#3f6f5e'} ${progress}%, transparent ${progress}%)`,
          }}
        />
      </div>

      <span className={`w-9 flex-shrink-0 text-right text-[11px] tabular-nums ${iconColor} opacity-80`}>
        {formatDuration(playing || currentTime ? currentTime : duration)}
      </span>
    </div>
  );
}

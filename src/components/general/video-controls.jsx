import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Volume2, VolumeX, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// Small translucent icon buttons shared by the video players (phone showcase
// on nightlife, featured player on event & corporate). Kept subtle so they
// don't compete with the footage; they brighten on hover/focus.
const iconButtonClass =
  'relative flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/25 text-white/75 backdrop-blur-sm cursor-pointer transition-colors duration-300 hover:bg-black/45 hover:text-white focus-visible:bg-black/45 focus-visible:text-white';

/** Sound toggle. A faint pulse while muted hints there's audio to turn on. */
export function SoundButton({ soundOn, onToggle }) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={soundOn}
      aria-label={
        soundOn
          ? t('portfolio.video.showcase.soundOff', 'Mute sound')
          : t('portfolio.video.showcase.soundOn', 'Turn sound on')
      }
      className={iconButtonClass}
    >
      {!soundOn ? (
        <span aria-hidden="true" className="absolute inset-0 rounded-full bg-white/40 animate-ping opacity-20" />
      ) : null}
      {soundOn ? (
        <Volume2 className="relative h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <VolumeX className="relative h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}

/** Opens the fullscreen viewer. Same look as SoundButton, without the pulse. */
export function FullscreenButton({ onClick }) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('portfolio.video.showcase.fullscreen', 'Watch fullscreen')}
      className={iconButtonClass}
    >
      <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}

/**
 * Full-viewport viewer (portaled to <body>, promoted to the browser's real
 * fullscreen where allowed) playing the active clip with sound and native
 * controls, with all clips as a picker underneath. Esc closes, arrow keys
 * step through the clips. The parent owns activeIndex, so closing leaves
 * its own player on whichever clip was chosen.
 *
 * items: [{ title, label, poster, video }]
 */
export function VideoViewer({ items, activeIndex, onSelect, onClose, onTimeUpdate, onEnded }) {
  const { t } = useTranslation();
  const viewerRef = useRef(null);
  const videoRef = useRef(null);
  const active = items[activeIndex];

  // Latest handlers for the key listener, so it only subscribes once.
  const latest = useRef({});
  latest.current = { onSelect, onClose, activeIndex, count: items.length };

  useEffect(() => {
    viewerRef.current?.requestFullscreen?.().catch(() => {});

    const onKey = (e) => {
      const { onSelect: select, onClose: close, activeIndex: i, count } = latest.current;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') select((i + 1) % count);
      if (e.key === 'ArrowLeft') select((i - 1 + count) % count);
    };
    // Close when the browser's own fullscreen is exited (e.g. its Esc).
    const onFsChange = () => {
      if (!document.fullscreenElement) latest.current.onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFsChange);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFsChange);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  // Plays with sound (opening it is a click, so browsers allow it); falls
  // back to muted if they still refuse.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });
  }, [activeIndex]);

  return createPortal(
    <div
      ref={viewerRef}
      role="dialog"
      aria-modal="true"
      aria-label={active.title}
      className="fixed inset-0 z-100 flex flex-col bg-black text-white"
    >
      {/* Top bar - what's playing + close */}
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
        <div className="min-w-0">
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#5A7BF0]">
            {active.label}
          </span>
          <p className="truncate text-lg sm:text-xl font-black uppercase tracking-tight">{active.title}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('portfolio.video.showcase.close', 'Close')}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 cursor-pointer transition-colors hover:bg-white/20"
        >
          <X className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
        </button>
      </div>

      {/* Player */}
      <div className="relative min-h-0 flex-1">
        <video
          ref={videoRef}
          key={`viewer-${active.video}`}
          className="absolute inset-0 h-full w-full object-contain"
          poster={active.poster}
          autoPlay
          controls
          playsInline
          onTimeUpdate={onTimeUpdate}
          onEnded={onEnded}
        >
          <source src={active.video} type="video/mp4" />
        </video>
      </div>

      {/* Picker - the same clips */}
      <div className="mx-auto grid w-full max-w-3xl grid-cols-3 gap-2 sm:gap-3 px-4 py-4 sm:px-6 sm:py-5">
        {items.map((item, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => onSelect(index)}
              aria-current={isActive}
              className={`group relative aspect-video overflow-hidden rounded-lg text-left cursor-pointer ring-2 transition ${
                isActive ? 'ring-[#5A7BF0]' : 'ring-transparent hover:ring-white/30'
              }`}
            >
              <img
                src={item.poster}
                alt=""
                className={`absolute inset-0 h-full w-full object-cover transition duration-500 ${
                  isActive ? 'brightness-90' : 'grayscale brightness-50 group-hover:brightness-75'
                }`}
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent" />
              <p className="absolute inset-x-0 bottom-0 truncate p-2 sm:p-3 text-xs sm:text-sm font-black uppercase tracking-tight">
                {item.title}
              </p>
            </button>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}

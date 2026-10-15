import { useEffect, useState } from 'react';

/**
 * Sound only while the reader asked for it AND the player is at least half
 * on screen: re-mutes on scroll-away, unmutes on return. Re-applies when
 * `clipKey` changes, since each clip mounts a fresh <video>. If the browser
 * still refuses unmuted playback, falls back to muted (and switches sound
 * off) rather than leaving the clip frozen. Returns whether it's audible.
 */
export default function useInViewSound({ containerRef, videoRef, soundOn, setSoundOn, clipKey }) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.5 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  const audible = soundOn && inView;
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !audible;
    if (audible) {
      video.play().catch(() => {
        video.muted = true;
        setSoundOn(false);
        video.play().catch(() => {});
      });
    }
  }, [audible, clipKey, videoRef, setSoundOn]);

  return audible;
}

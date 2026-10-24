import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Section from '../general/section.jsx';
import ContactLink from '../general/contact-link.jsx';
import { FullscreenButton, SoundButton, VideoViewer } from '../general/video-controls.jsx';
import useInViewSound from '../../lib/use-in-view-sound.js';
import { assetUrl } from '../../lib/assets.js';
import { imageSrc } from '../../api/page-images.js';

/**
 * VideoPhoneShowcase
 * Fifth pass, renamed from VideoReelsShowcase. The phone is now rotated a
 * full 90° into landscape (a rigid rotation of the whole vertical mockup -
 * status bar, side buttons, home indicator and all - rather than a
 * rebuilt landscape frame), since the footage plays better wide than
 * tall. The outer wrapper is sized to the ROTATED bounding box (old
 * height becomes the new width, old width becomes the new height) with
 * the actual phone frame absolutely centered inside it at its natural
 * portrait size and turned with `rotate-90`, so nothing inside the frame
 * needed repositioning. The queue - previously a sidebar next to the
 * phone - now sits in a 3-up row underneath it, matching the phone's own
 * width, since a landscape frame no longer leaves room beside it.
 * Below sm the phone stands upright instead (a landscape frame would be
 * too short on a phone screen), with the same row of buttons under it.
 *
 * Each clip plays through in full: progress is read from the video's own
 * currentTime/duration, and the next clip starts on `ended` (no timer, no
 * loop), so longer and shorter clips each get exactly their own length.
 *
 * Sound: clips start muted (browsers block unmuted autoplay). A clear
 * "Tap for sound" pill on the screen turns sound on, but audio only plays
 * while the phone is at least half on screen - an IntersectionObserver
 * re-mutes it as soon as the reader scrolls away, and unmutes on return.
 *
 * Fullscreen: an icon on the screen opens the shared VideoViewer
 * (general/video-controls.jsx), which shares activeIndex with the phone.
 *
 * `prtfTitle` picks which portfolio's own video/ folder to source the
 * poster + 3 clips from (each prtf-{title}/video/ carries its own copy).
 */

// Current time as "HH:MM" for the phone's status bar, updated each minute.
const clockTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

function useClock() {
  const [time, setTime] = useState(clockTime);
  useEffect(() => {
    let interval;
    // Tick on the minute boundary, then every minute after that.
    const timeout = setTimeout(() => {
      setTime(clockTime());
      interval = setInterval(() => setTime(clockTime()), 60_000);
    }, 60_000 - (Date.now() % 60_000));
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);
  return time;
}

// `posters` / `videos`: the 3 video covers and clips from the backend, in
// video order; fall back to the files in the portfolio's video/ folder
export default function VideoPhoneShowcase({ prtfTitle = 'night', posters = [], videos = [] }) {
  const { t } = useTranslation();
  const time = useClock();
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const phoneRef = useRef(null);
  const videoRef = useRef(null);

  const videoFile = (name) => assetUrl(`prtf-${prtfTitle}/video/${name}`);

  // The account shown in the phone above each video (editable in the
  // admin; the @ is added here)
  const handle = `@${t('portfolio.video.showcase.handle', 'mirco_photo').replace(/^@/, '').trim() || 'mirco_photo'}`;

  const items = [
    {
      handle,
      title: t('portfolio.video.showcase.i1Title', 'Openingsfuif'),
      label: t('portfolio.video.showcase.i1Label', 'Aftermovie'),
      poster: imageSrc(posters[0], videoFile('aftermovie-cover.jpg')),
      video: imageSrc(videos[0], videoFile('aftermovie.mp4')),
    },
    {
      handle,
      title: t('portfolio.video.showcase.i2Title', 'Galabal'),
      label: t('portfolio.video.showcase.i2Label', 'Aftermovie'),
      poster: imageSrc(posters[1], videoFile('artist-promo-cover.jpg')),
      video: imageSrc(videos[1], videoFile('artist-promo.mp4')),
    },
    {
      handle,
      title: t('portfolio.video.showcase.i3Title', 'Street Soccer'),
      label: t('portfolio.video.showcase.i3Label', 'Aftermovie'),
      poster: imageSrc(posters[2], videoFile('social-cuts-cover.jpg')),
      video: imageSrc(videos[2], videoFile('social-cuts.mp4')),
    },
  ];

  const goTo = (index) => {
    setActiveIndex((index + items.length) % items.length);
    setProgress(0);
  };

  const handleTimeUpdate = (e) => {
    const { currentTime, duration } = e.currentTarget;
    if (duration) setProgress(Math.min((currentTime / duration) * 100, 100));
  };

  // Audible only when the reader asked for sound AND the phone is visible.
  const audible = useInViewSound({
    containerRef: phoneRef,
    videoRef,
    soundOn,
    setSoundOn,
    clipKey: `${activeIndex}-${fullscreen}`,
  });

  const active = items[activeIndex];

  return (
    <Section id="video" bg="" className="text-white relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-10%] top-1/3 h-136 w-136 rounded-full opacity-20 blur-[110px] z-0"
        style={{ background: 'radial-gradient(circle, #5A7BF0 0%, transparent 30%)' }}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Manifesto - left, sticky */}
          <div
            className="lg:col-span-5 mb-6 text-center lg:mb-16 lg:text-left"
            data-aos="fade-right"
            data-aos-duration="600"
          >
            <div className="mb-4 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.45em]">
              <span className="h-px w-8 bg-[#5A7BF0] opacity-50" />
              <p className="text-[#5A7BF0]">
                {t('portfolio.video.showcase.eyebrow', 'Videography')}
              </p>
              <span className="h-px w-8 bg-[#5A7BF0] opacity-50" />
            </div>

            <p className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black uppercase leading-[1.08] tracking-tight">
              {t(
                'portfolio.video.showcase.quote',
                'Our aftermovies of your events.',
              )}
            </p>

            <div className="mt-8 flex items-center justify-center gap-3 lg:justify-start">
              <span className="h-px w-12 bg-[#5A7BF0] opacity-60" />
              <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/40">
                {t('portfolio.video.showcase.sub', 'Three events, three aftermovies')}
              </span>
              <span className="h-px w-12 bg-[#5A7BF0] opacity-60 lg:hidden" />
            </div>

            {/* Desktop: CTA under the copy; below lg it moves under the video buttons */}
            <div className="mt-8 hidden lg:block">
              <ContactLink>
                {t('portfolio.nightlifeCta.video', 'Request an aftermovie')}
              </ContactLink>
            </div>
          </div>

          {/* Phone + queue - right, stacked: landscape phone on top, the
              3-up queue underneath it at the same width */}
          <div className="lg:col-span-7">
            {/* One column as wide as the phone (right-aligned from lg), so the
                buttons and CTA below are centred under the phone */}
            <div className="mx-auto flex w-full max-w-163 flex-col items-center gap-6 sm:gap-8 lg:mr-0 lg:ml-auto">
              {/* Phone - below sm upright (a portrait 8:16 phone, like a
                  reel). From sm the sizing wrapper matches the ROTATED
                  footprint (old height x old width): as wide as the column
                  allows, up to 652px, with aspect-2/1 setting a 16:8
                  height; the frame itself is 8:16 portrait with that height
                  as its width (w-1/2 of this wrapper), centered + turned
                  90°. */}
              <div
                ref={phoneRef}
                data-aos="fade-up"
                data-aos-duration="500"
                className="relative w-70 aspect-1/2 shrink-0 sm:w-full sm:aspect-2/1"
              >
                {/* Bezel - the device body only (border, corners, side
                    buttons). Rotated 90° as a rigid shape; its own would-be
                    screen area is left transparent so the upright content
                    layer below shows through instead. */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full aspect-1/2 rounded-[2.75rem] sm:w-1/2 sm:rotate-90 border-[6px] border-[#1a1a1c] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7)]">
                  {/* Side buttons */}
                  <span className="absolute -left-2 top-24 h-8 w-0.75 rounded-full bg-[#1a1a1c]" />
                  <span className="absolute -left-2 top-36 h-14 w-0.75 rounded-full bg-[#1a1a1c]" />
                  <span className="absolute -right-2 top-32 h-16 w-0.75 rounded-full bg-[#1a1a1c]" />
                </div>

                {/* Screen content - NOT rotated, so the video and every
                    overlay render upright even though the device body
                    above is turned sideways (same as a phone's UI
                    auto-rotating to landscape). Inset by 6px to match the
                    bezel's border, so it exactly fills the bezel's screen
                    cutout. */}
                <div className="absolute inset-1.5 overflow-hidden rounded-[2.25rem] bg-black">

                  {/* Status bar - time / signal / wifi / battery - sized to
                      match the action rail's small icon/label scale below,
                      rather than a full-size phone status bar */}
                  <div className="absolute top-2 left-3 right-3 z-30 flex items-center gap-3 text-white">
                    <span className="pl-2 font-mono text-[8px] font-semibold tabular-nums tracking-tight">
                      {time}
                    </span>

                    {/* Story-style segmented progress, between time and icons */}
                    <div className="flex flex-1 gap-1">
                      {items.map((item, index) => (
                        <div key={item.title} className="h-0.5 flex-1 rounded-full bg-white/25 overflow-hidden">
                          <div
                            className="h-full bg-[#5A7BF0]"
                            style={{
                              width:
                                index < activeIndex ? '100%' : index === activeIndex ? `${progress}%` : '0%',
                              transition: index === activeIndex ? 'width 250ms linear' : 'none',
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Signal */}
                      <svg viewBox="0 0 18 12" className="h-2 w-2.5 fill-white">
                        <rect x="0" y="7" width="3" height="5" rx="0.5" />
                        <rect x="5" y="5" width="3" height="7" rx="0.5" />
                        <rect x="10" y="3" width="3" height="9" rx="0.5" />
                        <rect x="15" y="0" width="3" height="12" rx="0.5" />
                      </svg>
                      {/* Wifi */}
                      <svg viewBox="0 0 16 12" className="h-2 w-2.5 fill-none stroke-white" strokeWidth="1.6" strokeLinecap="round">
                        <path d="M1 4.5c3.9-3.9 10.1-3.9 14 0" />
                        <path d="M3.6 7.3c2.5-2.4 6.3-2.4 8.8 0" />
                        <path d="M6.3 10c1.1-1 2.3-1 3.4 0" />
                      </svg>
                      {/* Battery */}
                      <span className="flex items-center">
                        <span className="relative h-2.25 w-4.5 rounded-[3px] border border-white/80 p-px">
                          <span className="block h-full bg-[#5A7BF0] rounded-[1px]" style={{ width: '78%' }} />
                        </span>
                        <span className="ml-0.5 h-1 w-0.75 rounded-r-sm bg-white/80" />
                      </span>
                    </div>
                  </div>

                  {/* Active clip - only one video ever mounted (just the
                      poster while the fullscreen viewer has it) */}
                  {fullscreen ? (
                    <img src={active.poster} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <video
                      ref={videoRef}
                      key={active.video + activeIndex}
                      className="h-full w-full object-cover"
                      poster={active.poster}
                      autoPlay
                      muted={!audible}
                      playsInline
                      onTimeUpdate={handleTimeUpdate}
                      onEnded={() => goTo(activeIndex + 1)}
                    >
                      <source src={active.video} />
                    </video>
                  )}

                  <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/10 to-black/40 pointer-events-none" />

                  {/* Screen controls - icon-only */}
                  <div className="absolute top-7 left-3 z-30 flex items-center gap-2">
                    <SoundButton soundOn={soundOn} onToggle={() => setSoundOn((on) => !on)} />
                    <FullscreenButton onClick={() => setFullscreen(true)} />
                  </div>

                  {/* Reels action rail - kept compact since the screen
                      itself is now short (landscape) rather than tall */}
                  <div className="absolute right-2 bottom-8 z-20 flex flex-col items-center gap-2">
                    <span className="flex flex-col items-center gap-0.5">
                      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-none stroke-white/90" strokeWidth="1.75">
                        <path d="M12 20s-7-4.35-9.5-8.6C.7 8 2 4.5 5.4 4c2-.3 3.7.6 4.9 2.3L12 8l1.7-1.7c1.2-1.7 2.9-2.6 4.9-2.3C22 4.5 23.3 8 21.5 11.4 19 15.65 12 20 12 20Z" />
                      </svg>
                      <span className="font-mono text-[8px] text-white/70">1.2k</span>
                    </span>
                    <span className="flex flex-col items-center gap-0.5">
                      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-none stroke-white/90" strokeWidth="1.75">
                        <path d="M21 12c0 4.4-4 8-9 8-1.1 0-2.2-.15-3.2-.45L3 21l1.6-4.3C3.6 15.4 3 13.75 3 12c0-4.4 4-8 9-8s9 3.6 9 8Z" />
                      </svg>
                      <span className="font-mono text-[8px] text-white/70">84</span>
                    </span>
                    <span className="flex flex-col items-center gap-0.5">
                      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-none stroke-white/90" strokeWidth="1.75">
                        <path d="M4 12 20 4l-4 16-4.5-6.5L4 12Z" />
                      </svg>
                    </span>
                    <span className="mt-0.5 h-5.5 w-5.5 rounded-full border border-white/70 bg-black/40 flex items-center justify-center animate-[spin_6s_linear_infinite]">
                      <span className="h-1.75 w-1.75 rounded-full bg-[#5A7BF0]" />
                    </span>
                  </div>

                  {/* Caption */}
                  <div className="absolute left-3 right-14 bottom-10 z-20">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                      {active.handle}
                    </p>
                    <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-[#5A7BF0]">
                      {active.label}
                    </span>
                    <h3 className="mt-0.5 text-lg font-black uppercase tracking-tight leading-tight">
                      {active.title}
                    </h3>
                  </div>

                  {/* Home indicator */}
                  <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-30 h-1 w-28 rounded-full bg-white/50" />
                </div>
              </div>

              {/* Queue - one button per video, a 3-up row matching the
                  phone's own (rotated) width */}
              <div className="grid w-full grid-cols-3 gap-2 sm:w-111">
                {items.map((item, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <div
                      key={item.title}
                      data-aos="fade-up"
                      data-aos-duration="500"
                      data-aos-delay={100 + index * 80}
                    >
                      <button
                        type="button"
                        onClick={() => goTo(index)}
                        className={`group relative aspect-32/19 w-full overflow-hidden rounded-lg border text-left cursor-pointer transition-colors duration-300 ${
                          isActive
                            ? 'border-[#5A7BF0]/60'
                            : 'border-white/10 hover:border-white/25'
                        }`}
                      >
                        <img
                          src={item.poster}
                          alt=""
                          className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ${
                            isActive
                              ? 'grayscale-0 brightness-90 scale-100'
                              : 'grayscale brightness-[0.45] group-hover:brightness-[0.65] scale-105'
                          }`}
                        />
                        <div
                          className={`absolute inset-0 bg-linear-to-t transition-opacity duration-500 ${
                            isActive
                              ? 'from-black/85 via-black/20 to-transparent'
                              : 'from-black/70 via-black/25 to-transparent'
                          }`}
                        />

                        <div className="relative h-full flex flex-col justify-end p-1.5 sm:p-3">
                          <span
                            className={`hidden sm:block font-mono text-[9px] uppercase tracking-[0.2em] ${
                              isActive ? 'text-[#5A7BF0]' : 'text-white/50'
                            }`}
                          >
                            {item.label}
                          </span>
                          <p className="mt-0.5 text-[10px] sm:text-sm font-black uppercase tracking-tight leading-tight truncate">
                            {item.title}
                          </p>

                          <div className="mt-2 h-0.5 w-full rounded-full bg-white/15 overflow-hidden">
                            <div
                              className="h-full bg-[#5A7BF0]"
                              style={{
                                width: isActive ? `${progress}%` : '0%',
                                transition: isActive ? 'width 250ms linear' : 'none',
                              }}
                            />
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Below lg: CTA under the video buttons */}
              <div className="mt-4 lg:hidden" data-aos="fade-up" data-aos-duration="500">
                <ContactLink>
                  {t('portfolio.nightlifeCta.video', 'Request an aftermovie')}
                </ContactLink>
              </div>
            </div>
          </div>
        </div>
      </div>

      {fullscreen ? (
        <VideoViewer
          items={items}
          activeIndex={activeIndex}
          onSelect={goTo}
          onClose={() => setFullscreen(false)}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => goTo(activeIndex + 1)}
        />
      ) : null}
    </Section>
  );
}

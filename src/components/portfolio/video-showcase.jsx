import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import SectionHeader from '../general/section-header.jsx';
import Section from '../general/section.jsx';
import { assetUrl } from '../../lib/assets.js';
import { FullscreenButton, SoundButton, VideoViewer } from '../general/video-controls.jsx';
import ContactLink from '../general/contact-link.jsx';
import useInViewSound from '../../lib/use-in-view-sound.js';
import { imageSrc } from '../../api/page-images.js';

/**
 * VideoQueueShowcase
 * The featured-player + clickable-queue layout, carried over from the
 * first pass, now sharing the viewfinder chrome (corner brackets, "now
 * playing" chip) introduced for the timeline version so the two read as
 * a family rather than two unrelated experiments. The queue is sized to
 * the player's own rendered height (three equal rows, not a scrolling
 * list), and each row's poster fills that row instead of sitting inside
 * a small thumbnail - the art carries the row now, not the text.
 *
 * `prtfTitle` picks which portfolio's own video/ folder to source the 3
 * clips and their cover images from (prtf-event/video/ currently holds a
 * copy of the nightlife clips as stand-ins). `dark` switches between nightlife's white-
 * on-black text and a light page's dark-on-transparent text - the player
 * card itself stays black either way since it's a media frame, not page
 * background.
 *
 * Each clip plays to its end, then the next one starts; the queue's bar
 * tracks the active clip's playback. Sound and fullscreen work like the
 * nightlife phone (shared controls in general/video-controls.jsx).
 */

// `posters` / `videos`: the 3 video covers and clips from the backend, in
// video order; fall back to the files in the portfolio's video/ folder
export default function VideoShowcase({ prtfTitle = 'night', dark = true, posters = [], videos = [] }) {
  const { t } = useTranslation();
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const playerRef = useRef(null);
  const videoRef = useRef(null);

  const videoFile = (name) => assetUrl(`prtf-${prtfTitle}/video/${name}`);

  // One clip + cover image per item, from this portfolio's video/ folder.
  const items = [
    {
      title: t('portfolio.video.eventShowcase.i1Title', 'Openingsfuif'),
      label: t('portfolio.video.eventShowcase.i1Label', 'Aftermovie'),
      poster: imageSrc(posters[0], videoFile('aftermovie-cover.jpg')),
      video: imageSrc(videos[0], videoFile('aftermovie.mp4')),
    },
    {
      title: t('portfolio.video.eventShowcase.i2Title', 'Galabal'),
      label: t('portfolio.video.eventShowcase.i2Label', 'Aftermovie'),
      poster: imageSrc(posters[1], videoFile('artist-promo-cover.jpg')),
      video: imageSrc(videos[1], videoFile('artist-promo.mp4')),
    },
    {
      title: t('portfolio.video.eventShowcase.i3Title', 'Street Soccer'),
      label: t('portfolio.video.eventShowcase.i3Label', 'Aftermovie'),
      poster: imageSrc(posters[2], videoFile('social-cuts-cover.jpg')),
      video: imageSrc(videos[2], videoFile('social-cuts.mp4')),
    },
  ];

  const goTo = (index) => {
    setActiveIndex((index + items.length) % items.length);
    setProgress(0);
  };

  const onTimeUpdate = (e) => {
    const { currentTime, duration } = e.currentTarget;
    if (duration) setProgress((currentTime / duration) * 100);
  };

  // Audible only when the reader asked for sound AND the player is visible.
  const audible = useInViewSound({
    containerRef: playerRef,
    videoRef,
    soundOn,
    setSoundOn,
    clipKey: `${activeIndex}-${fullscreen}`,
  });

  const active = items[activeIndex];

  return (
    <Section id="video" bg="" className={`relative overflow-hidden ${dark ? 'text-white' : 'text-neutral-900'}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-10%] top-1/3 h-136 w-136 rounded-full opacity-20 blur-[110px] z-0"
        style={{ background: 'radial-gradient(circle, #5A7BF0 0%, transparent 30%)' }}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <SectionHeader dark={dark}
          title={t('portfolio.video.eventShowcase.title', 'Aftermovies and recaps')}
          label={t('portfolio.video.eventShowcase.eyebrow', 'Videography')}
        />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-4 items-stretch">
          {/* Player */}
          <div
            ref={playerRef}
            data-aos="fade-up"
            data-aos-duration="500"
            className="relative rounded-2xl overflow-hidden border border-white/10 bg-black aspect-video"
          >
            {/* Only one video mounted: just the poster while the fullscreen viewer has it */}
            {fullscreen ? (
              <img src={active.poster} alt="" className="h-full w-full object-cover" />
            ) : (
              <video
                ref={videoRef}
                key={active.video}
                className="h-full w-full object-cover"
                poster={active.poster}
                autoPlay
                muted={!audible}
                playsInline
                onTimeUpdate={onTimeUpdate}
                onEnded={() => goTo(activeIndex + 1)}
              >
                <source src={active.video} />
              </video>
            )}

            <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/5 to-transparent pointer-events-none" />

            {/* Viewfinder corner brackets (top-right holds the controls instead) */}
            {[
              'top-4 left-4 border-t border-l',
              'bottom-4 left-4 border-b border-l',
              'bottom-4 right-4 border-b border-r',
            ].map((pos) => (
              <span
                key={pos}
                className={`pointer-events-none absolute h-5 w-5 border-white/40 ${pos}`}
              />
            ))}

            {/* Live indicator */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-black/40 backdrop-blur-sm border border-white/15 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full gold-bg animate-pulse" />
              <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/60">
                {t('portfolio.video.showcase.nowPlaying', 'Now playing')}
              </span>
            </div>

            {/* Controls - in the top-right corner, in place of its bracket */}
            <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
              <SoundButton soundOn={soundOn} onToggle={() => setSoundOn((on) => !on)} />
              <FullscreenButton onClick={() => setFullscreen(true)} />
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7">
              <span className="font-mono text-[10px] uppercase tracking-[0.3em] gold-text">
                {active.label}
              </span>
              <h3 className="mt-1 text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
                {active.title}
              </h3>
            </div>
          </div>

          {/* Queue - below lg three buttons side by side under the player;
              from lg a column stretched to the player's height, three equal rows */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:flex lg:h-full lg:flex-col">
            {items.map((item, index) => {
              const isActive = index === activeIndex;
              return (
                <div
                  key={item.title}
                  data-aos="fade-up"
                  data-aos-duration="500"
                  data-aos-delay={100 + index * 80}
                  className="aspect-4/3 lg:aspect-auto lg:flex-1 lg:min-h-0"
                >
                  <button
                    type="button"
                    onClick={() => goTo(index)}
                    className={`group relative h-full w-full overflow-hidden rounded-xl border text-left cursor-pointer transition-colors duration-300 ${
                      isActive
                        ? 'border-[#5A7BF0]/60'
                        : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    {/* Large poster fill */}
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

                    {/* Play glyph */}
                    <span
                      className={`absolute top-2 right-2 flex h-6 w-6 items-center sm:top-3 sm:right-3 sm:h-8 sm:w-8 justify-center rounded-full border backdrop-blur-sm transition-all duration-300 ${
                        isActive
                          ? 'border-[#5A7BF0] bg-black/40 shadow-[0_0_12px_rgba(90,123,240,0.6)]'
                          : 'border-white/40 bg-black/30'
                      }`}
                    >
                      <span
                        className={`ml-0.5 h-0 w-0 border-y-[5px] border-y-transparent border-l-2 ${
                          isActive ? 'border-l-[#5A7BF0]' : 'border-l-white'
                        }`}
                      />
                    </span>

                    {/* Label */}
                    <div className="relative h-full flex flex-col justify-end p-1.5 sm:p-3">
                      <span
                        className={`hidden sm:block font-mono text-[9px] uppercase tracking-[0.2em] ${
                          isActive ? 'gold-text' : 'text-white/50'
                        }`}
                      >
                        {item.label}
                      </span>
                      <p className="mt-0.5 text-[10px] sm:text-base font-black uppercase tracking-tight leading-tight truncate text-white">
                        {item.title}
                      </p>

                      {/* Playback progress of the active clip */}
                      <div className="mt-2 h-0.5 w-full rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full gold-bg"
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
        </div>
      </div>

      <div className="mt-12 flex justify-center">
        <ContactLink light={!dark}>
          {t('portfolio.corporateCta.video', 'Request your production')}
        </ContactLink>
      </div>

      {fullscreen ? (
        <VideoViewer
          items={items}
          activeIndex={activeIndex}
          onSelect={goTo}
          onClose={() => setFullscreen(false)}
          onTimeUpdate={onTimeUpdate}
          onEnded={() => goTo(activeIndex + 1)}
        />
      ) : null}
    </Section>
  );
}
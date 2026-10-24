import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import firstLook from '../../assets/prtf-wedding/process/first-look.jpg';
import koppelShoot from '../../assets/prtf-wedding/process/koppel-shoot.jpg';
import ceremonie from '../../assets/prtf-wedding/process/ceremonie.jpg';
import trouwfeest from '../../assets/prtf-wedding/process/trouwfeest.jpg';
import goldenHour from '../../assets/prtf-wedding/process/golden-hour.jpg';
import SectionHeader from '../general/section-header.jsx';
import ContactLink from '../general/contact-link.jsx';
import { imageProps } from '../../api/page-images.js';

/**
 * Process
 * The "how the day unfolds" beat, adapted for weddings from the original
 * nightlife timecode timeline. Signature element: a hand-drawn-feeling
 * wavy line (a Catmull-Rom curve through each step's dot) instead of a
 * ruler-straight one, and a cursive step title instead of the bold
 * uppercase/glow treatment that suited a club night, not a wedding day.
 * Mobile/tablet: vertical timeline, image left, copy right.
 * Desktop (md+): horizontal timeline, image above, copy below.
 */

// Smooth curve through a small set of points (Catmull-Rom, converted to
// cubic Beziers) so the connecting line reads as one relaxed, hand-drawn
// wave rather than a straight ruled line or a sharp zigzag.
function wavePath(points) {
  if (points.length < 2) return '';
  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`;
  }
  return d;
}

// The row of dots sits in a fixed-height (56px) band; DOT_OFFSETS shifts
// each dot up/down within that band (alternating), and the same offsets
// build the SVG wave behind them, so the line always passes exactly
// through every dot no matter how many steps there are.
const DOT_BAND_HEIGHT = 56;
const DOT_BAND_MARGIN_TOP = 24;
const DOT_BASELINE = DOT_BAND_HEIGHT / 2;
const DOT_AMPLITUDE = 16;
const DOT_OFFSETS = [-1, 1, -1, 1, -1].map((sign) => sign * DOT_AMPLITUDE);

function desktopWavePath(stepCount) {
  // Each dot is centered within its own grid column (flex justify-center
  // over `repeat(stepCount, 1fr)`), so its true x is the center of that
  // column - (i + 0.5) / stepCount - not the edge-to-edge i / (stepCount - 1)
  // spacing used for the outer control points of a range.
  const points = Array.from({ length: stepCount }, (_, i) => ({
    x: ((i + 0.5) / stepCount) * 100,
    y: DOT_BASELINE + DOT_OFFSETS[i % DOT_OFFSETS.length],
  }));
  return wavePath(points);
}

// Mobile: the dots sit at heights that depend on each step's text, so the
// wave is built from their measured centres - straight through every dot,
// bowing out sideways (alternately left and right) halfway between two.
const MOBILE_WAVE_BOW = 10;

function mobileWavePath(dots) {
  if (dots.length < 2) return '';
  const points = [];
  dots.forEach((dot, i) => {
    points.push(dot);
    const next = dots[i + 1];
    if (next) {
      const bow = (i % 2 === 0 ? 1 : -1) * MOBILE_WAVE_BOW;
      points.push({ x: (dot.x + next.x) / 2 + bow, y: (dot.y + next.y) / 2 });
    }
  });
  return wavePath(points);
}

// Measures the dots' centres relative to the timeline, again on resize and
// once the web fonts (which change the text heights) have loaded.
function useMobileWave(count) {
  const timelineRef = useRef(null);
  const dotRefs = useRef([]);
  const [wave, setWave] = useState({ width: 0, height: 0, d: '' });

  useLayoutEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return undefined;

    const measure = () => {
      const box = timeline.getBoundingClientRect();
      if (!box.width) return; // hidden (md+)
      const dots = dotRefs.current.slice(0, count).filter(Boolean).map((dot) => {
        const r = dot.getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
      });
      setWave({ width: box.width, height: box.height, d: mobileWavePath(dots) });
    };

    measure();
    document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(timeline);
    return () => observer.disconnect();
  }, [count]);

  return { timelineRef, dotRefs, wave };
}

// `images`: the 5 step photos from the backend, in step order; falls back to
// the bundled photos
export default function Process({ eyebrow, title, titleClassName = '', labelClassName = '', dark = false, images = [] }) {
  const { t } = useTranslation();

  const resolvedEyebrow = eyebrow ?? t('portfolio.weddingProcess.eyebrow', 'The process');
  const resolvedTitle = title ?? t('portfolio.weddingProcess.title', 'Your day in five parts');

  const steps = [
    {
      phase: t('portfolio.weddingProcess.s1Time', 'Morning'),
      title: t('portfolio.weddingProcess.s1Title', 'First look'),
      shortDesc: t('portfolio.weddingProcess.s1Short', 'Getting ready and the first look'),
      image: firstLook,
      copy: t('portfolio.weddingProcess.s1Copy', 'Getting ready, the details and the first look.'),
    },
    {
      phase: t('portfolio.weddingProcess.s2Time', 'Late morning'),
      title: t('portfolio.weddingProcess.s2Title', 'Couple shoot'),
      shortDesc: t('portfolio.weddingProcess.s2Short', 'A shoot with just the two of you'),
      image: koppelShoot,
      copy: t('portfolio.weddingProcess.s2Copy', 'A shoot for the two of you, away from the guests.'),
    },
    {
      phase: t('portfolio.weddingProcess.s3Time', 'Midday'),
      title: t('portfolio.weddingProcess.s3Title', 'Ceremony'),
      shortDesc: t('portfolio.weddingProcess.s3Short', 'Vows and rings'),
      image: ceremonie,
      copy: t('portfolio.weddingProcess.s3Copy', 'The vows, the rings and the family photos.'),
    },
    {
      phase: t('portfolio.weddingProcess.s4Time', 'Afternoon'),
      title: t('portfolio.weddingProcess.s4Title', 'Reception'),
      shortDesc: t('portfolio.weddingProcess.s4Short', 'Speeches, cake and the first dance'),
      image: trouwfeest,
      copy: t('portfolio.weddingProcess.s4Copy', 'Speeches, cake, the first dance and the guests.'),
    },
    {
      phase: t('portfolio.weddingProcess.s5Time', 'Golden hour'),
      title: t('portfolio.weddingProcess.s5Title', 'One last shoot'),
      shortDesc: t('portfolio.weddingProcess.s5Short', 'A last shoot at sunset'),
      image: goldenHour,
      copy: t('portfolio.weddingProcess.s5Copy', 'A short shoot at sunset.'),
    },
  ].map((step, i) => ({ ...step, photo: imageProps(images[i], step.image, step.title, '(min-width: 768px) 20vw, 40vw') }));

  const { timelineRef, dotRefs, wave } = useMobileWave(steps.length);

  const baseText = dark ? 'text-white' : 'text-neutral-900';
  const mutedText = dark ? 'text-white/60' : 'text-neutral-600';
  const mutedTextHover = dark ? 'group-hover:text-white/80' : 'group-hover:text-neutral-800';

  return (
    <section className={`relative overflow-hidden pt-20 pb-20 md:pt-28 md:pb-28 ${baseText}`}>
      <div
        aria-hidden="true"
        data-aos="fade"
        data-aos-duration="1200"
        className="pointer-events-none absolute right-[-10%] top-[10%] h-136 w-136 rounded-full opacity-25 blur-[110px] z-0"
        style={{ background: 'radial-gradient(circle, #a5b4fc 0%, transparent 70%)' }}
      />
      <div className="mx-auto">
        <SectionHeader title={resolvedTitle} label={resolvedEyebrow} dark={true} titleClassName={titleClassName} labelClassName={labelClassName || ' text-black/50 '}/>

        {/* ---------- MOBILE / TABLET: vertical timeline ---------- */}
        <div ref={timelineRef} className="md:hidden relative pl-10" data-aos="fade-up" data-aos-duration="600">
          {/* Wavy line through every dot, in pixels of the timeline itself */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full text-indigo-300"
            viewBox={`0 0 ${wave.width || 1} ${wave.height || 1}`}
          >
            <path d={wave.d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>

          {steps.map((step, i) => (
            <div key={step.title}>
              <div className="group relative pb-7 last:pb-0 grid grid-cols-[120px_1fr] gap-6 transition-transform mt-4 duration-300 ease-out hover:scale-[1.02] hover:z-10">
                <div className="pt-1 overflow-hidden rounded">
                  <img
                    {...step.photo}
                    className="w-full object-cover rounded transition-transform duration-500 ease-out group-hover:scale-110"
                  />
                </div>

                <div className="relative pl-8 me-10">
                  <div
                    ref={(el) => {
                      dotRefs.current[i] = el;
                    }}
                    className="absolute -left-1 top-1 w-4 h-4 rounded-full bg-indigo-400 border-2 border-white shadow-sm transition-transform duration-300 group-hover:scale-125"
                  />

                  <span className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-500/70 transition-opacity duration-300 group-hover:opacity-80">
                    {step.phase}
                  </span>
  
                  <h3 className="mt-1 font-script font-normal normal-case tracking-normal text-3xl leading-none text-blue-500/70 transition-opacity duration-300 group-hover:opacity-80">
                    {step.title}
                  </h3>

                  <p className={`mt-2 ${mutedText} leading-relaxed max-w-lg transition-colors duration-300 ${mutedTextHover}`}>
                    {step.shortDesc}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ---------- DESKTOP: horizontal timeline ---------- */}
        <div className="hidden md:block relative overflow-x-hidden" data-aos="fade-up" data-aos-duration="600">
          <div
            className="mx-auto w-2/3 grid"
            style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
          >
            {/* Wavy connecting line - a smooth curve through every dot's
                exact position, instead of a single straight ruled bar. */}
            <svg
              aria-hidden="true"
              className="text-indigo-300"
              style={{
                gridColumn: '1 / -1',
                gridRow: 2,
                width: '100%',
                height: DOT_BAND_HEIGHT,
                marginTop: DOT_BAND_MARGIN_TOP,
              }}
              viewBox={`0 0 100 ${DOT_BAND_HEIGHT}`}
              preserveAspectRatio="none"
            >
              <path
                d={desktopWavePath(steps.length)}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>

            {steps.map((step, i) => (
              // display:contents lets these three cells act as direct grid children
              // (so grid-row/grid-column placement still works) while sharing one
              // hover group, so image/dot/copy react together like on mobile.
              <div key={step.title} style={{ display: 'contents' }} className="group">
                {/* Image */}
                <div style={{ gridColumn: i + 1, gridRow: 1 }}>
                  <div className="px-2 lg:px-3">
                    <div className="rounded transition-shadow duration-300 group-hover:shadow-[0_25px_70px_-20px_rgba(79,70,229,0.35)]">
                      <div className="w-full aspect-4/3 overflow-hidden rounded transition-transform duration-300 ease-out group-hover:scale-[1.03] group-hover:z-10">
                        <img
                          {...step.photo}
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dot - offset up/down to sit exactly on the wave beneath it */}
                <div
                  className="flex items-center justify-center"
                  style={{ gridColumn: i + 1, gridRow: 2, height: DOT_BAND_HEIGHT, marginTop: DOT_BAND_MARGIN_TOP }}
                >
                  <div
                    style={{ transform: `translateY(${DOT_OFFSETS[i % DOT_OFFSETS.length]}px)` }}
                  >
                    <div className="relative z-10 w-4 h-4 rounded-full bg-indigo-400 border-2 border-white shadow-sm transition-transform duration-300 group-hover:scale-125" />
                  </div>
                </div>

                {/* Copy */}
                <div style={{ gridColumn: i + 1, gridRow: 3 }}>
                  <div className="text-center px-1 lg:px-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-500/80 transition-opacity duration-300 group-hover:opacity-80">
                      {step.phase}
                    </span>

                    <h3 className="mt-1 font-script font-normal normal-case tracking-normal text-2xl lg:text-3xl leading-none text-blue-500/80 transition-opacity duration-300 group-hover:opacity-80">
                      {step.title}
                    </h3>

                    <p className={`mt-2 text-sm ${mutedText} leading-relaxed transition-colors duration-300 ${mutedTextHover}`}>
                      {step.copy}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex justify-center">
          <ContactLink
            textClassName="text-sm font-semibold normal-case tracking-wide"
            toneClassName="border-blue-500/40 text-blue-500/80 hover:border-blue-500/80 hover:text-blue-600"
          >
            {t('portfolio.weddingCta.process', 'Plan your day')}
          </ContactLink>
        </div>
      </div>
    </section>
  );
}

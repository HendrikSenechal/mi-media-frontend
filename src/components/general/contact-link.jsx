import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const TONES = {
  dark: 'border-white/20 text-white/70 hover:border-white/50 hover:text-white',
  light: 'border-neutral-900/20 text-neutral-600 hover:border-neutral-900/50 hover:text-neutral-900',
};
const DEFAULT_TEXT = 'text-xs font-bold uppercase tracking-[0.15em]';

/**
 * ContactLink
 * Subtle outlined pill linking to the contact page in the current language,
 * with an arrow that nudges right on hover. `light` switches it to dark
 * text and border for light backgrounds. A section can match its own look
 * with `toneClassName` (border/text colors) and `textClassName` (type);
 * className only adds spacing/positioning.
 */
export default function ContactLink({ children, className = '', light = false, toneClassName, textClassName }) {
  const { lang } = useParams();
  const tone = toneClassName ?? (light ? TONES.light : TONES.dark);
  const text = textClassName ?? DEFAULT_TEXT;

  return (
    <Link
      to={`/${lang}/contact`}
      className={`group inline-flex items-center gap-2 rounded-full border px-4 py-2 transition-colors duration-300 ${text} ${tone} ${className}`}
    >
      {children}
      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}

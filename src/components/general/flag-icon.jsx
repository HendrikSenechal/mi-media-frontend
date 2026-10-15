import { useId } from 'react';

// The two flags the language switcher needs, inline instead of pulling in a
// package that bundles every country's flag.

function BelgiumFlag({ className }) {
  return (
    <svg viewBox="0 0 30 20" aria-hidden="true" className={className}>
      <rect width="10" height="20" fill="#000" />
      <rect x="10" width="10" height="20" fill="#FDDA24" />
      <rect x="20" width="10" height="20" fill="#EF3340" />
    </svg>
  );
}

function UnitedKingdomFlag({ className }) {
  // useId keeps the clipPath ids unique when several flags are on screen.
  const id = useId();
  const shape = `${id}-shape`;
  const diagonals = `${id}-diagonals`;

  return (
    <svg viewBox="0 0 60 30" aria-hidden="true" className={className}>
      <clipPath id={shape}>
        <path d="M0,0 v30 h60 v-30 z" />
      </clipPath>
      <clipPath id={diagonals}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <g clipPath={`url(#${shape})`}>
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${diagonals})`} stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

export default function FlagIcon({ lang, className = 'h-3.5 w-5 rounded-[2px]' }) {
  return lang === 'en' ? <UnitedKingdomFlag className={className} /> : <BelgiumFlag className={className} />;
}

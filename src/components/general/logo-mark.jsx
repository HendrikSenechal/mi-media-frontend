import { useLayoutEffect, useState } from 'react';

/**
 * A logo sized by its aspect ratio rather than a fixed height, so wide and
 * square logos read as roughly the same visual weight: height = base * r^-0.5
 * (r = width / height). The base comes from the --logo CSS variable, set on a
 * parent per breakpoint. `onSized` fires once the final size has been applied
 * to the DOM (after the re-render), so a parent can measure it.
 */
export default function LogoMark({ src, alt, className = '', loading = 'lazy', onSized }) {
  const [ratio, setRatio] = useState(null);

  useLayoutEffect(() => {
    if (ratio) onSized?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ratio]);

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      draggable="false"
      onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
      style={{ height: ratio ? `calc(var(--logo) * ${ratio ** -0.5})` : 'var(--logo)' }}
      className={`block w-auto max-w-none object-contain ${className}`}
    />
  );
}

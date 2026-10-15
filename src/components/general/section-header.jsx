export default function SectionHeader({ label, title, as: Heading = 'h2', dark = false, titleClassName = '', labelClassName = '', className = 'mb-14 md:mb-16' }) {
  // When labelClassName sets a color (e.g. "text-indigo-300"), the accent
  // lines pick it up too via currentColor instead of staying gold-bg, so
  // one class controls both the subtitle text and the lines around it.
  const accentLineClassName = labelClassName ? 'h-px w-8 bg-current opacity-50' : 'h-px w-8 gold-bg opacity-50';

  return (
    <div className={`text-center ${className}`} data-aos="fade-up">
      <p
        className={
          labelClassName
            ? `mb-4 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.45em] ${labelClassName}`
            : 'mb-4 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.45em] gold-text'
        }
      >
        <span className={accentLineClassName} />
        {label}
        <span className={accentLineClassName} />
      </p>

      <Heading
        className={
          titleClassName
            ? `${dark ? 'text-white' : 'text-neutral-800'} ${titleClassName}`
            : `text-4xl font-black uppercase tracking-tight md:text-5xl ${dark ? 'text-white' : 'text-neutral-800'}`
        }
      >
        {title}
      </Heading>
    </div>
  );
}

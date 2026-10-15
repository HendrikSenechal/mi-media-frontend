/**
 * EditorialHeader
 * Left-aligned section header in the corporate page's style: a gold rule
 * with a small gold eyebrow, then a bold uppercase title.
 */
export default function EditorialHeader({ eyebrow, title, as: Heading = 'h2', className = 'mb-14' }) {
  return (
    <div className={className} data-aos="fade-up">
      <div className="mb-4 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.35em]">
        <span className="h-px w-10 gold-bg" />
        <p className="gold-text">{eyebrow}</p>
      </div>
      <Heading className="text-4xl md:text-5xl font-black uppercase leading-tight tracking-tight text-neutral-900">
        {title}
      </Heading>
    </div>
  );
}

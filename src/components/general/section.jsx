const bgClasses = {
  white: 'bg-white',
  grey: 'bg-neutral-100',
  black: 'bg-neutral-900 text-white',
};

const cx = (...c) => c.filter(Boolean).join(' ');

export default function Section(props) {
  const {
    as: Tag = 'section',
    bg = 'white',
    className = '',
    containerClassName = '',
    animate = true,
    container = true,
    py = 'py-28 md:py-40',
    id,
    children,
  } = props;

  if (!container) {
    return (
      <Tag id={id} className={cx(py, bgClasses[bg], className)}>
        {children}
      </Tag>
    );
  }

  return (
    <Tag id={id} className={cx(py, bgClasses[bg], className)}>
      <div
        className={cx('mx-auto max-w-7xl px-6 md:px-10', containerClassName)}
        {...(animate ? { 'data-aos': 'fade-up' } : {})}
      >
        {children}
      </div>
    </Tag>
  );
}

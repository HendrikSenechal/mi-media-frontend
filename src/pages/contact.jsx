import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import Seo from '../components/general/seo.jsx';
import ContactForm from '../components/contact-form.jsx';

// Share of the spare vertical space that goes above the form; the rest goes below.
const TOP_SHARE = 0.4;

function Contact() {
  const [loaded, setLoaded] = useState(false);
  // Vertical padding around the form (spare space split TOP_SHARE above, the
  // rest below). The bottom stays fixed; the top shrinks while toggles open,
  // so the space below the form never changes.
  const [padding, setPadding] = useState(null);
  const pageRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useLayoutEffect(() => {
    const page = pageRef.current;
    const form = formRef.current;
    const style = getComputedStyle(page);
    const top = parseFloat(style.paddingTop);
    const bottom = parseFloat(style.paddingBottom);
    const startHeight = form.offsetHeight;
    const free = Math.max(0, page.clientHeight - top - bottom - startHeight);
    const startTop = top + free * TOP_SHARE;
    const paddingBottom = bottom + free * (1 - TOP_SHARE);
    setPadding({ paddingTop: startTop, paddingBottom });

    // As the form grows (a toggle opens), give up top padding by the same
    // amount, down to the minimum that clears the navbar.
    const observer = new ResizeObserver(() => {
      const grown = Math.max(0, form.offsetHeight - startHeight);
      setPadding({ paddingTop: Math.max(top, startTop - grown), paddingBottom });
    });
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={pageRef}
      style={padding ?? undefined}
      className={`relative overflow-hidden flex min-h-svh flex-col pt-20 pb-12 md:pt-16 transition-[opacity,translate] duration-700 ease-out ${
        padding ? '' : 'justify-center'
      } ${loaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
    >
      <Seo page="contact" />
      {/* Faint grid behind the form, same as the corporate and about intros */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)',
          backgroundSize: '80px 80px',
          maskImage: 'linear-gradient(to bottom, black, transparent 75%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 75%)',
        }}
      />
      <div ref={formRef} className="relative">
        <ContactForm layout="page" />
      </div>
    </div>
  );
}

export default Contact;

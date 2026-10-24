import { useEffect, useState } from 'react';

import Seo from '../components/general/seo.jsx';
import AboutSection from '../components/about-section.jsx';
import AboutHendrik from '../components/about-hendrik.jsx';
import TeamSection from '../components/team-section.jsx';
import AboutValuesSection from '../components/about-values-section.jsx';
import AboutBts from '../components/about-bts.jsx';
import TestimonialCarousel from '../components/testimonial-carousel.jsx';
import FAQ from '../components/faq.jsx';
import ContactForm from '../components/contact-form.jsx';
import { usePageImages } from '../api/page-images.js';
import { useSectionVisibility } from '../api/section-visibility.js';

// Laid out like the event & corporate page: white and light-grey bands,
// gold-rule eyebrows, left-aligned uppercase headings, contact form last.
function About() {
  const [loaded, setLoaded] = useState(false);
  // Photos managed in the admin; the bundled ones until they load
  const images = usePageImages('about');
  // Sections can be hidden in the admin
  const visible = useSectionVisibility('about');

  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 50);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={`bg-white text-neutral-900 transition-all duration-700 ease-out ${
        loaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      <Seo page="about" />
      {/* WHO — Mirco, his story and the numbers */}
      <AboutSection titleAs="h1" portrait={images?.portrait?.[0]} />

      {/* ...and Hendrik, shorter */}
      {visible('hendrik') && <AboutHendrik portrait={images?.hendrik?.[0]} />}

      {/* THE PEOPLE */}
      {visible('team') && <TeamSection images={images?.team} />}

      {/* HOW WE WORK — why us, then behind the scenes */}
      {visible('values') && <AboutValuesSection />}

      {/* PROOF — clients' own words */}
      {visible('testimonials') && <TestimonialCarousel />}

      {visible('bts') && <AboutBts images={images?.bts} />}

      {visible('faq') && <FAQ />}

      <ContactForm />
    </div>
  );
}

export default About;

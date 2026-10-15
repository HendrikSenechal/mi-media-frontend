import { useEffect, useState } from 'react';

import Seo from '../components/general/seo.jsx';
import AboutSection from '../components/about-section.jsx';
import TeamSection from '../components/team-section.jsx';
import AboutValuesSection from '../components/about-values-section.jsx';
import AboutBts from '../components/about-bts.jsx';
import TestimonialCarousel from '../components/testimonial-carousel.jsx';
import FAQ from '../components/faq.jsx';
import ContactForm from '../components/contact-form.jsx';

// Laid out like the event & corporate page: white and light-grey bands,
// gold-rule eyebrows, left-aligned uppercase headings, contact form last.
function About() {
  const [loaded, setLoaded] = useState(false);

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
      <AboutSection titleAs="h1" />

      {/* THE PEOPLE */}
      <TeamSection />

      {/* HOW WE WORK — why us, then behind the scenes */}
      <AboutValuesSection />

      {/* PROOF — clients' own words */}
      <TestimonialCarousel />

      <AboutBts />

      <FAQ />

      <ContactForm />
    </div>
  );
}

export default About;

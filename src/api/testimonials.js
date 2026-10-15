// Client testimonials, shared by the wedding page's Testimonials and the
// about page's TestimonialCarousel. Text lives in the locale files under
// portfolio.testimonials.wedding; add new ones there and here.
export function getTestimonials(t) {
  return [
    {
      quote: t(
        'portfolio.testimonials.wedding.t1Quote',
        'We barely noticed them for most of the day, but somehow they caught every moment that mattered. Looking through the gallery felt like reliving the whole wedding.',
      ),
      name: t('portfolio.testimonials.wedding.t1Name', 'Marc & Nora'),
      detail: t('portfolio.testimonials.wedding.t1Detail', 'Married in Ghent'),
    },
    {
      quote: t(
        'portfolio.testimonials.wedding.t2Quote',
        'Professional, warm, and so easy to work with - even our shyest guests relaxed in front of the camera. The photos are exactly the honest, unposed style we hoped for.',
      ),
      name: t('portfolio.testimonials.wedding.t2Name', 'Bart & Liesbeth'),
      detail: t('portfolio.testimonials.wedding.t2Detail', 'Married in Deinze'),
    },
    {
      quote: t(
        'portfolio.testimonials.wedding.t3Quote',
        'Worth every cent. They understood what we wanted without us explaining it twice, and delivered a gallery we still send to friends planning their own wedding.',
      ),
      name: t('portfolio.testimonials.wedding.t3Name', 'Els & Thomas'),
      detail: t('portfolio.testimonials.wedding.t3Detail', 'Married in Sint-Niklaas'),
    },
  ];
}

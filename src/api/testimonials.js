// Client testimonials: three per page, each page with its own set ("wedding"
// for the wedding page's Testimonials, "about" for the about page's
// TestimonialCarousel). Text lives in the locale files under
// portfolio.testimonials.<set>, all editable in the admin.

// A review's stars, from its (editable) text: a whole number from 1 to 5,
// 5 when it isn't a number
const MAX_STARS = 5;
const starCount = (value) => {
  const stars = Number.parseInt(value, 10);
  return Number.isNaN(stars) ? MAX_STARS : Math.min(MAX_STARS, Math.max(1, stars));
};

export function getTestimonials(t, set = 'wedding') {
  return [
    {
      quote: t(
        `portfolio.testimonials.${set}.t1Quote`,
        'We barely noticed them for most of the day, but somehow they caught every moment that mattered. Looking through the gallery felt like reliving the whole wedding.',
      ),
      name: t(`portfolio.testimonials.${set}.t1Name`, 'Marc & Nora'),
      stars: starCount(t(`portfolio.testimonials.${set}.t1Stars`, '5')),
      detail: t(`portfolio.testimonials.${set}.t1Detail`, 'Married in Ghent'),
    },
    {
      quote: t(
        `portfolio.testimonials.${set}.t2Quote`,
        'Professional, warm, and so easy to work with - even our shyest guests relaxed in front of the camera. The photos are exactly the honest, unposed style we hoped for.',
      ),
      name: t(`portfolio.testimonials.${set}.t2Name`, 'Bart & Liesbeth'),
      stars: starCount(t(`portfolio.testimonials.${set}.t2Stars`, '5')),
      detail: t(`portfolio.testimonials.${set}.t2Detail`, 'Married in Deinze'),
    },
    {
      quote: t(
        `portfolio.testimonials.${set}.t3Quote`,
        'Worth every cent. They understood what we wanted without us explaining it twice, and delivered a gallery we still send to friends planning their own wedding.',
      ),
      name: t(`portfolio.testimonials.${set}.t3Name`, 'Els & Thomas'),
      stars: starCount(t(`portfolio.testimonials.${set}.t3Stars`, '5')),
      detail: t(`portfolio.testimonials.${set}.t3Detail`, 'Married in Sint-Niklaas'),
    },
  ];
}

// The five star positions a review draws (0-4): the first `stars` filled,
// the rest faded
export const STAR_SLOTS = Array.from({ length: MAX_STARS }, (_, i) => i);

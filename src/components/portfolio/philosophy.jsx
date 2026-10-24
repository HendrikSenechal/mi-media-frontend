import { useTranslation } from 'react-i18next';
import { Bookmark, Heart, MessageCircle, Send } from 'lucide-react';
import { InstagramIcon } from '../general/brand-icons.jsx';
import averagerobPost from '../../assets/prtf-night/philosophy/averagerob-post.jpg';
import averagerobProfilePic from '../../assets/prtf-night/philosophy/averagerob-profile-pic.jpg';
import tagmagPost from '../../assets/prtf-night/philosophy/tagmag-post.jpg';
import tagmagProfilePic from '../../assets/prtf-night/philosophy/tagmag-profile-pic.jpg';
import ninablackPost from '../../assets/prtf-night/philosophy/ninablack-post.jpg';
import ninablackProfilePic from '../../assets/prtf-night/philosophy/ninablack-profile-pic.jpg';
import Section from '../general/section.jsx';
import ContactLink from '../general/contact-link.jsx';
import { imageProps } from '../../api/page-images.js';

// The Instagram account under the manifesto (editable in the admin; the
// @ is added here, so a typed one is dropped)
const DEFAULT_HANDLE = 'mirco_buyls';

/**
 * Philosophy
 * The "why" beat. A left-aligned manifesto statement paired with three
 * Instagram posts scattered like they were just pulled from a darkroom
 * tray - tilted, taped, lit by a warm safelight glow - straightening on
 * hover. Deliberately asymmetric so it never reads as "another 3-up grid".
 */
// `images` / `avatars`: the 3 posts and their profile pictures from the
// backend, in post order; falls back to the bundled photos
export default function Philosophy({ images = [], avatars = [] }) {
  const { t } = useTranslation();
  const handle = t('portfolio.philosophy.handle', DEFAULT_HANDLE).replace(/^@/, '').trim() || DEFAULT_HANDLE;

  const posts = [
    {
      username: t('portfolio.philosophy.p1User', 'omdathetkanaveragerob'),
      url: 'https://www.instagram.com/p/Dd6opMmDp3K/?img_index=1',
      image: averagerobPost,
      profilePic: averagerobProfilePic,
      likes: t('portfolio.philosophy.p1Likes', '1.3K'),
      caption: t(
        'portfolio.philosophy.p1Copy',
        'Setting the tone for the new uni year in Gent & Leuven 🥵📚🕺💕',
      ),
      tilt: '-rotate-6 hover:rotate-0 sm:hover:-translate-y-3',
      offset: 'sm:mt-0',
      tape: '-rotate-6 left-20',
    },
    {
      username: t('portfolio.philosophy.p2User', 'tagmag'),
      url: 'https://www.instagram.com/p/DcwURlACN3z/?img_index=1',
      image: tagmagPost,
      profilePic: tagmagProfilePic,
      likes: t('portfolio.philosophy.p2Likes', '1.9K'),
      caption: t(
        'portfolio.philosophy.p2Copy',
        'Het weer kon de pret op @tdbtomorrow niet bederven! 😛🔥',
      ),
      tilt: 'rotate-4 hover:rotate-0 sm:hover:-translate-y-4',
      offset: 'sm:mt-10 lg:mt-14',
      tape: 'rotate-3 right-8',
    },
    {
      username: t('portfolio.philosophy.p3User', 'ninablack'),
      url: 'https://www.instagram.com/p/DctagdYDURs/?img_index=1',
      image: ninablackPost,
      profilePic: ninablackProfilePic,
      likes: t('portfolio.philosophy.p3Likes', '1K'),
      caption: t(
        'portfolio.philosophy.p3Copy',
        'Mijn zaterdag in 20 foto’s, door de lens van @mirco_buyls 🌟📸',
      ),
      tilt: '-rotate-3 hover:rotate-0 sm:hover:-translate-y-3',
      offset: 'sm:mt-3 lg:mt-4',
      tape: '-rotate-2 left-24',
    },
  ];

  // Instagram handle + CTA: under the manifesto on desktop, centred under
  // the posts below lg
  const handleAndCta = (
    <>
      <div className="mt-8 flex items-center justify-center gap-3 lg:justify-start">
        <span className="h-px w-12 gold-bg opacity-60" />
        <a
          href={`https://www.instagram.com/${handle}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/40 hover:text-white/70 transition-colors"
        >
          @{handle}
        </a>
        <span className="h-px w-12 gold-bg opacity-60 lg:hidden" />
      </div>

      <ContactLink className="mt-8">
        {t('portfolio.nightlifeCta.socials', 'Boost your socials')}
      </ContactLink>
    </>
  );

  return (
    <Section id="socials" className="relative overflow-hidden text-white pt-16 sm:pt-3" bg="">
      {/* Safelight glow - the room this section lives in */}
      <div className="relative py-6 max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-10 items-start">
        {/* Manifesto column */}
        <div
          className="text-center lg:col-span-5 lg:sticky lg:top-32 lg:text-left"
          data-aos="fade-right"
          data-aos-duration="600"
        >
          <div className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.4em] uppercase gold-text">
            <div className="mb-4 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.45em]">
              <span className="h-px w-8 gold-bg opacity-50" />
              <p className="gold-text">
                {t('portfolio.philosophy.eyebrow', 'On social media')}
              </p>
              <span className="h-px w-8 gold-bg opacity-50" />
            </div>
          </div>

          <p className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black uppercase leading-[1.08] tracking-tight">
            {t(
              'portfolio.philosophy.quote',
              'Posted by the biggest names',
            )}
          </p>

          {/* Handle + CTA sit here on desktop; below lg they move under the posts */}
          <div className="hidden lg:block">{handleAndCta}</div>
        </div>

        {/* Post stack */}
        <div className="lg:col-span-7">
          <div className="flex flex-col sm:flex-row sm:items-start gap-10 sm:gap-5 lg:gap-4">
            {posts.map((post, i) => (
              <a
                key={post.url}
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                data-aos="fade-up"
                data-aos-duration="500"
                data-aos-delay={150 + i * 100}
                className={`group mx-auto block w-[70%] max-w-[16rem] sm:mx-0 sm:w-1/3 sm:max-w-none ${post.offset}`}
              >
                <div
                  className={`relative bg-[#141416] border border-white/10 shadow-xl transition-all duration-500 ease-out px-1
                    hover:shadow-[0_25px_70px_-20px_rgba(90,123,240,0.55)] ${post.tilt}`}
                >
                  {/* Tape corner */}
                  <span
                    aria-hidden="true"
                    className={`absolute -top-2 h-5 w-14 bg-gold-300/20 backdrop-blur-sm border border-white/10 z-10 ${post.tape}`}
                  />

                  {/* Post header */}
                  <div className="flex items-center gap-2 px-2.5 py-2">
                    <img
                      {...imageProps(avatars[i], post.profilePic, post.username, '24px')}
                      className="h-6 w-6 rounded-full object-cover border border-white/10"
                    />
                    <span className="text-xs font-semibold truncate">
                      {post.username}
                    </span>
                    <InstagramIcon className="ml-auto h-3 w-3 text-white/30" />
                  </div>

                  <img
                    {...imageProps(images[i], post.image, post.caption, '(min-width: 768px) 25vw, 80vw')}
                    className="w-full aspect-8/9 object-cover"
                  />

                  {/* Actions + likes */}
                  <div className="flex items-center gap-3 px-2.5 pt-2 text-sm">
                    <Heart className="h-4 w-4 transition-colors group-hover:text-gold-200" aria-hidden="true" />
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <Bookmark className="ml-auto h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="px-2.5 pt-1 pb-3 text-xs font-semibold">
                    {post.likes.toLocaleString()} {t('portfolio.philosophy.likes', 'likes')}
                  </p>
                </div>

                <p className="mt-4 text-sm text-white/60 leading-relaxed">
                  <span className="font-semibold text-white">{post.username}</span>{' '}
                  {post.caption}
                </p>
              </a>
            ))}
          </div>

          {/* Mobile/tablet: handle + CTA under the posts, centered */}
          <div className="mt-12 text-center lg:hidden" data-aos="fade-up" data-aos-duration="500">
            {handleAndCta}
          </div>
        </div>
      </div>
    </Section>
  );
}

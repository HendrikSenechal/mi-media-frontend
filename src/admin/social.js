import { FacebookIcon, GoogleIcon, InstagramIcon, LinkedinIcon, PinterestIcon, TiktokIcon, YoutubeIcon } from '../components/general/brand-icons.jsx';

// The social media planner: where a post goes, what it is and how far along

export const PLATFORMS = ['instagram', 'facebook', 'linkedin', 'tiktok', 'youtube', 'pinterest', 'google'];
export const PLATFORM_ICONS = {
  instagram: InstagramIcon,
  facebook: FacebookIcon,
  linkedin: LinkedinIcon,
  tiktok: TiktokIcon,
  youtube: YoutubeIcon,
  pinterest: PinterestIcon,
  google: GoogleIcon,
};
// The longest caption each takes (Google Business: a post's text; YouTube:
// a video's description)
export const CAPTION_LIMITS = {
  instagram: 2200,
  facebook: 63206,
  linkedin: 3000,
  tiktok: 4000,
  youtube: 5000,
  pinterest: 500,
  google: 1500,
};

// The colour says what a post is
export const CONTENT_TYPES = ['photo', 'carousel', 'video', 'story', 'text'];
export const TYPE_COLOURS = {
  photo: '#0ea5e9',
  carousel: '#8b5cf6',
  video: '#f43f5e',
  story: '#f59e0b',
  text: '#10b981',
};

// The fill says how far along it is: a suggestion striped inside, a draft a
// striped border, a confirmed post filled in
export const STATUSES = ['suggested', 'draft', 'confirmed'];

/**
 * A post's chip in its type's colour and its status's fill: inline style
 * plus the text colour class (white on a filled one).
 */
export function postLook(contentType, status) {
  // Grey without a kind (the legend's fills)
  const colour = TYPE_COLOURS[contentType] ?? '#8a8a8a';
  if (status === 'confirmed') {
    return { style: { backgroundColor: colour, border: `2px solid ${colour}` }, className: 'text-white' };
  }
  if (status === 'draft') {
    // The stripes are drawn by .striped-border (theme.css) over the transparent border
    return { style: { border: '2px solid transparent', '--post-colour': colour }, className: 'striped-border text-neutral-900 admin-dark:text-white' };
  }
  return {
    style: {
      border: '2px solid transparent',
      backgroundImage: `repeating-linear-gradient(-45deg, ${colour}66 0 5px, ${colour}1f 5px 10px)`,
    },
    className: 'text-neutral-900 admin-dark:text-white',
  };
}

/** The strictest caption limit among `platforms`: { limit, platform }, or null. */
export function captionLimit(platforms) {
  const [platform] = [...platforms].sort((a, b) => CAPTION_LIMITS[a] - CAPTION_LIMITS[b]);
  return platform ? { limit: CAPTION_LIMITS[platform], platform } : null;
}

// Every cached list and calendar of posts, to refresh after a change
export const isSocialKey = (key) => typeof key === 'string' && key.startsWith('social-posts');
// Any of the reference posts' SWR keys
export const isReferenceKey = (key) => typeof key === 'string' && key.startsWith('reference-posts');

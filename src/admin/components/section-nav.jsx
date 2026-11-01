import { useEffect, useRef, useState } from 'react';
import {
  Aperture,
  Briefcase,
  Building2,
  CalendarDays,
  CircleHelp,
  Camera,
  Church,
  Clapperboard,
  Film,
  Heart,
  Image,
  Images,
  Info,
  ListOrdered,
  Mail,
  Moon,
  PanelBottom,
  Music,
  PartyPopper,
  Quote,
  Settings2,
  Share2,
  Sparkles,
  TableOfContents,
  ThumbsUp,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

// The icon per card (its data-nav key); the name is in the admin locales
// under pages.nav. Cards without an entry get a plain photo icon.
const ICONS = {
  // Landing tiles
  event: CalendarDays,
  wedding: Heart,
  nightlife: Moon,
  contact: Mail,
  about: UserRound,
  general: Settings2,
  footer: PanelBottom,
  // About
  portrait: UserRound,
  hendrik: Camera,
  team: Users,
  bts: Aperture,
  values: Sparkles,
  faq: CircleHelp,
  // Portfolio pages
  hero: Image,
  intro: Info,
  'work-festival': Music,
  'work-nightlife': Moon,
  'work-event': CalendarDays,
  'work-corporate': Building2,
  'work-ceremony': Church,
  'work-reception': PartyPopper,
  process: ListOrdered,
  'why-us': ThumbsUp,
  testimonials: Quote,
  socials: Share2,
  services: Briefcase,
  'video-covers': Clapperboard,
  videos: Film,
};

// Same line as the preview follow: the card that has passed a third of the
// window is the current one
const ACTIVE_LINE = 1 / 3;

const capitalize = (key) => key.charAt(0).toUpperCase() + key.slice(1);

/**
 * The cards in the editor ([data-nav]) in order, the one in view, and a
 * function that scrolls the editor to a card. The cards are read from the
 * page twice a second, so it keeps up when they load or change.
 */
function useSectionNav(editorRef) {
  const [keys, setKeys] = useState([]);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const update = () => {
      const editor = editorRef.current;
      if (!editor) return;
      const cards = [...editor.querySelectorAll('[data-nav]')];
      // A key once, at its first card (the slot cards of one section)
      const next = [...new Set(cards.map((card) => card.dataset.nav))];
      setKeys((current) => (current.join() === next.join() ? current : next));

      const line = window.innerHeight * ACTIVE_LINE;
      let current = cards[0]?.dataset.nav ?? null;
      for (const card of cards) {
        if (card.getBoundingClientRect().top > line) break;
        current = card.dataset.nav;
      }
      setActive(current);
    };

    update();
    const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  }, [editorRef]);

  const scrollTo = (key) => {
    const card = editorRef.current?.querySelector(`[data-nav="${key}"]`);
    if (!card) return;
    setActive(key);
    // The card's top under the sticky top bar (56px), with the editor's own
    // 24px of space above it
    card.style.scrollMarginTop = '5rem';
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return { keys, active, scrollTo };
}

// One square button: the card's icon and its one-word name
function NavButton({ navKey, active, onClick }) {
  const { t } = useTranslation(ADMIN_NS);
  const Icon = ICONS[navKey] ?? Images;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'true' : undefined}
      className={`flex size-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-item text-[11px] font-semibold leading-none transition-colors ${
        active
          ? 'bg-gold-gradient text-(color:--admin-on-accent)'
          : 'text-neutral-600 admin-dark:text-neutral-300 hover:bg-neutral-100 admin-dark:hover:bg-white/10'
      }`}
    >
      <Icon className="size-5" />
      <span className="max-w-full truncate px-1">{t(`pages.nav.${navKey}`, { defaultValue: capitalize(navKey) })}</span>
    </button>
  );
}

/**
 * Below 1280px (where the card is hidden): a floating button at the bottom
 * right that opens the same buttons in a column above it. Choosing one
 * scrolls to its card and closes the panel; so do a click outside it and
 * Escape.
 */
function FloatingSectionNav({ keys, active, scrollTo }) {
  const { t } = useTranslation(ADMIN_NS);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const label = t(open ? 'pages.nav.close' : 'pages.nav.open');
  const ToggleIcon = open ? X : TableOfContents;

  return (
    <div ref={rootRef} className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-3 xl:hidden">
      {open && (
        <nav
          aria-label={t('pages.nav.label')}
          className="admin-menu-in max-h-[calc(100vh-10rem)] overflow-y-auto rounded-card bg-white admin-dark:bg-neutral-800 p-2 shadow-xl ring-1 ring-black/5 admin-dark:ring-white/10"
        >
          <ul className="flex flex-col gap-1.5">
            {keys.map((key) => (
              <li key={key}>
                <NavButton
                  navKey={key}
                  active={key === active}
                  onClick={() => {
                    setOpen(false);
                    scrollTo(key);
                  }}
                />
              </li>
            ))}
          </ul>
        </nav>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={label}
        title={label}
        className="flex size-14 cursor-pointer items-center justify-center rounded-full bg-gold-gradient text-(color:--admin-on-accent) shadow-lg transition hover:scale-105"
      >
        <ToggleIcon className="size-6" />
      </button>
    </div>
  );
}

/**
 * Buttons that jump to each card in the editor (`editorRef`), with the card
 * in view highlighted: a thin card next to the editor from 1280px (where it
 * leaves the editor room enough), a floating button below that.
 */
export default function SectionNav({ editorRef }) {
  const { t } = useTranslation(ADMIN_NS);
  const { keys, active, scrollTo } = useSectionNav(editorRef);

  if (keys.length === 0) return null;

  return (
    <>
      <nav
        aria-label={t('pages.nav.label')}
        className="hidden max-h-[calc(100vh-6.5rem)] shrink-0 overflow-y-auto rounded-card bg-white admin-dark:bg-neutral-800 p-2 shadow-sm xl:sticky xl:top-20 xl:block"
      >
        <ul className="flex flex-col gap-1.5">
          {keys.map((key) => (
            <li key={key}>
              <NavButton navKey={key} active={key === active} onClick={() => scrollTo(key)} />
            </li>
          ))}
        </ul>
      </nav>
      <FloatingSectionNav keys={keys} active={active} scrollTo={scrollTo} />
    </>
  );
}

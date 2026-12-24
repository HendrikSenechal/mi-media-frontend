import { createContext, Fragment, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import useSWR from 'swr';
import useSWRMutation from 'swr/mutation';
import { Film, ImagePlus, Pencil, TriangleAlert, Upload, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import Loader from '../components/loader.jsx';
import ErrorMessage from '../components/error-message.jsx';
import PagePreview from '../components/page-preview.jsx';
import ListCard from '../components/list-card.jsx';
import VisibilityToggle from '../components/visibility-toggle.jsx';
import SectionNav from '../components/section-nav.jsx';
import ImageEditDialog from '../components/image-edit-dialog.jsx';
import PageTexts, { TextFields, TextGroupForm, TextsSaveBar } from '../components/page-texts.jsx';
import { textGroupLabel, usePageTexts, useTextsForm } from '../components/page-texts-data.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useConfirm } from '../contexts/confirm.js';

// Where each editable page lives on the public site (after /<lang>/)
const PUBLIC_PATHS = {
  home: '',
  about: 'about',
  nightlife: 'foto/nightlife',
  event: 'foto/event',
  wedding: 'foto/wedding',
};

// Texts that belong to photos, per page and photo section. `group`: the
// whole section's texts, under its photos (a gallery and its title).
// `slots`: one card per slot, the photo next to its own texts (slot 1 =
// first group, ...), like the landing tiles. Texts not listed here get
// their own cards under "Texts".
const LINKED_TEXTS = {
  home: {
    sections: { tiles: { slots: ['event', 'wedding', 'nightlife', 'contact', 'about'] } },
    // Text groups shown first, right under the page's title card
    topTexts: ['general'],
  },
  nightlife: {
    sections: {
      hero: { group: 'hero' },
      intro: { group: 'intro' },
      'work-festival': { group: 'workFestival' },
      'work-nightlife': { group: 'workNightlife' },
    },
    // Cards that hold several photo sections with their texts: the general
    // texts on top, then one block per part. The Instagram polaroids: per
    // post its photo, the profile picture and the caption
    combined: {
      socials: {
        group: 'philosophy',
        photos: [
          { section: 'socials', label: 'pages.combined.post' },
          { section: 'social-avatars', label: 'pages.combined.avatar' },
        ],
        parts: ['post1', 'post2', 'post3'],
        // Dutch and English next to each other as soon as there's room
        sideBySide: true,
      },
      // The same for the services: general texts, then per service its
      // photo, title and description
      services: {
        group: 'services',
        photos: [{ section: 'services', label: 'pages.combined.post' }],
        parts: ['service1', 'service2', 'service3', 'service4'],
      },
      // And the videos: general texts, then per video its cover, the video
      // file and its title and label
      'video-covers': {
        group: 'video',
        photos: [
          { section: 'video-covers', label: 'pages.combined.cover' },
          { section: 'videos', label: 'pages.combined.video' },
        ],
        parts: ['video1', 'video2', 'video3'],
        sideBySide: true,
        // Its button in the section menu (section-nav.jsx)
        nav: 'videos',
      },
    },
  },
  // Corporate & event: the same structure as nightlife
  event: {
    sections: {
      hero: { group: 'hero' },
      intro: { group: 'intro' },
      'work-event': { group: 'workEvent' },
      'work-corporate': { group: 'workCorporate' },
    },
    combined: {
      // General texts, then per service its photo, title and description
      services: {
        group: 'services',
        photos: [{ section: 'services', label: 'pages.combined.post' }],
        parts: ['service1', 'service2', 'service3', 'service4', 'service5', 'service6'],
      },
      // General texts, then per video its cover, the video file and texts
      'video-covers': {
        group: 'video',
        photos: [
          { section: 'video-covers', label: 'pages.combined.cover' },
          { section: 'videos', label: 'pages.combined.video' },
        ],
        parts: ['video1', 'video2', 'video3'],
        sideBySide: true,
        nav: 'videos',
      },
    },
  },  // Wedding: the same structure, plus two sections without photos
  wedding: {
    sections: {
      hero: { group: 'hero' },
      'work-ceremony': { group: 'workCeremony' },
      'work-reception': { group: 'workReception' },
    },
    combined: {
      // The day in five moments: general texts, then per moment its photo
      // and texts
      process: {
        group: 'process',
        photos: [{ section: 'process', label: 'pages.combined.post' }],
        parts: ['step1', 'step2', 'step3', 'step4', 'step5'],
      },
    },
    // Cards with texts only (no photos), shown right after the section in
    // `after` so the editor keeps the page's order. Same layout as a
    // combined card: general texts, then one block per part.
    textCards: {
      'why-us': {
        group: 'whyUs',
        parts: ['reason1', 'reason2', 'reason3', 'reason4'],
        after: 'work-ceremony',
      },
      testimonials: {
        group: 'testimonials',
        parts: ['review1', 'review2', 'review3'],
        after: 'work-reception',
      },
    },
  },  // About us: the story, Hendrik, the team (a photo per member), then
  // values and reviews (texts only), behind the scenes, and the FAQ
  about: {
    sections: {
      portrait: { group: 'intro' },
      hendrik: { group: 'hendrik' },
    },
    combined: {
      // The members are a list (`list`, the backend's page lists): they can
      // be added and removed, each with its own photo in the team section
      team: {
        group: 'team',
        photos: [{ section: 'team', label: 'pages.combined.post' }],
        list: 'team',
        sideBySide: true,
      },
      // Behind the scenes: general texts, then per photo its caption
      bts: {
        group: 'bts',
        photos: [{ section: 'bts', label: 'pages.combined.post' }],
        parts: ['photo1', 'photo2', 'photo3', 'photo4', 'photo5'],
        sideBySide: true,
      },
    },
    textCards: {
      values: { group: 'values', parts: ['value1', 'value2', 'value3'], after: 'team' },
      testimonials: { group: 'testimonials', parts: ['review1', 'review2', 'review3'], after: 'team' },
      // The questions are a list: they can be added and removed
      faq: { group: 'faq', list: 'faq', after: 'bts' },
    },
  },
};

// Every text group shown with photos on a page
const linkedGroups = (page) => [
  ...Object.values(LINKED_TEXTS[page]?.sections ?? {}).flatMap((link) => link.slots ?? [link.group]),
  ...[...Object.values(LINKED_TEXTS[page]?.combined ?? {}), ...Object.values(LINKED_TEXTS[page]?.textCards ?? {})].flatMap(
    (combo) => [combo.group, ...(combo.parts ?? [])],
  ),
];

// Where a section sits on its public page, for "show in preview".
// `null` is the top of the page; sections without an entry have no button.
const SECTION_TARGETS = {
  home: {
    tiles: null,
    // Per tile (LINKED_TEXTS slots): its slide in the mobile reel. These
    // ids only exist on mobile, so on desktop (where the tiles fit on one
    // screen) the preview stays at the top.
    event: '#landing-event',
    wedding: '#landing-wedding',
    nightlife: '#landing-nightlife',
    contact: '#landing-contact',
    about: '#landing-about',
  },
  about: {
    portrait: null,
    hendrik: '#hendrik',
    team: '#team',
    // The cards without photos (LINKED_TEXTS textCards)
    values: '#values',
    testimonials: '#reviews',
    bts: '#bts',
    faq: '#faq',
  },
  nightlife: {
    hero: null,
    intro: '#intro',
    'work-festival': '#work-festival',
    socials: '#socials',
    'social-avatars': '#socials',
    services: '#services',
    'work-nightlife': '#work-nightlife',
    'video-covers': '#video',
    videos: '#video',
  },
  event: {
    hero: null,
    intro: '#services',
    'work-event': '#work-event',
    services: '#book',
    'work-corporate': '#work-corporate',
    'video-covers': '#video',
    videos: '#video',
  },
  wedding: {
    hero: null,
    process: '#process',
    'work-ceremony': '#work-ceremony',
    // The cards without photos (LINKED_TEXTS textCards)
    'why-us': '#why-us',
    'work-reception': '#work-reception',
    testimonials: '#testimonials',
  },
};

// The same for the text groups that have a card of their own (not shown
// with photos), so the preview follows them too while scrolling
const TEXT_TARGETS = {
  home: { general: null, footer: '#footer' },
  nightlife: {},
};

// The preview target as a data attribute: '' for the top of the page,
// undefined (no attribute) when the card has no place on the page
const previewAttr = (targets, key) => (targets && key in targets ? (targets[key] ?? '') : undefined);

// While scrolling the editor, the card that has passed this line (a third
// of the window from the top) decides where the preview shows the page. In
// the last screen of the editor the cards can't reach it any more, so
// there the line moves down with the scroll, to the bottom of the window
// at the very end.
const FOLLOW_LINE = 1 / 3;

// How often the editor checks which card is at the line (ms)
const FOLLOW_INTERVAL = 150;

// The element that scrolls the editor: its nearest scrollable ancestor, or
// the page itself
function scrollParent(el) {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return document.scrollingElement;
}

/**
 * Makes the preview follow the editor: when another card ([data-preview])
 * has passed the line, `onTarget` gets its place on the page (a selector,
 * or null for the top). Only on a change, so cards that share a place (the
 * service cards) don't make the preview jump. Checked on an interval
 * rather than on scroll events, so it works however the editor scrolls
 * (wheel, scrollbar, keyboard, the page or a panel).
 */
function usePreviewFollow(containerRef, onTarget, resetKey) {
  const onTargetRef = useRef(onTarget);
  useEffect(() => {
    onTargetRef.current = onTarget;
  });

  useEffect(() => {
    let current;

    const followLine = (scroller) => {
      const line = window.innerHeight * FOLLOW_LINE;
      if (!scroller) return line;
      const view = scroller.clientHeight;
      const toBottom = scroller.scrollHeight - scroller.scrollTop - view;
      if (toBottom >= view) return line;
      return line + (window.innerHeight - line) * (1 - Math.max(0, toBottom) / view);
    };

    const update = () => {
      const container = containerRef.current;
      if (!container) return;
      const cards = container.querySelectorAll('[data-preview]');
      const line = followLine(scrollParent(container));
      let active = cards[0];
      for (const card of cards) {
        if (card.getBoundingClientRect().top > line) break;
        active = card;
      }
      if (!active || active.dataset.preview === current) return;
      current = active.dataset.preview;
      onTargetRef.current(current || null);
    };

    const timer = setInterval(update, FOLLOW_INTERVAL);
    return () => clearInterval(timer);
  }, [containerRef, resetKey]);
}

// Same limits as the backend, per section kind
const KINDS = {
  image: {
    accept: 'image/jpeg,image/png,image/webp,image/avif,image/gif',
    isType: (file) => file.type.startsWith('image/'),
    maxSize: 10 * 1024 * 1024,
  },
  video: {
    accept: 'video/mp4,video/webm',
    isType: (file) => ['video/mp4', 'video/webm'].includes(file.type),
    maxSize: 100 * 1024 * 1024,
  },
};

// Photos and videos share one tile height; a photo tile is square, a video
// tile takes the video's own aspect ratio (read from its metadata), so the
// video fills it exactly: no bars, no cropping. The size is worked out per
// card so a row of photos fills the card's full width.
const MIN_TILE = 140; // px; lower it for smaller tiles, more per row
const TILE_GAP = 12; // px, matches gap-3
const DEFAULT_VIDEO_RATIO = 9 / 16;

/**
 * Tile size that fills `ref`'s width with as many tiles of at least
 * MIN_TILE as fit. `poll` also re-measures twice a second: the shared size
 * must never stay stale, e.g. when a scrollbar appears and some browsers
 * don't report the narrower width.
 */
function useTileSize(ref, { poll = false } = {}) {
  const [size, setSize] = useState(MIN_TILE);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const update = (width) => {
      if (!width) return;
      const perRow = Math.max(1, Math.floor((width + TILE_GAP) / (MIN_TILE + TILE_GAP)));
      // Rounded down, so the row never ends up a pixel too wide and wraps
      setSize(Math.floor((width - (perRow - 1) * TILE_GAP) / perRow));
    };

    const measure = () => update(el.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width));
    observer.observe(el);
    const timer = poll ? setInterval(measure, 500) : 0;

    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [ref, poll]);

  return size;
}

// One tile size for the whole editor, the size the work sections' photos
// get (a row of them fills a card), so every photo on the page is as big
const TileSizeContext = createContext(null);

const formatSize = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);

// A photo has alt text when both languages are filled in
const hasAlt = (media) => Boolean(media?.alt && media?.altEn);

function Slot({ kind, position, item, progress, size, onUpload, onRemove, onEdit }) {
  const { t } = useTranslation(ADMIN_NS);
  const inputRef = useRef(null);
  const [videoRatio, setVideoRatio] = useState(DEFAULT_VIDEO_RATIO);
  const busy = progress !== undefined;
  const isVideo = kind === 'video';

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so choosing the same file again still triggers
    if (file) onUpload(position, file);
  };

  const pick = () => inputRef.current?.click();

  const handleMetadata = (e) => {
    const { videoWidth, videoHeight } = e.currentTarget;
    if (videoWidth && videoHeight) setVideoRatio(videoWidth / videoHeight);
  };

  const removeLabel = t(isVideo ? 'pages.removeVideoNumber' : 'pages.removePhotoNumber', { position });

  return (
    <div className="inline-flex flex-col gap-1">
      <div
        className={`group relative overflow-hidden rounded-item border border-neutral-200 admin-dark:border-neutral-700 ${
          isVideo ? 'bg-neutral-950' : 'bg-neutral-50 admin-dark:bg-neutral-900'
        }`}
        style={isVideo ? { height: size, width: Math.round(size * videoRatio) } : { height: size, width: size }}
      >
        <input ref={inputRef} type="file" accept={KINDS[kind].accept} onChange={handleChange} className="hidden" />

        {item && isVideo && (
          <video
            src={item.media.url}
            controls
            preload="metadata"
            playsInline
            onLoadedMetadata={handleMetadata}
            className="h-full w-full object-contain"
          />
        )}

        {item && !isVideo && (
          <>
            {/* The smallest WebP copy is plenty for a tile */}
            {/* The whole photo opens the edit dialog (replace, remove, alt text) */}
            <button
              type="button"
              onClick={() => onEdit(position)}
              disabled={busy}
              aria-label={t('pages.edit.open', { position })}
              className="peer/edit block h-full w-full cursor-pointer"
            >
              <img src={item.media.variants?.[0]?.url ?? item.media.url} alt={item.media.alt ?? ''} loading="lazy" className="h-full w-full object-cover" />
            </button>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover:opacity-100 peer-focus-visible/edit:opacity-100">
              <span className="flex items-center gap-1.5 rounded-full bg-white admin-dark:bg-neutral-800 px-3 py-1.5 text-sm font-semibold text-neutral-900 admin-dark:text-neutral-100 shadow">
                <Pencil className="size-4" />
                {t('pages.edit.hover')}
              </span>
            </div>
          </>
        )}

        {item && (
          // Top-right corner, so a video's own controls at the bottom stay free
          <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
            {isVideo && (
              <button
                type="button"
                onClick={pick}
                disabled={busy}
                title={t('pages.replace')}
                aria-label={t('pages.replace')}
                className="cursor-pointer rounded-full bg-black/40 p-1 text-white/80 transition hover:bg-gold-300 hover:text-(color:--admin-on-accent)"
              >
                <Upload className="size-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onRemove(position)}
              disabled={busy}
              title={t(isVideo ? 'pages.removeVideo' : 'pages.removePhoto')}
              aria-label={removeLabel}
              className="cursor-pointer rounded-full bg-black/40 p-1 text-white/80 transition hover:bg-red-600 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {!item && (
          <button
            type="button"
            onClick={pick}
            disabled={busy}
            className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-neutral-300 admin-dark:border-neutral-600 px-1 text-center text-sm text-neutral-400 transition hover:border-gold-300 hover:text-gold-300"
          >
            {isVideo ? <Film className="size-6" /> : <ImagePlus className="size-6" />}
            {t(isVideo ? 'pages.chooseVideo' : 'pages.choosePhoto')}
          </button>
        )}

        <span
          className="pointer-events-none absolute top-1.5 left-1.5 flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-xs font-semibold text-white"
        >
          {isVideo && <Film className="size-3" />}
          {position}
        </span>

        {item && !isVideo && !hasAlt(item.media) && (
          <span
            title={t('pages.alt.missing')}
            className="pointer-events-none absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-md bg-amber-600 admin-dark:bg-amber-400 px-1.5 py-0.5 text-[11px] font-semibold text-white"
          >
            <TriangleAlert className="size-3" />
            {t('pages.alt.badge')}
          </span>
        )}

        {busy && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 admin-dark:bg-neutral-900/80 px-3">
            <span className="text-center text-xs font-semibold text-neutral-700 admin-dark:text-neutral-200">{t('pages.uploading', { percent: progress })}</span>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 admin-dark:bg-neutral-700">
              <div className="h-full bg-gold-300 transition-[width]" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
      </div>

      {isVideo && item && (
        // w-0 min-w-full: the caption never makes the tile wider than the video
        <span className="w-0 min-w-full truncate text-xs text-neutral-500 admin-dark:text-neutral-400" title={item.media.originalName}>
          {formatSize(item.media.sizeBytes)} · {item.media.contentType.replace('video/', '').toUpperCase()}
        </span>
      )}
    </div>
  );
}

// `only` limits the card to some slots (one landing tile), with its own
// `title`. `children` (texts that belong to the photos) sit next to the
// slots when `beside` is set, otherwise under them.
// `embedded`: inside another card (the combined socials card), without a
// card of its own and with just a small label.
// `headerExtra`: more controls in the header (the visibility switch)
function SectionCard({ page, section, items, onChanged, only, title, beside = false, children, previewTarget, navKey, headerExtra, embedded = false }) {
  const { t } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const [progress, setProgress] = useState({});
  const [error, setError] = useState(null);
  // Position of the photo open in the edit dialog
  const [editPosition, setEditPosition] = useState(null);
  const { trigger: upload } = useSWRMutation(`pages/${page}/sections/${section.section}`, api.putFile);
  const { trigger: remove } = useSWRMutation(`pages/${page}/sections/${section.section}`, api.deleteById);
  const kind = section.kind ?? 'image';
  const isVideo = kind === 'video';
  const gridRef = useRef(null);
  // The editor's shared tile size; this card's own fit outside the editor
  const sharedSize = useContext(TileSizeContext);
  const fittedSize = useTileSize(gridRef);
  const tileSize = sharedSize ?? fittedSize;

  // A page-specific text (pages.sections.<page>.<section>) wins over the shared one
  const keys = (field) => [`pages.sections.${page}.${section.section}.${field}`, `pages.sections.${section.section}.${field}`];
  const label = title ?? t(keys('label'), { defaultValue: section.label });
  const description = title ? '' : t(keys('description'), { defaultValue: section.description ?? '' });

  // Fixed sections show every slot; open lists show their files plus one empty slot
  const byPosition = Object.fromEntries(items.map((item) => [item.position, item]));
  const lastPosition = Math.max(0, ...items.map((item) => item.position));
  const slotCount = section.size ?? lastPosition + 1;
  const positions = only ?? Array.from({ length: slotCount }, (_, i) => i + 1);
  const shownItems = only ? items.filter((item) => only.includes(item.position)) : items;

  const setSlotProgress = (position, value) => setProgress((p) => {
    const next = { ...p };
    if (value === undefined) delete next[position];
    else next[position] = value;
    return next;
  });

  const run = async (position, action) => {
    setError(null);
    setSlotProgress(position, 0);

    try {
      await action();
      await onChanged();
    } catch (err) {
      setError(err);
    } finally {
      setSlotProgress(position, undefined);
    }
  };

  const handleUpload = (position, file) => {
    if (!KINDS[kind].isType(file)) {
      setError(t(isVideo ? 'pages.wrongTypeVideo' : 'pages.wrongType'));
      return;
    }
    if (file.size > KINDS[kind].maxSize) {
      setError(t(isVideo ? 'pages.tooLargeVideo' : 'pages.tooLarge'));
      return;
    }

    run(position, () => upload({ path: position, file, onProgress: (value) => setSlotProgress(position, value) }));
  };

  const saveAlt = async ({ alt, altEn }) => {
    await api.patch(`pages/${page}/sections/${section.section}`, { arg: { id: editPosition, alt, altEn } });
    await onChanged();
    setEditPosition(null);
  };

  const missingAlt = isVideo ? 0 : shownItems.filter((item) => !hasAlt(item.media)).length;

  const handleRemove = async (position) => {
    const confirmKey = isVideo ? 'pages.removeVideoConfirm' : 'pages.removeConfirm';
    if (!(await confirm({ message: t(confirmKey, { position, section: label }), confirmLabel: t('common.delete') }))) return;
    run(position, () => remove(position));
  };

  return (
    <section data-preview={previewTarget} data-nav={embedded ? undefined : navKey} className={embedded ? '' : 'rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm'}>
      {embedded ? (
        <p className="mb-2 text-sm font-semibold">{label}</p>
      ) : (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold">{label}</h3>
            {description && <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{description}</p>}
          </div>
          <span className="flex flex-wrap items-center gap-3 text-sm text-neutral-500 admin-dark:text-neutral-400">
            {missingAlt > 0 && (
              <span className="flex items-center gap-1 text-amber-600 admin-dark:text-amber-400">
                <TriangleAlert className="size-3.5" />
                {t('pages.alt.missingCount', { count: missingAlt })}
              </span>
            )}
            {!only && (section.size
              ? t(isVideo ? 'pages.videoCountOf' : 'pages.photoCountOf', { count: items.length, size: section.size })
              : t(isVideo ? 'pages.videoCount' : 'pages.photoCount', { count: items.length }))}
            {headerExtra}
          </span>
        </div>
      )}

      {error && <div className="mb-4"><ErrorMessage error={error} /></div>}

      <div className={children && beside ? 'grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)]' : ''}>
        <div ref={gridRef} className="flex flex-wrap items-start gap-3">
          {positions.map((position) => (
            <Slot
              key={position}
              kind={kind}
              position={position}
              item={byPosition[position]}
              progress={progress[position]}
              size={tileSize}
              onUpload={handleUpload}
              onRemove={handleRemove}
              onEdit={(position) => {
                setError(null);
                setEditPosition(position);
              }}
            />
          ))}
        </div>
        {children && (beside ? children : <div className="mt-6 border-t border-neutral-200 admin-dark:border-neutral-700 pt-6">{children}</div>)}
      </div>

      {/* Closes by itself when the photo is removed; starts over (key) when it's replaced */}
      {editPosition !== null && byPosition[editPosition] && (
        <ImageEditDialog
          key={byPosition[editPosition].media.id}
          media={byPosition[editPosition].media}
          title={`${label} · ${t('pages.photoNumber', { position: editPosition })}`}
          accept={KINDS[kind].accept}
          progress={progress[editPosition]}
          error={error}
          onCancel={() => setEditPosition(null)}
          onSaveAlt={saveAlt}
          onReplace={(file) => handleUpload(editPosition, file)}
          onRemove={() => handleRemove(editPosition)}
        />
      )}
    </section>
  );
}

// Several photo sections and their texts in one card (LINKED_TEXTS
// `combined`): the general texts on top, then one block per part with its
// photo from each section (slot n for part n) and its own texts.

// Card header: the general group's name, and `extra` controls next to it
// (the visibility switch)
function CombinedHeader({ page, combo, extra }) {
  const { t } = useTranslation(ADMIN_NS);

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-lg font-bold">{textGroupLabel(t, page, combo.group)}</h3>
      {extra}
    </div>
  );
}

/**
 * Tile size for a row of tiles that must stay on one line: the shared size
 * when they fit, smaller when they don't. The row's tiles are measured (a
 * video tile is as wide as its own aspect ratio), so it also adapts once a
 * video's size is known. Re-measured on an interval, like useTileSize.
 */
function useRowTileSize(rowRef, sharedSize) {
  const [size, setSize] = useState(sharedSize);
  const sizeRef = useRef(size);
  sizeRef.current = size;

  useEffect(() => {
    const update = () => {
      const row = rowRef.current;
      if (!row || !sharedSize) return;
      const tiles = [...row.children];
      const used = tiles.reduce((sum, tile) => sum + tile.offsetWidth, 0);
      if (!used) return;
      // The row's width in tile sizes (e.g. 1 + 16/9 for a cover next to a
      // landscape video), then the size that fills the room left by the gaps
      const units = used / sizeRef.current;
      const room = row.clientWidth - TILE_GAP * (tiles.length - 1);
      const next = Math.max(1, Math.floor(Math.min(sharedSize, room / units)));
      setSize((current) => (current === next ? current : next));
    };

    update();
    const timer = setInterval(update, 300);
    return () => clearInterval(timer);
  }, [rowRef, sharedSize]);

  return size;
}

// The photos of part `i`: its slot in each of the combo's sections, always
// next to each other (smaller when the part is too narrow for both)
function PartPhotos({ page, combo, i, sectionsByName, content, onChanged }) {
  const { t } = useTranslation(ADMIN_NS);
  const rowRef = useRef(null);
  const size = useRowTileSize(rowRef, useContext(TileSizeContext));

  return (
    <TileSizeContext.Provider value={size}>
      <div ref={rowRef} className="flex items-start gap-3">
        {combo.photos.map((photo) =>
          sectionsByName[photo.section] ? (
            <SectionCard
              key={photo.section}
              embedded
              page={page}
              section={sectionsByName[photo.section]}
              items={content.sections[photo.section] ?? []}
              only={[i + 1]}
              title={t(photo.label)}
              onChanged={onChanged}
            />
          ) : null,
        )}
      </div>
    </TileSizeContext.Provider>
  );
}

// The general texts on top, the parts side by side (the posts, services
// and videos), and one save button for every text in the card
function CombinedCard({ page, combo, sectionsByName, content, texts, onChanged, onTextsSaved, previewTarget, navKey, headerExtra }) {
  const { t } = useTranslation(ADMIN_NS);
  const groupFields = (name) => texts.groups.find((g) => g.name === name)?.fields ?? [];
  const form = useTextsForm(page, [combo.group, ...combo.parts].flatMap(groupFields), onTextsSaved);
  // Two columns from a 512px wide card, then four parts in a row of four,
  // three or six in rows of three
  const wide = combo.parts.length === 4 ? '@4xl:grid-cols-4' : '@4xl:grid-cols-3';

  return (
    <section data-preview={previewTarget} data-nav={navKey} className="@container rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <CombinedHeader page={page} combo={combo} extra={headerExtra} />
      <TextFields fields={groupFields(combo.group)} form={form} sideBySide={combo.sideBySide} />

      {combo.parts.length > 0 && (
        <div className={`mt-6 grid gap-4 @lg:grid-cols-2 ${wide}`}>
          {combo.parts.map((part, i) => (
          // A card per part, on a slightly lighter background than the card
          // around it (no border)
            <div key={part} className="@container flex flex-col gap-4 rounded-item bg-neutral-50 admin-dark:bg-white/5 p-4">
              <h4 className="font-bold">{textGroupLabel(t, page, part)}</h4>
              {combo.photos?.length > 0 && (
                <PartPhotos page={page} combo={combo} i={i} sectionsByName={sectionsByName} content={content} onChanged={onChanged} />
              )}
              <TextFields fields={groupFields(part)} form={form} sideBySide={combo.sideBySide} />
            </div>
          ))}
        </div>
      )}

      <TextsSaveBar form={form} />
    </section>
  );
}

// One group per kind, so photos and videos never mix on screen. Sections
// with texts (LINKED_TEXTS) show them with their photos once the texts
// have loaded.
// Sections that are shown inside a combined card of another section
const isInCombinedCard = (page, name) =>
  Object.entries(LINKED_TEXTS[page]?.combined ?? {}).some(
    ([key, combo]) => key !== name && combo.photos.some((photo) => photo.section === name),
  );

// `allSections`: every section of the page, of both kinds, since a combined
// card can hold photos and videos (the video covers and their videos)
function KindGroup({ page, sections, allSections, content, texts, onChanged, onTextsSaved }) {
  const { t } = useTranslation(ADMIN_NS);
  // Nothing to show when every section here sits in a combined card elsewhere
  if (sections.length === 0 || (texts.loaded && sections.every((s) => isInCombinedCard(page, s.section)))) return null;

  const config = LINKED_TEXTS[page];

  const textsOf = (name) => {
    const group = texts.groups.find((g) => g.name === name);
    return group ? <TextGroupForm bare page={page} group={name} fields={group.fields} onSaved={onTextsSaved} /> : null;
  };

  const sectionsByName = Object.fromEntries(allSections.map((s) => [s.section, s]));

  // The switch that hides the section of `group` on the site, when it has one
  const toggleFor = (group) =>
    texts.toggles?.[group] ? <VisibilityToggle page={page} field={texts.toggles[group]} onSaved={onTextsSaved} /> : null;

  // A card with a list (LINKED_TEXTS `list`): its items can be added and
  // removed; with photos, each item has its own slot in `photos[0]`
  const listCard = (key, combo) => {
    const photoSection = combo.photos?.[0]?.section;
    const photoItems = photoSection ? content.sections[photoSection] ?? [] : [];
    return (
      <ListCard
        key={`${page}-${key}`}
        page={page}
        combo={combo}
        texts={texts}
        header={<CombinedHeader page={page} combo={combo} extra={toggleFor(combo.group)} />}
        photoSlots={photoItems.map((item) => item.position)}
        renderPhoto={
          photoSection && sectionsByName[photoSection]
            ? (slot) => (
              <SectionCard
                embedded
                page={page}
                section={sectionsByName[photoSection]}
                items={photoItems}
                only={[slot]}
                title={t(combo.photos[0].label)}
                onChanged={onChanged}
              />
            )
            : undefined
        }
        onSaved={onTextsSaved}
        previewTarget={previewAttr(SECTION_TARGETS[page], key)}
        navKey={key}
      />
    );
  };

  // The cards with texts only that follow `name` (LINKED_TEXTS textCards)
  const textCardsAfter = (name) =>
    texts.loaded
      ? Object.entries(config?.textCards ?? {})
        .filter(([, card]) => card.after === name)
        .map(([key, card]) => card.list ? listCard(key, card) : (
          <CombinedCard
            key={`${page}-${key}`}
            page={page}
            combo={card}
            sectionsByName={{}}
            content={content}
            texts={texts}
            onChanged={onChanged}
            onTextsSaved={onTextsSaved}
            headerExtra={toggleFor(card.group)}
            previewTarget={previewAttr(SECTION_TARGETS[page], key)}
            navKey={key}
          />
        ))
      : [];

  const renderSection = (section) => {
    if (texts.loaded && config?.combined) {
      // The first section of a combined card renders the whole card;
      // its other sections are part of it
      const combo = config.combined[section.section];
      if (combo?.list) return listCard(section.section, combo);
      if (combo) {
        return (
          <CombinedCard
            key={`${page}-${section.section}`}
            page={page}
            combo={combo}
            sectionsByName={Object.fromEntries(allSections.map((s) => [s.section, s]))}
            content={content}
            texts={texts}
            onChanged={onChanged}
            onTextsSaved={onTextsSaved}
            headerExtra={toggleFor(combo.group)}
            previewTarget={previewAttr(SECTION_TARGETS[page], section.section)}
            navKey={combo.nav ?? section.section}
          />
        );
      }
      if (isInCombinedCard(page, section.section)) return null;
    }

    const link = texts.loaded ? config?.sections[section.section] : undefined;
    const common = {
      page,
      section,
      items: content.sections[section.section] ?? [],
      onChanged,
      // The switch of the section's linked texts (Hendrik)
      headerExtra: link?.group ? toggleFor(link.group) : null,
      previewTarget: previewAttr(SECTION_TARGETS[page], section.section),
      navKey: section.section,
    };

    // One card per slot, each photo next to its own texts
    if (link?.slots) {
      return link.slots.map((name, i) => (
        <SectionCard
          key={`${page}-${section.section}-${name}`}
          {...common}
          // A slot with a place of its own on the page (SECTION_TARGETS)
          {...(name in (SECTION_TARGETS[page] ?? {}) ? { previewTarget: previewAttr(SECTION_TARGETS[page], name) } : {})}
          only={[i + 1]}
          title={textGroupLabel(t, page, name)}
          navKey={name}
          beside
        >
          {textsOf(name)}
        </SectionCard>
      ));
    }

    return (
      <SectionCard key={`${page}-${section.section}`} {...common}>
        {link?.group ? textsOf(link.group) : null}
      </SectionCard>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {sections.map((section) => (
        <Fragment key={section.section}>
          {renderSection(section)}
          {textCardsAfter(section.section)}
        </Fragment>
      ))}
    </div>
  );
}

export default function PagesPage() {
  const { t } = useTranslation(ADMIN_NS);
  const { data: definitions, error: definitionsError } = useSWR('pages', api.getById);
  // The page comes from the URL (/nl/paginas/nightlife), chosen in the
  // sidebar's Pages menu
  const { lang, page: pageParam } = useParams();
  const definition = definitions?.find((d) => d.page === pageParam);
  const page = definition?.page;
  const { data: content, error: contentError, mutate } = useSWR(page ? `pages/${page}` : null, api.getById);
  // Bumped after every change, so the preview reloads with the new files
  const [previewVersion, setPreviewVersion] = useState(0);
  const [previewFocus, setPreviewFocus] = useState(null);

  const texts = usePageTexts(page);

  const ofKind = (kind) => definition?.sections.filter((s) => (s.kind ?? 'image') === kind) ?? [];

  const handleTextsSaved = async () => {
    await texts.refresh();
    setPreviewVersion((v) => v + 1);
  };

  const handleChanged = async () => {
    await mutate();
    setPreviewVersion((v) => v + 1);
  };

  // Every photo in the editor gets the work sections' tile size
  const tileWidthRef = useRef(null);
  const tileSize = useTileSize(tileWidthRef, { poll: true });

  // The preview follows the card at the top of the editor while scrolling
  const editorRef = useRef(null);
  usePreviewFollow(editorRef, (selector) => setPreviewFocus({ selector }), page);

  // Another page: the preview starts at its top
  useEffect(() => {
    setPreviewFocus(null);
  }, [page]);

  // No page (or an unknown one) in the URL: the first page. Rendered inside
  // the layout (not instead of it), so the tile size gets measured from the
  // start: the component stays mounted when the URL changes.
  const redirectTo = definitions?.length && !definition ? `/${lang}/paginas/${definitions[0].page}` : null;

  const publicPath = PUBLIC_PATHS[page];

  return (
    <div className="flex items-start gap-3 p-4">
      {redirectTo && <Navigate replace to={redirectTo} />}
      {/* Buttons that jump to each card (wide screens) */}
      <SectionNav editorRef={editorRef} />
      <TileSizeContext.Provider value={tileSize}>
        <div ref={editorRef} className="flex min-w-0 flex-1 flex-col gap-3">
          {/* As wide as a card's content (the card's 24px padding off each
            side): measures the shared tile size */}
          <div ref={tileWidthRef} aria-hidden="true" className="mx-6 -mb-3 h-0" />
          <div className="flex min-h-18 flex-col justify-center rounded-card bg-white admin-dark:bg-neutral-800 px-6 py-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 admin-dark:text-neutral-400">{t('pages.title')}</p>
            <h1 className="text-2xl font-bold">
              {definition ? t(`pages.pageNames.${definition.page}`, { defaultValue: definition.label }) : '…'}
            </h1>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('pages.subtitle')}</p>
          </div>

          <ErrorMessage error={definitionsError || contentError} />

          {!definition || !content ? (
            !(definitionsError || contentError) && <Loader />
          ) : (
            <>
              {/* Text groups that go first (LINKED_TEXTS topTexts) */}
              {texts.loaded && LINKED_TEXTS[page]?.topTexts && (
                <PageTexts
                  page={page}
                  texts={texts}
                  only={LINKED_TEXTS[page].topTexts}
                  previewTarget={(group) => previewAttr(TEXT_TARGETS[page], group)}
                  onSaved={handleTextsSaved}
                />
              )}
              {['image', 'video'].map((kind) => (
                <KindGroup
                  key={kind}
                  kind={kind}
                  page={page}
                  sections={ofKind(kind)}
                  allSections={definition.sections}
                  content={content}
                  texts={texts}
                  onChanged={handleChanged}
                  onTextsSaved={handleTextsSaved}
                />
              ))}
              <PageTexts
                page={page}
                texts={texts}
                exclude={texts.loaded ? [...linkedGroups(page), ...(LINKED_TEXTS[page]?.topTexts ?? [])] : []}
                previewTarget={(group) => previewAttr(TEXT_TARGETS[page], group)}
                onSaved={handleTextsSaved}
              />
            </>
          )}
        </div>
      </TileSizeContext.Provider>

      {publicPath !== undefined && (
        <PagePreview url={publicPath ? `/${lang}/${publicPath}` : `/${lang}`} version={previewVersion} focus={previewFocus} />
      )}
    </div>
  );
}

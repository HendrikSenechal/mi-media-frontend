import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ExternalLink, Monitor, PanelRightClose, PanelRightOpen, RotateCw, Smartphone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

// The live public page, shown in an iframe and scaled down to fit the panel.
// It loads the page's images from the backend like any visitor would, so it
// shows exactly what's on the site; `version` changes after every upload or
// removal, which reloads it.

const DEVICES = {
  desktop: { width: 1280, Icon: Monitor },
  mobile: { width: 390, Icon: Smartphone },
};

const COLLAPSED_KEY = 'adminPreviewCollapsed';
const WIDTH_KEY = 'adminPreviewWidth';

// The panel is never narrower than MIN_WIDTH (px), and never wider than
// half the space it shares with the editor next to it (maxPanelWidth)
const MIN_WIDTH = 320;
// Dragged this far (px) past MIN_WIDTH, the panel collapses into its strip
const COLLAPSE_PAST = 48;
// Step of the arrow keys on the handle (px)
const KEY_STEP = 32;

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

// The width the panel was dragged to, or null for its default width
function readWidth() {
  try {
    const width = Number(localStorage.getItem(WIDTH_KEY));
    return width >= MIN_WIDTH ? width : null;
  } catch {
    return null;
  }
}

function saveWidth(width) {
  try {
    if (width) localStorage.setItem(WIDTH_KEY, String(Math.round(width)));
    else localStorage.removeItem(WIDTH_KEY);
  } catch {
    // not remembered, but still resized for this visit
  }
}

// Half the width of the editor and the panel together
function maxPanelWidth(panel) {
  const editor = panel?.previousElementSibling;
  if (!panel || !editor) return Infinity;
  return Math.max(MIN_WIDTH, Math.floor((panel.offsetWidth + editor.offsetWidth) / 2));
}

/**
 * The grip on the panel's left edge, in the gap next to it (only shown on
 * hover, focus or while dragging; the cursor shows it's there). Dragging it
 * makes the panel wider or narrower; the arrow keys do the same, and a
 * double click (or Home) brings back the default width. Dragged (or
 * arrowed) below the narrowest width, the panel collapses (`onCollapse`).
 */
function ResizeHandle({ panelRef, width, maxValue, onResize, onCollapse }) {
  const { t } = useTranslation(ADMIN_NS);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef(null);

  const maxWidth = () => maxPanelWidth(panelRef.current);
  const clamp = (value) => Math.max(MIN_WIDTH, Math.min(value, maxWidth()));

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startWidth: panelRef.current.offsetWidth, max: maxWidth() };
    setDragging(true);
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    // The handle is on the left: dragging left makes the panel wider
    const next = drag.startWidth + drag.startX - e.clientX;
    if (next < MIN_WIDTH - COLLAPSE_PAST) {
      dragRef.current = null;
      setDragging(false);
      onCollapse();
      return;
    }
    onResize(Math.max(MIN_WIDTH, Math.min(next, drag.max)), false);
  };

  const handlePointerUp = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    onResize(panelRef.current.offsetWidth, true);
  };

  const handleKeyDown = (e) => {
    const current = panelRef.current.offsetWidth;
    if (e.key === 'ArrowLeft') onResize(clamp(current + KEY_STEP), true);
    else if (e.key === 'ArrowRight') {
      if (current <= MIN_WIDTH) onCollapse();
      else onResize(clamp(current - KEY_STEP), true);
    } else if (e.key === 'Home') onResize(null, true);
    else return;
    e.preventDefault();
  };

  // While dragging, the whole window shows the resize cursor and no text
  // gets selected
  useEffect(() => {
    if (!dragging) return undefined;
    const { cursor, userSelect } = document.body.style;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    return () => {
      document.body.style.cursor = cursor;
      document.body.style.userSelect = userSelect;
    };
  }, [dragging]);

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t('preview.resize')}
      title={t('preview.resize')}
      aria-valuenow={width ?? undefined}
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={maxValue}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={() => onResize(null, true)}
      onKeyDown={handleKeyDown}
      className="group absolute top-0 -left-4 z-10 flex h-full w-4 cursor-col-resize touch-none items-center justify-center outline-none"
    >
      <span
        className={`h-12 w-1 rounded-full transition-colors ${
          dragging ? 'bg-gold-300' : 'bg-transparent group-hover:bg-gold-300 group-focus-visible:bg-gold-300'
        }`}
      />
    </div>
  );
}

// Whether `el` (in the preview's page) scrolls vertically itself
function isScroller(el, win) {
  const { overflowY } = win.getComputedStyle(el);
  return (overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight;
}

/**
 * Scrolls the preview to `selector` (or the top) once its page is ready.
 * Only the page inside the preview scrolls: scrollIntoView would also
 * scroll the editor around the iframe and make it jump.
 *
 * The target is the first visible match (a page can have the same part
 * twice, one for mobile and one for desktop, like the home page's footer),
 * and every container that scrolls it is scrolled: usually just SimpleBar's
 * page container, but also one inside it, like the home page's mobile reel.
 * No visible match (a mobile-only target in the desktop view): the top.
 */
function scrollPreview(iframe, selector) {
  const doc = iframe?.contentDocument;
  const win = doc?.defaultView;
  if (!doc || !win) return;

  const target = selector
    ? [...doc.querySelectorAll(selector)].find((el) => el.getClientRects().length > 0)
    : null;

  if (!target) {
    // Every scrolling container back to its top
    const scrollers = [doc.scrollingElement, ...doc.querySelectorAll('div')].filter((el) => el && isScroller(el, win));
    scrollers.forEach((el) => el.scrollTo({ top: 0, behavior: 'smooth' }));
    return;
  }

  // From the inside out: each scrolling container brings the element in it
  // (the target, then the inner container) to its top edge
  let el = target;
  for (let node = target.parentElement; node; node = node.parentElement) {
    if (!isScroller(node, win)) continue;
    // The document's own scroller has its edge at the top of the viewport
    const edge = node === doc.scrollingElement ? 0 : node.getBoundingClientRect().top;
    node.scrollTo({ top: el.getBoundingClientRect().top - edge + node.scrollTop, behavior: 'smooth' });
    el = node;
  }
}

export default function PagePreview({ url, version, focus }) {
  const { t } = useTranslation(ADMIN_NS);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  // null: the default width (26rem, 34rem on wide screens)
  const [width, setWidth] = useState(readWidth);
  // The widest the panel may be right now (maxPanelWidth), kept up to date
  // as the window or the editor next to it changes size
  const [maxWidth, setMaxWidth] = useState(null);
  const panelRef = useRef(null);
  const [device, setDevice] = useState('desktop');
  const [reloads, setReloads] = useState(0);
  const [frameBox, setFrameBox] = useState({ width: 0, height: 0 });
  const boxRef = useRef(null);
  const iframeRef = useRef(null);
  const focusRef = useRef(focus);

  // The section to scroll to; also applied after every reload
  useEffect(() => {
    focusRef.current = focus;
    if (focus) scrollPreview(iframeRef.current, focus.selector);
  }, [focus]);

  // Measure the space the scaled page has to fill
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;

    // Measure right away, then keep following the panel's size
    const { width, height } = box.getBoundingClientRect();
    setFrameBox({ width, height });

    const observer = new ResizeObserver(([entry]) => {
      setFrameBox({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(box);

    return () => observer.disconnect();
  }, [collapsed]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const editor = panel?.previousElementSibling;
    if (!panel || !editor) return undefined;

    const update = () => setMaxWidth(maxPanelWidth(panel));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(panel);
    observer.observe(editor);
    return () => observer.disconnect();
  }, [collapsed]);

  const resize = (next, done) => {
    setWidth(next);
    if (done) saveWidth(next);
  };

  // Collapsing by dragging: the panel opens again at the width it had
  // before that drag (the saved one), not squeezed to the narrowest
  const collapseFromDrag = () => {
    setWidth(readWidth());
    toggle();
  };

  const toggle = () => {
    setCollapsed((current) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, String(!current));
      } catch {
        // not remembered, but still toggled for this visit
      }
      return !current;
    });
  };

  const handleLoad = () => {
    // The preview only follows the editor: no scrollbars, since it can't be
    // scrolled by hand (pointer-events-none on the iframe)
    const doc = iframeRef.current?.contentDocument;
    if (doc?.head) {
      const style = doc.createElement('style');
      style.textContent =
        '.simplebar-track{display:none!important}*{scrollbar-width:none!important}*::-webkit-scrollbar{display:none!important}';
      doc.head.appendChild(style);
    }

    // Give the page a moment to fetch its images and lay out
    setTimeout(() => scrollPreview(iframeRef.current, focusRef.current?.selector), 400);
  };

  if (collapsed) {
    return (
      // Same height as the open panel, so the strip runs the full length
      <aside className="hidden lg:block lg:sticky lg:top-6 h-[calc(100vh-3rem-50px)]">
        <button
          type="button"
          onClick={toggle}
          title={t('preview.show')}
          aria-label={t('preview.show')}
          className="flex h-full cursor-pointer flex-col items-center justify-center gap-3 rounded-card bg-white admin-dark:bg-neutral-800 px-2 py-4 text-sm font-semibold shadow-sm transition hover:bg-neutral-50 admin-dark:hover:bg-white/5"
        >
          <PanelRightOpen className="size-4" />
          <span className="[writing-mode:vertical-rl] rotate-180">{t('preview.title')}</span>
        </button>
      </aside>
    );
  }

  const deviceWidth = DEVICES[device].width;
  const scale = frameBox.width ? Math.min(1, frameBox.width / deviceWidth) : 0;
  const src = `${url}${url.includes('?') ? '&' : '?'}preview=${version}-${reloads}`;

  return (
    // The panel plus the resize handle in the gap on its left. Its width
    // (dragged or the default) never goes past half the space it shares
    // with the editor, also when the window gets smaller.
    <div
      ref={panelRef}
      className={`relative hidden h-[calc(100vh-3rem-50px)] shrink-0 lg:sticky lg:top-6 lg:block ${width ? '' : 'w-[26rem] xl:w-[34rem]'}`}
      style={{ width: width ?? undefined, maxWidth: Number.isFinite(maxWidth) ? maxWidth : undefined }}
    >
      <ResizeHandle panelRef={panelRef} width={width} maxValue={Number.isFinite(maxWidth) ? maxWidth : undefined} onResize={resize} onCollapse={collapseFromDrag} />
      <aside className="flex h-full w-full flex-col overflow-hidden rounded-card bg-white admin-dark:bg-neutral-800 shadow-sm">
        <div className="flex items-center gap-2 border-b border-neutral-100 admin-dark:border-neutral-700 px-3 py-2">
          <span className="text-sm font-semibold">{t('preview.title')}</span>

          <div role="group" aria-label={t('preview.device')} className="ml-auto flex rounded-full bg-neutral-100 admin-dark:bg-neutral-900 p-0.5">
            {Object.entries(DEVICES).map(([key, { Icon }]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDevice(key)}
                aria-pressed={device === key}
                title={t(`preview.${key}`)}
                aria-label={t(`preview.${key}`)}
                className={`cursor-pointer rounded-full p-1.5 transition ${
                  device === key ? 'bg-white admin-dark:bg-neutral-700 shadow-sm' : 'text-neutral-500 admin-dark:text-neutral-400 hover:text-neutral-900 admin-dark:hover:text-white'
                }`}
              >
                <Icon className="size-3.5" />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setReloads((n) => n + 1)}
            title={t('preview.refresh')}
            aria-label={t('preview.refresh')}
            className="cursor-pointer rounded-full p-1.5 text-neutral-500 admin-dark:text-neutral-400 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 hover:text-neutral-900 admin-dark:hover:text-white"
          >
            <RotateCw className="size-3.5" />
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener"
            title={t('preview.openInTab')}
            aria-label={t('preview.openInTab')}
            className="rounded-full p-1.5 text-neutral-500 admin-dark:text-neutral-400 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 hover:text-neutral-900 admin-dark:hover:text-white"
          >
            <ExternalLink className="size-3.5" />
          </a>
          <button
            type="button"
            onClick={toggle}
            title={t('preview.hide')}
            aria-label={t('preview.hide')}
            className="cursor-pointer rounded-full p-1.5 text-neutral-500 admin-dark:text-neutral-400 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 hover:text-neutral-900 admin-dark:hover:text-white"
          >
            <PanelRightClose className="size-3.5" />
          </button>
        </div>

        {/* The page renders at the device's real width, then shrinks to fit */}
        <div ref={boxRef} className="relative flex-1 overflow-hidden bg-neutral-100 admin-dark:bg-neutral-900">
          {scale > 0 && (
            <iframe
              ref={iframeRef}
              key={src}
              src={src}
              title={t('preview.title')}
              onLoad={handleLoad}
              // Not scrollable or clickable by hand: it follows the editor
              // (open it in a new tab to look around)
              tabIndex={-1}
              className="pointer-events-none absolute top-0 left-1/2 origin-top border-0 bg-white"
              style={{
                width: deviceWidth,
                height: frameBox.height / scale,
                transform: `translateX(-50%) scale(${scale})`,
              }}
            />
          )}
        </div>
      </aside>
    </div>
  );
}

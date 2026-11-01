import { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

// Size of the crop area on screen and of the picture that gets uploaded
const VIEW = 288;
const OUTPUT = 512;
const MAX_ZOOM = 4;
const KEY_STEP = 10;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Crop and zoom a chosen photo into a square profile picture. Drag (or the
 * arrow keys) moves the photo, the slider (or the mouse wheel) zooms. The
 * photo always covers the whole square; the circle shows how it's shown.
 * `onSave` gets the result as a JPEG file.
 */
export default function AvatarCropDialog({ file, onCancel, onSave, saving }) {
  const { t } = useTranslation(ADMIN_NS);
  const [src, setSrc] = useState(null);
  const [image, setImage] = useState(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  // Top-left corner of the photo, relative to the crop area (≤ 0)
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef(null);
  const areaRef = useRef(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Scale at zoom 1: the photo's short side just fills the square
  const baseScale = image ? VIEW / Math.min(image.naturalWidth, image.naturalHeight) : 1;
  const scale = baseScale * zoom;

  // Keeps the photo covering the whole square
  const fit = useCallback(
    ({ x, y }, s) => ({
      x: clamp(x, VIEW - image.naturalWidth * s, 0),
      y: clamp(y, VIEW - image.naturalHeight * s, 0),
    }),
    [image],
  );

  const onLoad = (e) => {
    const img = e.currentTarget;
    const s = VIEW / Math.min(img.naturalWidth, img.naturalHeight);
    setImage(img);
    setZoom(1);
    // Start centred
    setOffset({ x: (VIEW - img.naturalWidth * s) / 2, y: (VIEW - img.naturalHeight * s) / 2 });
  };

  // Zooms around the centre of the square, so what you look at stays put
  const changeZoom = useCallback(
    (next) => {
      if (!image) return;
      const z = clamp(next, 1, MAX_ZOOM);
      const from = baseScale * zoom;
      const to = baseScale * z;
      setZoom(z);
      setOffset((o) => fit({ x: VIEW / 2 - ((VIEW / 2 - o.x) / from) * to, y: VIEW / 2 - ((VIEW / 2 - o.y) / from) * to }, to));
    },
    [image, baseScale, zoom, fit],
  );

  // Mouse wheel zoom; a non-passive listener, so the page doesn't scroll
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      changeZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
    };
    area.addEventListener('wheel', onWheel, { passive: false });
    return () => area.removeEventListener('wheel', onWheel);
  }, [changeZoom, zoom]);

  // Escape closes, unless it's saving
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel, saving]);

  const onPointerDown = (e) => {
    if (!image) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: offset };
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const { x, y, start } = drag.current;
    setOffset(fit({ x: start.x + e.clientX - x, y: start.y + e.clientY - y }, scale));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const onKeyDown = (e) => {
    const moves = { ArrowLeft: [KEY_STEP, 0], ArrowRight: [-KEY_STEP, 0], ArrowUp: [0, KEY_STEP], ArrowDown: [0, -KEY_STEP] };
    if (moves[e.key] && image) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      setOffset((o) => fit({ x: o.x + dx, y: o.y + dy }, scale));
    } else if (e.key === '+' || e.key === '=') {
      changeZoom(zoom + 0.1);
    } else if (e.key === '-') {
      changeZoom(zoom - 0.1);
    }
  };

  // Draws the visible square at OUTPUT × OUTPUT and saves it as a JPEG
  const save = () => {
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const ctx = canvas.getContext('2d');
    // Transparent PNGs get a white background instead of black
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, OUTPUT, OUTPUT);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, -offset.x / scale, -offset.y / scale, VIEW / scale, VIEW / scale, 0, 0, OUTPUT, OUTPUT);
    canvas.toBlob((blob) => {
      if (blob) onSave(new File([blob], 'avatar.jpg', { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.9);
  };

  const zoomButton = 'flex size-8 cursor-pointer items-center justify-center rounded-full text-neutral-500 admin-dark:text-neutral-400 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && !saving && onCancel()}>
      <div role="dialog" aria-modal="true" aria-labelledby="avatar-crop-title" className="admin-menu-in w-full max-w-sm rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="avatar-crop-title" className="text-lg font-bold">{t('settings.account.cropTitle')}</h2>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('settings.account.cropHelp')}</p>
          </div>
          <button type="button" onClick={onCancel} disabled={saving} aria-label={t('common.cancel')} className={zoomButton}>
            <X className="size-4" />
          </button>
        </div>

        <div
          ref={areaRef}
          tabIndex={0}
          role="application"
          aria-label={t('settings.account.cropArea')}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          className="relative mx-auto touch-none select-none overflow-hidden rounded-item bg-neutral-200 admin-dark:bg-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-gold-300 cursor-grab active:cursor-grabbing"
          style={{ width: VIEW, height: VIEW }}
        >
          {src && (
            <img
              src={src}
              alt=""
              draggable="false"
              onLoad={onLoad}
              onError={() => setFailed(true)}
              className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
              style={image ? { width: image.naturalWidth, height: image.naturalHeight, transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` } : { opacity: 0 }}
            />
          )}
          {/* Darkens what falls outside the round picture */}
          <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgba(0,0,0,0.5)] ring-2 ring-white/80" />
          {failed && (
            <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-red-600 admin-dark:text-red-400 bg-white/90 admin-dark:bg-neutral-900/90">
              {t('settings.account.cropFailed')}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button type="button" onClick={() => changeZoom(zoom - 0.25)} disabled={!image || zoom <= 1} aria-label={t('settings.account.zoomOut')} className={zoomButton}>
            <Minus className="size-4" />
          </button>
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(e) => changeZoom(Number(e.target.value))}
            disabled={!image}
            aria-label={t('settings.account.zoom')}
            className="flex-1 cursor-pointer accent-gold-300"
          />
          <button type="button" onClick={() => changeZoom(zoom + 0.25)} disabled={!image || zoom >= MAX_ZOOM} aria-label={t('settings.account.zoomIn')} className={zoomButton}>
            <Plus className="size-4" />
          </button>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="cursor-pointer rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-5 py-2 font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!image || saving}
            className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70"
          >
            {saving ? t('settings.saving') : t('settings.account.cropSave')}
          </button>
        </div>
      </div>
    </div>
  );
}

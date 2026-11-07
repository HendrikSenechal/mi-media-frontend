import { useEffect, useState } from 'react';

// A pile of prints from the portfolio covering the whole screen, behind the
// login card. The small ("sized") copies, so the page stays light.
const PORTFOLIO = Object.values(
  import.meta.glob('../../assets/prtf-{event,night,wedding}/sized/*.jpg', { eager: true, query: '?url', import: 'default' }),
);

// The prints lie on a grid of square cells, one per cell. Each print is a
// standard photo format, 3:2 or 2:3, and well bigger than its cell, so even
// turned and shifted they overlap their neighbours and no background shows.
const LONG_SIDE = 1.95; // in cells
const SHORT_SIDE = LONG_SIDE * (2 / 3);
const MAX_TURN = 10; // degrees
const MAX_SHIFT = 0.08; // in cells

// Cell size: a little smaller on small screens
const cellSize = (width, height) => Math.round(Math.min(132, Math.max(87, 0.087 * Math.max(width, height))));

const between = (min, max) => min + Math.random() * (max - min);

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// The prints for `count` cells, shuffled anew on every visit: the photos in
// a random order (repeating once they run out), each turned, shifted and
// stacked at random
function layPrints(count) {
  const photos = shuffled(PORTFOLIO);
  return Array.from({ length: count }, (_, i) => {
    const landscape = Math.random() < 0.6;
    return {
      key: i,
      src: photos[i % photos.length],
      width: landscape ? LONG_SIDE : SHORT_SIDE,
      height: landscape ? SHORT_SIDE : LONG_SIDE,
      shiftX: between(-MAX_SHIFT, MAX_SHIFT),
      shiftY: between(-MAX_SHIFT, MAX_SHIFT),
      turn: between(-MAX_TURN, MAX_TURN),
      zIndex: Math.floor(Math.random() * count),
    };
  });
}

function useScreen() {
  const read = () => ({ width: window.innerWidth, height: window.innerHeight });
  const [screen, setScreen] = useState(read);
  useEffect(() => {
    const onResize = () => setScreen(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return screen;
}

export default function PrintPile() {
  const { width, height } = useScreen();
  const cell = cellSize(width, height);
  // One cell more on every side, so the edges are covered too
  const columns = Math.ceil(width / cell) + 2;
  const rows = Math.ceil(height / cell) + 2;
  // Laid out once, for the largest grid this visit needs
  const [prints, setPrints] = useState(() => layPrints(columns * rows));
  useEffect(() => {
    if (prints.length < columns * rows) setPrints(layPrints(columns * rows));
  }, [columns, rows, prints.length]);

  return (
    <>
      <div
        className="absolute isolate grid"
        style={{ left: -cell, top: -cell, gridTemplateColumns: `repeat(${columns}, ${cell}px)`, gridAutoRows: `${cell}px` }}
        aria-hidden="true"
      >
        {prints.slice(0, columns * rows).map((print) => (
          <div key={print.key} className="relative" style={{ zIndex: print.zIndex }}>
            <div
              className="absolute top-1/2 left-1/2 rounded-item bg-white p-1 shadow-lg shadow-black/25 ring-1 ring-black/5"
              style={{
                width: print.width * cell,
                height: print.height * cell,
                transform: `translate(-50%, -50%) translate(${print.shiftX * cell}px, ${print.shiftY * cell}px) rotate(${print.turn}deg)`,
              }}
            >
              <img src={print.src} alt="" loading="eager" decoding="async" className="size-full rounded-sm object-cover" />
            </div>
          </div>
        ))}
      </div>
      {/* A slight dark gradient over the prints, so they sit back behind the card */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-transparent to-black/40" aria-hidden="true" />
    </>
  );
}

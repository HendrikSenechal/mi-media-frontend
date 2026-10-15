// Makes the compressed gallery version of each portfolio photo.
//
//   src/assets/prtf-<name>/prtf-<name>-<n>.jpg         original, used in the lightbox
//   src/assets/prtf-<name>/sized/prtf-<name>-<n>.jpg   compressed, used in the mosaic
//
// Photos shown as big tiles get LARGE_WIDTH, all others SMALL_WIDTH.
// Run after adding or replacing photos: `pnpm photos`. Versions newer than
// their original are skipped; pass --force to redo all.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const LARGE_WIDTH = 825;
const SMALL_WIDTH = 407;
const LARGE_PHOTOS = new Set([1, 3, 7, 8, 11, 13, 14, 17, 18, 19, 21, 23, 27, 28, 31, 33, 34, 37, 38, 39]);

const root = path.resolve(import.meta.dirname, '../src/assets');
const force = process.argv.includes('--force');

const folders = fs.readdirSync(root).filter((d) => /^prtf-/.test(d));
let made = 0;
let skipped = 0;

for (const folder of folders) {
  const dir = path.join(root, folder);
  const outDir = path.join(dir, 'sized');
  const pattern = new RegExp(`^${folder}-(\\d+)\\.jpg$`);
  const photos = fs.readdirSync(dir).filter((f) => pattern.test(f));
  if (!photos.length) continue;
  fs.mkdirSync(outDir, { recursive: true });

  for (const file of photos) {
    const src = path.join(dir, file);
    const out = path.join(outDir, file);
    if (!force && fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) {
      skipped++;
      continue;
    }
    const n = Number(file.match(pattern)[1]);
    await sharp(src)
      .rotate() // apply EXIF orientation before it's stripped
      .resize({ width: LARGE_PHOTOS.has(n) ? LARGE_WIDTH : SMALL_WIDTH, withoutEnlargement: true })
      .jpeg({ quality: 80, progressive: true, mozjpeg: true })
      .toFile(out);
    made++;
  }
}

console.log(`Resized ${made} photo(s), ${skipped} already up to date.`);

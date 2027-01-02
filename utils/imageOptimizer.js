// Keeps uploaded photos light. A phone photo is often 5-10 MB; the website never needs more
// than a 2400 px WebP of it (roughly 200-600 KB). Smaller copies are made on request:
// /uploads/2026/12/photo.webp?w=640 (see serveResized in config/storage.js).
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

sharp.cache(false); // release files straight away, so they can be deleted
sharp.concurrency(1); // the API runs on a small server

const MAX_SIDE = 2400;
const WIDTHS = [320, 640, 960, 1600];
const OPTIMISED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const RESIZABLE = /\.(jpe?g|png|webp)$/i;

/**
 * Replaces a freshly uploaded photo with an upright WebP of at most 2400 px. Also drops the
 * photo's metadata (phones store the GPS position there). GIFs, SVGs, videos and PDFs are
 * left alone. Returns the file multer described, with its new path, size and type.
 */
async function optimiseUpload(file) {
  if (!OPTIMISED_TYPES.has(file.mimetype)) return file;
  const input = sharp(file.path);
  const meta = await input.metadata();
  if (meta.pages > 1) return { ...file, width: meta.width, height: meta.pageHeight || meta.height }; // animated

  const temp = `${file.path}.part`;
  try {
    const info = await input
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(temp);
    const target = file.path.replace(/\.[^.\\/]*$/, '') + '.webp';
    await fs.promises.rm(file.path, { force: true });
    await fs.promises.rename(temp, target);
    return { ...file, path: target, filename: path.basename(target), size: info.size, mimetype: 'image/webp', width: info.width, height: info.height };
  } catch (err) {
    await fs.promises.rm(temp, { force: true });
    throw err;
  }
}

const resizeTo = (source, target, width) =>
  sharp(source).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(target);

module.exports = { optimiseUpload, resizeTo, WIDTHS, RESIZABLE };

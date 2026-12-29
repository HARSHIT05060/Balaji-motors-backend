// File storage on this server's disk, with a copy in MongoDB (no third-party media host).
//
// Files live under UPLOAD_DIR (default: backend/uploads), in year/month folders, and are
// served by Express at /uploads/... . The website proxies /uploads/* to the API, so the
// database stores a site-relative URL such as /uploads/2026/12/1766400000-123456-showroom.jpg
// that keeps working if the domain changes.
//
// In production point UPLOAD_DIR at a persistent folder outside the app (e.g.
// /var/www/balaji-uploads) so deploys don't wipe it, and include it in backups.
//
// Some hosts (e.g. Render's free plan) wipe the disk on every restart. Each upload is
// therefore also kept in MongoDB (GridFS bucket "uploads"), and a file missing from the disk
// is restored from there the first time it is requested.
const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');
const mongoose = require('mongoose');

const uploadsDir = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'));
const PUBLIC_PREFIX = '/uploads';

fs.mkdirSync(uploadsDir, { recursive: true });

// Sub-folder for new files: 2026/12
const datedFolder = () => {
  const d = new Date();
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const resourceTypeOf = (mimetype = '') =>
  mimetype.startsWith('video/') ? 'video' : mimetype === 'application/pdf' ? 'raw' : 'image';

const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' });

const removeCopies = async (relative) => {
  const copies = await bucket().find({ filename: relative }).toArray();
  await Promise.all(copies.map((c) => bucket().delete(c._id)));
};

// Puts a file back on the disk from its MongoDB copy. Returns false if there is no copy.
const restoreFile = async (relative) => {
  const target = path.resolve(uploadsDir, relative);
  if (!target.startsWith(uploadsDir + path.sep)) return false;
  const [copy] = await bucket().find({ filename: relative }).limit(1).toArray();
  if (!copy) return false;
  await fs.promises.mkdir(path.dirname(target), { recursive: true });
  // written under a temporary name first, so a half-restored file is never served
  const temp = `${target}.${process.pid}-${Math.round(Math.random() * 1e9)}.part`;
  try {
    await pipeline(bucket().openDownloadStream(copy._id), fs.createWriteStream(temp));
    await fs.promises.rename(temp, target);
  } catch (err) {
    await fs.promises.rm(temp, { force: true });
    if (!fs.existsSync(target)) throw err; // another request may have restored it meanwhile
  }
  return true;
};

// Express middleware for /uploads, before express.static.
const restoreMissing = async (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  try {
    const relative = decodeURIComponent(req.path).replace(/^\/+/, '');
    if (relative && !fs.existsSync(path.resolve(uploadsDir, relative))) await restoreFile(relative);
  } catch (err) {
    console.warn(`Could not restore upload ${req.path}: ${err.message}`);
  }
  return next();
};

// Called after multer has written the file. Returns what the Media record stores.
const uploadFile = async (file) => {
  const relative = path.relative(uploadsDir, file.path).split(path.sep).join('/');
  try {
    await pipeline(fs.createReadStream(file.path), bucket().openUploadStream(relative, { metadata: { mimeType: file.mimetype } }));
  } catch (err) {
    // without the copy the file could vanish later, so report the upload as failed
    await fs.promises.rm(file.path, { force: true });
    throw err;
  }
  return {
    url: `${PUBLIC_PREFIX}/${relative}`,
    publicId: `local:${relative}`,
    width: null,
    height: null,
    bytes: file.size,
    format: path.extname(file.originalname).replace('.', '').toLowerCase(),
    resourceType: resourceTypeOf(file.mimetype),
    provider: 'local'
  };
};

// Removes a stored file. Refuses any path that would leave the uploads folder.
const deleteFile = async (publicId) => {
  if (!publicId || !publicId.startsWith('local:')) return { deleted: false };
  const target = path.resolve(uploadsDir, publicId.slice('local:'.length));
  if (!target.startsWith(uploadsDir + path.sep)) return { deleted: false };
  await removeCopies(publicId.slice('local:'.length));
  try {
    await fs.promises.unlink(target);
    return { deleted: true, provider: 'local' };
  } catch (err) {
    if (err.code === 'ENOENT') return { deleted: true, provider: 'local' };
    throw err;
  }
};

module.exports = { uploadsDir, PUBLIC_PREFIX, datedFolder, uploadFile, deleteFile, restoreMissing };

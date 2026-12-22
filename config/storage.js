// File storage on this server's disk (no third-party media host).
//
// Files live under UPLOAD_DIR (default: backend/uploads), in year/month folders, and are
// served by Express at /uploads/... . The website proxies /uploads/* to the API, so the
// database stores a site-relative URL such as /uploads/2026/12/1766400000-123456-showroom.jpg
// that keeps working if the domain changes.
//
// In production point UPLOAD_DIR at a persistent folder outside the app (e.g.
// /var/www/balaji-uploads) so deploys don't wipe it, and include it in backups.
const fs = require('fs');
const path = require('path');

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

// Called after multer has written the file. Returns what the Media record stores.
const uploadFile = async (file) => {
  const relative = path.relative(uploadsDir, file.path).split(path.sep).join('/');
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
  try {
    await fs.promises.unlink(target);
    return { deleted: true, provider: 'local' };
  } catch (err) {
    if (err.code === 'ENOENT') return { deleted: true, provider: 'local' };
    throw err;
  }
};

module.exports = { uploadsDir, PUBLIC_PREFIX, datedFolder, uploadFile, deleteFile };

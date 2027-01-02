const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const fs = require('fs');
const { Media } = require('../models');
const { uploadFile, deleteFile } = require('../config/storage');
const { optimiseUpload } = require('../utils/imageOptimizer');
const { countReferences } = require('../utils/mediaReferences');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/queryBuilder');
const { logActivity } = require('../utils/activityLogger');

const listMedia = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.mediaType) filter.mediaType = req.query.mediaType;
  if (req.query.folder) filter.folder = req.query.folder;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ originalName: rx }, { filename: rx }, { alt: rx }];
  }

  const [items, total] = await Promise.all([
    Media.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Media.countDocuments(filter)
  ]);

  return sendSuccess(res, items, 'Media retrieved', 200, buildPaginationMeta(total, page, limit));
});

// Shrinks a photo, stores the file and records it in the media library.
const saveUpload = async (original, { folder = 'general', alt = '', adminId = null } = {}) => {
  let file;
  try {
    file = await optimiseUpload(original);
  } catch (err) {
    await fs.promises.rm(original.path, { force: true });
    console.warn(`Unreadable image ${original.originalname}: ${err.message}`);
    throw new AppError(`"${original.originalname}" could not be read as a photo. Please try another file.`, 400);
  }
  const result = await uploadFile(file);
  const mediaType = file.mimetype === 'application/pdf'
    ? 'pdf'
    : file.mimetype.startsWith('video/')
      ? 'video'
      : file.mimetype.startsWith('image/')
        ? 'image'
        : 'other';

  return Media.create({
    filename: result.publicId.slice('local:'.length),
    originalName: file.originalname,
    url: result.url,
    publicId: result.publicId,
    mimeType: file.mimetype,
    mediaType,
    folder,
    alt: alt || file.originalname,
    width: result.width,
    height: result.height,
    size: file.size,
    provider: result.provider,
    uploadedBy: adminId
  });
};

const uploadMedia = asyncHandler(async (req, res) => {
  const files = req.files || (req.file ? [req.file] : []);
  if (!files.length) {
    throw new AppError('No files provided for upload', 400);
  }
  const folder = req.body.folder || 'general';
  const alt = req.body.alt || '';
  const created = [];

  for (const file of files) {
    const doc = await saveUpload(file, { folder, alt, adminId: req.admin?._id });
    created.push(doc);
  }

  await logActivity({
    req,
    action: 'UPLOAD',
    module: 'Media',
    details: `Uploaded ${created.length} file(s) to ${folder}`
  });

  return sendSuccess(res, req.file ? created[0] : created, `${created.length} file(s) uploaded successfully`, 201);
});

const updateMedia = asyncHandler(async (req, res) => {
  const item = await Media.findByIdAndUpdate(
    req.params.id,
    { alt: req.body.alt, folder: req.body.folder },
    { new: true }
  );
  if (!item) throw new AppError('Media item not found', 404);
  return sendSuccess(res, item, 'Media updated');
});

const deleteMedia = asyncHandler(async (req, res) => {
  const item = await Media.findById(req.params.id);
  if (!item) throw new AppError('Media item not found', 404);

  if (req.query.force !== 'true') {
    const totalRefs = await countReferences(item.url);
    if (totalRefs > 0) {
      throw new AppError(
        `This file is currently referenced in ${totalRefs} item(s). Confirm force deletion if you still want to remove it.`,
        409
      );
    }
  }

  await deleteFile(item.publicId);
  await item.deleteOne();

  await logActivity({
    req,
    action: 'DELETE',
    module: 'Media',
    targetId: item._id,
    targetLabel: item.originalName || item.filename
  });

  return sendSuccess(res, { id: item._id }, 'Media deleted successfully');
});

module.exports = { saveUpload, listMedia, uploadMedia, updateMedia, deleteMedia };

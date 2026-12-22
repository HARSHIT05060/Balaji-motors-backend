const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { Media, Product, Banner, Category, WebsitePage } = require('../models');
const { uploadFile, deleteFile } = require('../config/cloudinary');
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

const uploadMedia = asyncHandler(async (req, res) => {
  const files = req.files || (req.file ? [req.file] : []);
  if (!files.length) {
    throw new AppError('No files provided for upload', 400);
  }
  const folder = req.body.folder || 'general';
  const alt = req.body.alt || '';
  const created = [];

  for (const file of files) {
    const result = await uploadFile(file, folder);
    const mediaType = file.mimetype === 'application/pdf'
      ? 'pdf'
      : file.mimetype.startsWith('video/')
        ? 'video'
        : file.mimetype.startsWith('image/')
          ? 'image'
          : 'other';

    const doc = await Media.create({
      filename: file.filename,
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
      uploadedBy: req.admin?._id || null
    });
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
    const [inProducts, inBanners, inCategories, inPages] = await Promise.all([
      Product.countDocuments({ $or: [{ 'images.url': item.url }, { 'brochure.url': item.url }] }),
      Banner.countDocuments({
        $or: [{ 'desktopImage.url': item.url }, { 'mobileImage.url': item.url }, { 'productImage.url': item.url }]
      }),
      Category.countDocuments({ 'image.url': item.url }),
      WebsitePage.countDocuments({ 'heroImage.url': item.url })
    ]);
    const totalRefs = inProducts + inBanners + inCategories + inPages;
    if (totalRefs > 0) {
      throw new AppError(
        `This file is currently referenced in ${totalRefs} item(s). Confirm force deletion if you still want to remove it.`,
        409
      );
    }
  }

  const resourceType = item.mediaType === 'video' ? 'video' : item.mediaType === 'pdf' ? 'raw' : 'image';
  await deleteFile(item.publicId, resourceType);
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

module.exports = { listMedia, uploadMedia, updateMedia, deleteMedia };

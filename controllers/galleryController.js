const fs = require('fs');
const mongoose = require('mongoose');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { Gallery, Media } = require('../models');
const { MAX_PHOTOS, inOrder } = Gallery;
const { deleteFile } = require('../config/storage');
const { saveUpload } = require('./mediaController');
const { countReferences } = require('../utils/mediaReferences');
const { createCrudController } = require('../utils/crudFactory');
const { logActivity } = require('../utils/activityLogger');

const crud = createCrudController({ Model: Gallery, moduleName: 'Gallery', labelField: 'title' });

const CATEGORY_TITLES = {
  showroom: 'Showroom',
  delivery: 'Delivery',
  customer_visits: 'Customer visit',
  vehicle_displays: 'Vehicle display',
  details: 'Up close',
  on_the_road: 'On the road',
  team: 'Our team',
  events: 'Event'
};

const limitError = (count, adding) => {
  const left = Math.max(MAX_PHOTOS - count, 0);
  return new AppError(
    left
      ? `The gallery can hold ${MAX_PHOTOS} photos and there is room for ${left} more, not ${adding}. Delete some photos first.`
      : `The gallery is full (${MAX_PHOTOS} photos). Delete some photos before adding new ones.`,
    409
  );
};

// Counting and adding happen one request at a time, so two uploads can't both take the last place.
let queue = Promise.resolve();
const addPhotos = (docs) => {
  const job = queue.then(async () => {
    const count = await Gallery.countDocuments();
    if (count + docs.length > MAX_PHOTOS) throw limitError(count, docs.length);
    return Gallery.insertMany(docs);
  });
  queue = job.catch(() => {});
  return job;
};

const checkedIds = (ids) => {
  if (!Array.isArray(ids) || !ids.length) throw new AppError('Select at least one photo', 400);
  if (!ids.every((id) => mongoose.isValidObjectId(id))) throw new AppError('Invalid photo selected', 400);
  return ids;
};

// Every photo in display order; at most 100, so no pages.
const list = asyncHandler(async (req, res) => {
  const items = inOrder(await Gallery.find().lean());
  return sendSuccess(res, items, 'Gallery retrieved', 200, { total: items.length, max: MAX_PHOTOS });
});

const create = asyncHandler(async (req, res) => {
  const [item] = await addPhotos([req.body]);
  await logActivity({ req, action: 'CREATE', module: 'Gallery', targetId: item._id, targetLabel: item.title });
  return sendSuccess(res, item, 'Photo added', 201);
});

// Uploads photos straight into the gallery. New photos go in front of the unpinned ones.
const uploadPhotos = asyncHandler(async (req, res) => {
  const files = req.files || [];
  const discard = () => Promise.all(files.map((f) => fs.promises.rm(f.path, { force: true })));
  if (!files.length) throw new AppError('Choose at least one photo', 400);
  if (files.some((f) => !f.mimetype.startsWith('image/'))) {
    await discard();
    throw new AppError('Only photos can be added to the gallery (JPG, PNG or WebP).', 400);
  }
  const count = await Gallery.countDocuments();
  if (count + files.length > MAX_PHOTOS) {
    await discard();
    throw limitError(count, files.length);
  }

  const category = CATEGORY_TITLES[req.body.category] ? req.body.category : 'showroom';
  const title = String(req.body.title || '').trim().slice(0, 120) || CATEGORY_TITLES[category];
  const saved = [];
  try {
    for (const file of files) saved.push(await saveUpload(file, { folder: 'gallery', alt: title, adminId: req.admin?._id }));
    const first = await Gallery.findOne().sort({ sortOrder: 1 }).select('sortOrder').lean();
    const start = (first?.sortOrder || 0) - saved.length;
    const items = await addPhotos(saved.map((m, i) => ({
      title,
      category,
      image: { url: m.url, publicId: m.publicId, alt: title, width: m.width, height: m.height },
      sortOrder: start + i
    })));
    await logActivity({ req, action: 'UPLOAD', module: 'Gallery', details: `Added ${items.length} photo(s)` });
    return sendSuccess(res, items, `${items.length} photo(s) added`, 201);
  } catch (err) {
    // all or nothing: don't leave stored files that no photo uses
    await discard();
    await Promise.all(saved.map(async (m) => { await deleteFile(m.publicId); await m.deleteOne(); }));
    throw err;
  }
});

// Pin, hide or move several photos to another category.
const bulkUpdate = asyncHandler(async (req, res) => {
  const ids = checkedIds(req.body.ids);
  const set = {};
  if (typeof req.body.isPinned === 'boolean') set.isPinned = req.body.isPinned;
  if (typeof req.body.isActive === 'boolean') set.isActive = req.body.isActive;
  if (CATEGORY_TITLES[req.body.category]) set.category = req.body.category;
  if (!Object.keys(set).length) throw new AppError('Nothing to change', 400);
  const result = await Gallery.updateMany({ _id: { $in: ids } }, { $set: set });
  await logActivity({ req, action: 'UPDATE', module: 'Gallery', details: `${result.matchedCount} photo(s): ${Object.entries(set).map(([k, v]) => `${k}=${v}`).join(', ')}` });
  return sendSuccess(res, { count: result.matchedCount }, 'Photos updated');
});

// Removes photos, and the uploaded files behind them unless something else on the site uses them.
const removePhotos = async (ids) => {
  const items = await Gallery.find({ _id: { $in: ids } }).lean();
  await Gallery.deleteMany({ _id: { $in: items.map((i) => i._id) } });
  const urls = [...new Set(items.map((i) => i.image?.url).filter((u) => u?.startsWith('/uploads/')))];
  for (const url of urls) {
    try {
      const media = await Media.findOne({ url, folder: 'gallery' });
      if (!media || (await countReferences(url))) continue;
      await deleteFile(media.publicId);
      await media.deleteOne();
    } catch (err) {
      console.warn(`Could not delete the file of a gallery photo (${url}): ${err.message}`);
    }
  }
  return items;
};

const bulkDelete = asyncHandler(async (req, res) => {
  const items = await removePhotos(checkedIds(req.body.ids));
  await logActivity({ req, action: 'DELETE', module: 'Gallery', details: `Deleted ${items.length} photo(s): ${items.map((i) => i.title).join(', ')}`.slice(0, 1000) });
  return sendSuccess(res, { count: items.length }, `${items.length} photo(s) deleted`);
});

const remove = asyncHandler(async (req, res) => {
  const [item] = await removePhotos(checkedIds([req.params.id]));
  if (!item) throw new AppError('Photo not found', 404);
  await logActivity({ req, action: 'DELETE', module: 'Gallery', targetId: item._id, targetLabel: item.title });
  return sendSuccess(res, { id: item._id }, 'Photo deleted');
});

module.exports = { ...crud, list, create, remove, uploadPhotos, bulkUpdate, bulkDelete };

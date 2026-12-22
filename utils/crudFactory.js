const asyncHandler = require('./asyncHandler');
const { sendSuccess, sendError, AppError } = require('./apiResponse');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('./queryBuilder');
const { slugify } = require('./slugify');
const { logActivity } = require('./activityLogger');

const createCrudController = ({
  Model,
  moduleName,
  searchFields = ['name', 'title'],
  defaultSort = { displayOrder: 1, sortOrder: 1, createdAt: -1 },
  slugField = null,
  slugSource = 'name',
  labelField = 'name'
}) => {
  const list = asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.search) {
      const rx = new RegExp(escapeRegex(req.query.search), 'i');
      filter.$or = searchFields.map((f) => ({ [f]: rx }));
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.group) filter.group = req.query.group;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.placement) filter.placement = req.query.placement;
    if (req.query.isActive !== undefined && req.query.isActive !== '') {
      filter.isActive = req.query.isActive === 'true';
    }

    const [items, total] = await Promise.all([
      Model.find(filter).sort(defaultSort).skip(skip).limit(limit),
      Model.countDocuments(filter)
    ]);

    return sendSuccess(res, items, `${moduleName} retrieved`, 200, buildPaginationMeta(total, page, limit));
  });

  const getOne = asyncHandler(async (req, res) => {
    const item = await Model.findById(req.params.id);
    if (!item) return sendError(res, `${moduleName} item not found`, 404);
    return sendSuccess(res, item, `${moduleName} item retrieved`);
  });

  const create = asyncHandler(async (req, res) => {
    const body = { ...req.body };
    if (slugField && !body[slugField] && body[slugSource]) {
      body[slugField] = slugify(body[slugSource]);
    }
    const item = await Model.create(body);
    await logActivity({
      req,
      action: 'CREATE',
      module: moduleName,
      targetId: item._id,
      targetLabel: item[labelField] || item.title || item.heading || item.question || ''
    });
    return sendSuccess(res, item, `${moduleName} created successfully`, 201);
  });

  const update = asyncHandler(async (req, res) => {
    const body = { ...req.body };
    if (slugField && body[slugField] !== undefined) {
      body[slugField] = slugify(body[slugField] || body[slugSource] || '');
    }
    const item = await Model.findByIdAndUpdate(req.params.id, body, {
      new: true,
      runValidators: true
    });
    if (!item) throw new AppError(`${moduleName} item not found`, 404);
    await logActivity({
      req,
      action: 'UPDATE',
      module: moduleName,
      targetId: item._id,
      targetLabel: item[labelField] || item.title || item.heading || item.question || ''
    });
    return sendSuccess(res, item, `${moduleName} updated successfully`);
  });

  const remove = asyncHandler(async (req, res) => {
    const item = await Model.findByIdAndDelete(req.params.id);
    if (!item) throw new AppError(`${moduleName} item not found`, 404);
    await logActivity({
      req,
      action: 'DELETE',
      module: moduleName,
      targetId: item._id,
      targetLabel: item[labelField] || item.title || item.heading || item.question || ''
    });
    return sendSuccess(res, { id: item._id }, `${moduleName} deleted successfully`);
  });

  const reorder = asyncHandler(async (req, res) => {
    const { items = [], orderField = 'displayOrder' } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError('Items array is required for reordering', 400);
    }
    const ops = items.map((entry, idx) => ({
      updateOne: {
        filter: { _id: entry.id || entry._id },
        update: { $set: { [orderField]: entry.order !== undefined ? entry.order : idx } }
      }
    }));
    await Model.bulkWrite(ops);
    await logActivity({ req, action: 'REORDER', module: moduleName, details: `Reordered ${items.length} items` });
    return sendSuccess(res, { count: items.length }, `${moduleName} order updated`);
  });

  return { list, getOne, create, update, remove, reorder };
};

module.exports = { createCrudController };

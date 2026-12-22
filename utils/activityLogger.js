const { ActivityLog } = require('../models');

const logActivity = async ({ req, admin, action, module, targetId = '', targetLabel = '', details = '' }) => {
  try {
    const actor = admin || req?.admin || null;
    await ActivityLog.create({
      admin: actor?._id || null,
      adminName: actor?.name || 'System',
      adminEmail: actor?.email || '',
      action,
      module,
      targetId: targetId ? String(targetId) : '',
      targetLabel: targetLabel ? String(targetLabel) : '',
      details,
      ipAddress: req?.ip || req?.connection?.remoteAddress || ''
    });
  } catch (err) {
    console.warn(`Activity log skipped: ${err.message}`);
  }
};

module.exports = { logActivity };

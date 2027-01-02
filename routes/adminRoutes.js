const express = require('express');
const rateLimit = require('express-rate-limit');
const { protectAdmin, authorizeRoles } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { createCrudController } = require('../utils/crudFactory');
const {
  Category,
  Brand,
  Banner,
  HomepageSection,
  Feature,
  Testimonial,
  FAQ,
  BlogCategory,
  WebsitePage
} = require('../models');

const authCtrl = require('../controllers/authController');
const dashboardCtrl = require('../controllers/dashboardController');
const productCtrl = require('../controllers/productController');
const variantCtrl = require('../controllers/variantController');
const enquiryCtrl = require('../controllers/enquiryController');
const dealerCtrl = require('../controllers/dealerEnquiryController');
const bookingCtrl = require('../controllers/bookingController');
const mediaCtrl = require('../controllers/mediaController');
const cmsCtrl = require('../controllers/cmsController');
const galleryCtrl = require('../controllers/galleryController');

const { revalidateOnChange } = require('../utils/revalidate');

const router = express.Router();

// any successful change in Admin refreshes the website's cached pages
router.use(revalidateOnChange);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please wait a few minutes.' }
});

// Public auth endpoints
router.post('/auth/login', loginLimiter, authCtrl.login);

// Protected admin routes
router.use(protectAdmin);

router.post('/auth/logout', authCtrl.logout);
router.get('/auth/me', authCtrl.me);
router.get('/dashboard', dashboardCtrl.getDashboardStats);

const contentRoles = authorizeRoles('super_admin', 'admin', 'content_manager');
const enquiryRoles = authorizeRoles('super_admin', 'admin', 'enquiry_manager');
const adminOnly = authorizeRoles('super_admin', 'admin');
const superAdminOnly = authorizeRoles('super_admin');

// Products
router.get('/products', contentRoles, productCtrl.listProducts);
router.post('/products', contentRoles, productCtrl.createProduct);
router.put('/products/bulk-status', contentRoles, productCtrl.bulkStatus);
router.get('/products/:id', contentRoles, productCtrl.getProduct);
router.put('/products/:id', contentRoles, productCtrl.updateProduct);
router.delete('/products/:id', adminOnly, productCtrl.deleteProduct);

// Variants
router.get('/variants', contentRoles, variantCtrl.listVariants);
router.get('/products/:id/variants', contentRoles, variantCtrl.listVariants);
router.post('/products/:id/variants', contentRoles, variantCtrl.createVariant);
router.post('/variants', contentRoles, variantCtrl.createVariant);
router.put('/variants/:id', contentRoles, variantCtrl.updateVariant);
router.delete('/variants/:id', contentRoles, variantCtrl.deleteVariant);

// Helper to bind CRUD routes
const bindCrud = (basePath, controller, middleware = contentRoles, reorderField = 'displayOrder') => {
  router.get(basePath, middleware, controller.list);
  router.post(basePath, middleware, controller.create);
  router.put(`${basePath}/reorder`, middleware, (req, res, next) => {
    req.body.orderField = req.body.orderField || reorderField;
    return controller.reorder(req, res, next);
  });
  router.get(`${basePath}/:id`, middleware, controller.getOne);
  router.put(`${basePath}/:id`, middleware, controller.update);
  router.delete(`${basePath}/:id`, middleware, controller.remove);
};

bindCrud('/categories', createCrudController({
  Model: Category,
  moduleName: 'Categories',
  searchFields: ['name', 'slug', 'description'],
  defaultSort: { displayOrder: 1, createdAt: -1 },
  slugField: 'slug',
  slugSource: 'name'
}), contentRoles, 'displayOrder');

bindCrud('/brands', createCrudController({
  Model: Brand,
  moduleName: 'Brands',
  searchFields: ['name', 'slug', 'description'],
  defaultSort: { name: 1 },
  slugField: 'slug',
  slugSource: 'name'
}));

bindCrud('/banners', createCrudController({
  Model: Banner,
  moduleName: 'Banners',
  searchFields: ['title', 'heading', 'internalName'],
  defaultSort: { displayOrder: 1, createdAt: -1 },
  labelField: 'title'
}), contentRoles, 'displayOrder');

bindCrud('/homepage-sections', createCrudController({
  Model: HomepageSection,
  moduleName: 'HomepageSections',
  searchFields: ['title', 'key', 'heading', 'type'],
  defaultSort: { displayOrder: 1, createdAt: 1 },
  labelField: 'title'
}), contentRoles, 'displayOrder');

bindCrud('/features', createCrudController({
  Model: Feature,
  moduleName: 'Features',
  searchFields: ['heading', 'description', 'group'],
  defaultSort: { sortOrder: 1, createdAt: -1 },
  labelField: 'heading'
}), contentRoles, 'sortOrder');

bindCrud('/testimonials', createCrudController({
  Model: Testimonial,
  moduleName: 'Testimonials',
  searchFields: ['customerName', 'review', 'vehicleModel'],
  defaultSort: { displayOrder: 1, createdAt: -1 },
  labelField: 'customerName'
}), contentRoles, 'displayOrder');

// Gallery: at most 100 photos, with bulk upload, pinning and bulk delete
router.post('/gallery/upload', contentRoles, upload.array('files', 10), galleryCtrl.uploadPhotos);
router.post('/gallery/bulk-delete', contentRoles, galleryCtrl.bulkDelete);
router.put('/gallery/bulk-update', contentRoles, galleryCtrl.bulkUpdate);
bindCrud('/gallery', galleryCtrl, contentRoles, 'sortOrder');

bindCrud('/faqs', createCrudController({
  Model: FAQ,
  moduleName: 'FAQs',
  searchFields: ['question', 'answer', 'category'],
  defaultSort: { sortOrder: 1, createdAt: -1 },
  labelField: 'question'
}), contentRoles, 'sortOrder');

bindCrud('/blog-categories', createCrudController({
  Model: BlogCategory,
  moduleName: 'BlogCategories',
  searchFields: ['name', 'slug'],
  defaultSort: { name: 1 },
  slugField: 'slug',
  slugSource: 'name'
}));

bindCrud('/pages', createCrudController({
  Model: WebsitePage,
  moduleName: 'WebsitePages',
  searchFields: ['title', 'slug', 'content'],
  defaultSort: { createdAt: -1 },
  slugField: 'slug',
  slugSource: 'title',
  labelField: 'title'
}));

// Blogs
router.get('/blogs', contentRoles, cmsCtrl.listBlogs);
router.post('/blogs', contentRoles, cmsCtrl.createBlog);
router.get('/blogs/:id', contentRoles, cmsCtrl.getBlog);
router.put('/blogs/:id', contentRoles, cmsCtrl.updateBlog);
router.delete('/blogs/:id', contentRoles, cmsCtrl.deleteBlog);

// Enquiries
router.get('/enquiries/export', enquiryRoles, enquiryCtrl.exportEnquiriesCsv);
router.get('/enquiries', enquiryRoles, enquiryCtrl.listEnquiries);
router.get('/enquiries/:id', enquiryRoles, enquiryCtrl.getEnquiry);
router.put('/enquiries/:id', enquiryRoles, enquiryCtrl.updateEnquiry);
router.delete('/enquiries/:id', adminOnly, enquiryCtrl.deleteEnquiry);

// Test Ride Bookings
// Dealership applications
router.get('/dealer-enquiries/export', enquiryRoles, dealerCtrl.exportDealerEnquiriesCsv);
router.get('/dealer-enquiries', enquiryRoles, dealerCtrl.listDealerEnquiries);
router.get('/dealer-enquiries/:id', enquiryRoles, dealerCtrl.getDealerEnquiry);
router.put('/dealer-enquiries/:id', enquiryRoles, dealerCtrl.updateDealerEnquiry);
router.delete('/dealer-enquiries/:id', adminOnly, dealerCtrl.deleteDealerEnquiry);

router.get('/bookings', enquiryRoles, bookingCtrl.listBookings);
router.put('/bookings/:id', enquiryRoles, bookingCtrl.updateBooking);
router.delete('/bookings/:id', adminOnly, bookingCtrl.deleteBooking);

// Media Library
router.get('/media', contentRoles, mediaCtrl.listMedia);
router.post('/media/upload', contentRoles, upload.array('files', 15), mediaCtrl.uploadMedia);
router.post('/media/upload-single', contentRoles, upload.single('file'), mediaCtrl.uploadMedia);
router.put('/media/:id', contentRoles, mediaCtrl.updateMedia);
router.delete('/media/:id', contentRoles, mediaCtrl.deleteMedia);

// Navigation Menus
router.get('/navigation', contentRoles, cmsCtrl.listMenus);
router.put('/navigation/:location', contentRoles, cmsCtrl.upsertMenu);

// Settings
router.get('/settings', adminOnly, cmsCtrl.getSettings);
router.put('/settings', adminOnly, cmsCtrl.updateSettings);

// Admin Users & Activity Logs
router.get('/users', adminOnly, cmsCtrl.listAdminUsers);
router.post('/users', superAdminOnly, cmsCtrl.createAdminUser);
router.put('/users/:id', superAdminOnly, cmsCtrl.updateAdminUser);
router.delete('/users/:id', superAdminOnly, cmsCtrl.deleteAdminUser);

router.get('/activity-logs', adminOnly, cmsCtrl.listActivityLogs);

module.exports = router;

const express = require('express');
const rateLimit = require('express-rate-limit');
const publicCtrl = require('../controllers/publicController');
const { submitPublicEnquiry } = require('../controllers/enquiryController');
const { submitPublicBooking } = require('../controllers/bookingController');
const { submitDealerEnquiry } = require('../controllers/dealerEnquiryController');
const { hidePrices } = require('../middleware/hidePrices');

const router = express.Router();
router.use(hidePrices);

const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many submissions. Please try again in a few minutes.' }
});

router.get('/home', publicCtrl.getHomeData);
router.get('/settings', publicCtrl.getSettings);
router.get('/banners', publicCtrl.getBanners);
router.get('/categories', publicCtrl.getCategories);
router.get('/brands', publicCtrl.getBrands);
router.get('/products', publicCtrl.getProducts);
router.get('/products/compare', publicCtrl.compareProducts);
router.get('/products/:slug', publicCtrl.getProductBySlug);
router.get('/pages/:slug', publicCtrl.getPageBySlug);
router.get('/testimonials', publicCtrl.getTestimonials);
router.get('/gallery', publicCtrl.getGallery);
router.get('/faqs', publicCtrl.getFaqs);
router.get('/features', publicCtrl.getFeatures);
router.get('/blogs', publicCtrl.getBlogs);
router.get('/blogs/:slug', publicCtrl.getBlogBySlug);
router.get('/sitemap', publicCtrl.getSitemapEntries);

router.post('/enquiries', formLimiter, submitPublicEnquiry);
router.post('/contact', formLimiter, (req, res, next) => {
  req.body.source = req.body.source || 'contact_form';
  return submitPublicEnquiry(req, res, next);
});
router.post('/test-rides', formLimiter, submitPublicBooking);
router.post('/dealer-enquiries', formLimiter, submitDealerEnquiry);

module.exports = router;

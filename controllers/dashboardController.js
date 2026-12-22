const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const {
  Product,
  Category,
  Brand,
  Enquiry,
  DealerEnquiry,
  TestRideBooking,
  Testimonial,
  ActivityLog,
  Banner,
  Blog
} = require('../models');

const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalProducts,
    publishedProducts,
    draftProducts,
    totalCategories,
    totalBrands,
    totalEnquiries,
    newEnquiries,
    totalBookings,
    scheduledBookings,
    totalTestimonials,
    publishedBanners,
    publishedBlogs,
    recentEnquiries,
    recentBookings,
    recentActivity,
    totalDealerEnquiries,
    newDealerEnquiries
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ status: 'published' }),
    Product.countDocuments({ status: 'draft' }),
    Category.countDocuments({ isActive: true }),
    Brand.countDocuments({ isActive: true }),
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'new' }),
    TestRideBooking.countDocuments(),
    TestRideBooking.countDocuments({ status: 'scheduled' }),
    Testimonial.countDocuments(),
    Banner.countDocuments({ placement: 'hero' }),
    Blog.countDocuments({ status: 'published' }),
    Enquiry.find().sort({ createdAt: -1 }).limit(6).select('enquiryId name phone productName source status createdAt'),
    TestRideBooking.find().sort({ createdAt: -1 }).limit(6).select('bookingId name phone productName preferredDate preferredTime status createdAt'),
    ActivityLog.find().sort({ createdAt: -1 }).limit(10),
    DealerEnquiry.countDocuments(),
    DealerEnquiry.countDocuments({ status: 'new' })
  ]);

  return sendSuccess(res, {
    stats: {
      totalProducts,
      publishedProducts,
      draftProducts,
      totalCategories,
      totalBrands,
      totalEnquiries,
      newEnquiries,
      totalBookings,
      scheduledBookings,
      totalTestimonials,
      publishedBanners,
      publishedBlogs,
      totalDealerEnquiries,
      newDealerEnquiries
    },
    recentEnquiries,
    recentBookings,
    recentActivity
  }, 'Dashboard data retrieved');
});

module.exports = { getDashboardStats };

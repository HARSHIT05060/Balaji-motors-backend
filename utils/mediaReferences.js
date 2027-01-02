// Counts the records that show an uploaded file, so a file in use is never deleted by accident.
const {
  Product, ProductVariant, Category, Brand, Banner, HomepageSection, Feature, Testimonial,
  Gallery, Blog, WebsitePage, WebsiteSetting
} = require('../models');

const PLACES = [
  [Product, ['images.url', 'brochure.url', 'videos.url', 'videos.thumbnail', 'seo.ogImage']],
  [ProductVariant, ['mainImage.url', 'images.url']],
  [Category, ['image.url']],
  [Brand, ['logo.url']],
  [Banner, ['desktopImage.url', 'tabletImage.url', 'mobileImage.url', 'productImage.url']],
  [HomepageSection, ['image.url', 'backgroundImage.url']],
  [Feature, ['image.url']],
  [Testimonial, ['photo.url']],
  [Gallery, ['image.url']],
  [Blog, ['featuredImage.url']],
  [WebsitePage, ['heroImage.url', 'sections.image.url', 'seo.ogImage']],
  [WebsiteSetting, ['logo.url', 'favicon.url', 'seo.defaultOgImage']]
];

const countReferences = async (url) => {
  const counts = await Promise.all(PLACES.map(([Model, paths]) => Model.countDocuments({ $or: paths.map((p) => ({ [p]: url })) })));
  return counts.reduce((a, b) => a + b, 0);
};

module.exports = { countReferences };

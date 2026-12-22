const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
}

const uploadFile = async (file, folder = 'general') => {
  const targetFolder = `${process.env.CLOUDINARY_FOLDER || 'balaji-ev-motors'}/${folder}`;
  const isPdf = file.mimetype === 'application/pdf';
  const isVideo = file.mimetype.startsWith('video/');
  const resourceType = isVideo ? 'video' : isPdf ? 'raw' : 'image';

  if (isCloudinaryConfigured()) {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: targetFolder,
      resource_type: resourceType,
      use_filename: true,
      unique_filename: true
    });
    try {
      fs.unlinkSync(file.path);
    } catch (_) {
      // ignore temp cleanup failure
    }
    return {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width || null,
      height: result.height || null,
      bytes: result.bytes || file.size,
      format: result.format || path.extname(file.originalname).replace('.', ''),
      resourceType,
      provider: 'cloudinary'
    };
  }

  // Local disk fallback when Cloudinary credentials are not configured
  const relativePath = `/uploads/${file.filename}`;
  const baseUrl = process.env.PUBLIC_BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;
  return {
    url: `${baseUrl}${relativePath}`,
    publicId: `local:${file.filename}`,
    width: null,
    height: null,
    bytes: file.size,
    format: path.extname(file.originalname).replace('.', '').toLowerCase(),
    resourceType,
    provider: 'local'
  };
};

const deleteFile = async (publicId, resourceType = 'image') => {
  if (!publicId) return { deleted: false };
  if (publicId.startsWith('local:')) {
    const filename = publicId.replace('local:', '');
    const filePath = path.join(__dirname, '..', 'uploads', filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return { deleted: true, provider: 'local' };
  }
  if (isCloudinaryConfigured()) {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType
    });
    return { deleted: result.result === 'ok', provider: 'cloudinary' };
  }
  return { deleted: false };
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadFile,
  deleteFile
};

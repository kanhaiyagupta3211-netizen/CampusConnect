import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import config from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '..', 'uploads');

const isCloudinaryConfigured = () => {
  const { cloudName, apiKey, apiSecret } = config.cloudinary;
  return Boolean(
    cloudName &&
      apiKey &&
      apiSecret &&
      !cloudName.startsWith('your_') &&
      !apiKey.startsWith('your_') &&
      !apiSecret.startsWith('your_')
  );
};

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
  });
}

const ensureUploadsDir = () => {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
};

const uploadBufferToCloudinary = (fileBuffer, originalName) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'campusconnect/complaints',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalName,
        });
      }
    );
    stream.end(fileBuffer);
  });

export const uploadComplaintImages = async (files = []) => {
  if (!files || files.length === 0) return [];

  if (isCloudinaryConfigured()) {
    const uploaded = [];
    for (const file of files) {
      const result = await uploadBufferToCloudinary(file.buffer, file.originalname);
      uploaded.push(result);
    }
    return uploaded;
  }

  // Free local disk fallback for development when Cloudinary credentials are not set
  ensureUploadsDir();
  return files.map((file) => {
    const safeExt = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const fileName = `complaint-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
    const fullPath = path.join(uploadsDir, fileName);
    fs.writeFileSync(fullPath, file.buffer);
    return {
      url: `/uploads/${fileName}`,
      publicId: '',
      originalName: file.originalname || fileName,
    };
  });
};

export const getUploadsDir = () => uploadsDir;

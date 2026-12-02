/**
 * Ereto Namunyak CBO - Multer Secure File Upload Middleware
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');

const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
const isVercel = process.env.VERCEL === '1';
if (!isVercel && !fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const localStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
    const uniqueName = `${cleanBase}-${Date.now()}-${Math.floor(Math.random() * 10000)}${ext}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif|svg/;
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype.toLowerCase();

  if (allowedTypes.test(ext) && (mime.startsWith('image/') || mime === 'image/svg+xml')) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPG, PNG, WEBP, GIF, and SVG images are allowed.'));
  }
};

const limits = {
  fileSize: isVercel ? 4 * 1024 * 1024 : 8 * 1024 * 1024
};
const localUpload = multer({
  storage: localStorage,
  fileFilter,
  limits
});

const vercelUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits
});

function createFilename(file) {
  const ext = path.extname(file.originalname).toLowerCase();
  const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
  return `${cleanBase}-${Date.now()}-${Math.floor(Math.random() * 10000)}${ext}`;
}

function uploadSingle(fieldName) {
  const parser = (isVercel ? vercelUpload : localUpload).single(fieldName);

  return (req, res, next) => {
    parser(req, res, async (parseError) => {
      if (parseError) return next(parseError);
      if (!req.file) return next();

      if (!isVercel) {
        req.file.url = `/uploads/${req.file.filename}`;
        return next();
      }

      try {
        const supabase = db.getSupabaseClient();
        if (!supabase || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
          throw new Error('Vercel media uploads require SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
        }

        const filename = createFilename(req.file);
        const bucket = process.env.PUBLIC_MEDIA_BUCKET || 'media';
        const { error } = await supabase.storage
          .from(bucket)
          .upload(filename, req.file.buffer, {
            contentType: req.file.mimetype,
            upsert: false
          });
        if (error) throw error;

        req.file.filename = filename;
        req.file.url = supabase.storage.from(bucket).getPublicUrl(filename).data.publicUrl;
        return next();
      } catch (err) {
        return next(err);
      }
    });
  };
}

module.exports = {
  single: uploadSingle
};

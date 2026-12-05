import multer from 'multer';
import { AppHttpError } from './errorHandler';

const MAX_PHOTO_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB

export const uploadPhotoMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PHOTO_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith('image/')) {
      callback(new AppHttpError(400, 'El archivo adjunto debe ser una imagen válida.'));
      return;
    }
    callback(null, true);
  },
}).single('photo');

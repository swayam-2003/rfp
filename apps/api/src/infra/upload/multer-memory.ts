import { memoryStorage } from 'multer';

const maxFileSizeBytes = 100 * 1024 * 1024;

export const multerMemoryOptions = {
  storage: memoryStorage(),
  limits: { fileSize: maxFileSizeBytes },
};
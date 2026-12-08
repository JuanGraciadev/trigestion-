const multer = require('multer');
const path = require('path');
const fs = require('fs');

/**
 * Crea un middleware de carga de multer para un subdirectorio específico.
 * @param {string} folder - 'categorias' o 'productos'
 */
function createUploader(folder = 'general') {
  const uploadPath = path.join(__dirname, '..', 'public', 'uploads', folder);

  if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.png';
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, `${folder}-${uniqueSuffix}${ext}`);
    }
  });

  const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Solo se permiten imágenes (JPG, PNG, WEBP, GIF) de máximo 5MB.'));
  };

  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter
  });
}

module.exports = {
  uploadCategoria: createUploader('categorias'),
  uploadProducto: createUploader('productos'),
  createUploader
};

const multer = require('multer');

// Configuración de almacenamiento en memoria.
// Los archivos se guardarán temporalmente como buffers en req.file / req.files.
const storage = multer.memoryStorage();

// Filtro para validar que los archivos subidos sean imágenes.
const fileFilter = (req, file, cb) => {
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Solo se permiten archivos de tipo imagen.'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // Límite de 10 MB por archivo
    files: 10,                 // Máximo 10 archivos por petición
  },
});

module.exports = upload;

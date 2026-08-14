const express = require('express');
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} = require('../controllers/product.controller');
const upload = require('../middlewares/upload.middleware');
const { authenticate, requireRole } = require('../middlewares/auth.middleware');

const router = express.Router();

// Rutas públicas
router.get('/', getProducts);
router.get('/:id', getProductById);

// Rutas restringidas a administradores (ADMIN)
router.post(
  '/', 
  authenticate, 
  requireRole(['ADMIN']), 
  upload.array('imagenes'), 
  createProduct
);

router.put(
  '/:id', 
  authenticate, 
  requireRole(['ADMIN']), 
  upload.array('imagenes'), 
  updateProduct
);

router.delete(
  '/:id', 
  authenticate, 
  requireRole(['ADMIN']), 
  deleteProduct
);

module.exports = router;

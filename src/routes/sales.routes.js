const express = require('express');
const { createSale, getSales, updateSaleStatus } = require('../controllers/sales.controller');
const { authenticate, requireRole } = require('../middlewares/auth.middleware');

const router = express.Router();

// Realizar una compra (Rol CLIENTE requerido)
router.post('/', authenticate, requireRole(['CLIENTE']), createSale);

// Listar ventas (Rol ADMIN requerido)
router.get('/', authenticate, requireRole(['ADMIN']), getSales);

// Actualizar estado de una venta (Rol ADMIN requerido)
router.put('/:id/status', authenticate, requireRole(['ADMIN']), updateSaleStatus);

module.exports = router;

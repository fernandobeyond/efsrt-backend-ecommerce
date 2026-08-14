const express = require('express');
const { register, login } = require('../controllers/auth.controller');

const router = express.Router();

// Rutas de autenticación
router.post('/register', register);
router.post('/login', login);

module.exports = router;

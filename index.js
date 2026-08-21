const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./src/routes/auth.routes');
const productRoutes = require('./src/routes/product.routes');
const salesRoutes = require('./src/routes/sales.routes');

const app = express();

// --- Middleware de Seguridad ---
// Helmet añade cabeceras HTTP de seguridad para mitigar ataques comunes
app.use(helmet());

// Habilitar CORS para permitir llamadas externas
app.use(cors());

// Limitador de tasa (Rate Limiting) para evitar ataques de denegación de servicio (DoS) / brute-force
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Límite de 100 peticiones por ventana de tiempo por IP
  standardHeaders: true, // Retorna info del límite de tasa en cabeceras estándar "RateLimit-*"
  legacyHeaders: false, // Deshabilita cabeceras antiguas "X-RateLimit-*"
  message: {
    error: 'Demasiadas peticiones desde esta IP, por favor intente de nuevo en 15 minutos.'
  }
});
app.use(limiter);

// --- Middleware de Análisis de Cuerpo (Parsing) ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Enrutadores de la API ---
app.use('/api/auth', authRoutes);
app.use('/api/productos', productRoutes);
app.use('/api/ventas', salesRoutes);

// --- Ruta de Verificación de Estado (Health Check) ---
app.get('/', (req, res) => {
  res.status(200).json({ 
    mensaje: 'E-commerce API en funcionamiento.', 
    entorno: process.env.NODE_ENV || 'development' 
  });
});

// --- Manejo de Rutas no Encontradas (404) ---
app.use((req, res, next) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

// --- Middleware de Manejo de Errores Global ---
app.use((err, req, res, next) => {
  console.error('Error global no controlado:', err);
  
  // Si Multer lanza un error (ej. tamaño de archivo excedido)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'El archivo excede el tamaño máximo permitido.' });
  }

  res.status(500).json({ 
    error: 'Ocurrió un error interno en el servidor.' 
  });
});

// --- Puerto y Arranque ---
// Google Cloud Run inyecta automáticamente la variable de entorno PORT.
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Servidor activo y escuchando en el puerto ${PORT}`);
});

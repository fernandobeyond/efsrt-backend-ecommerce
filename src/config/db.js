const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('Warning: DATABASE_URL is not defined in the environment.');
}

// Configuración del Pool de PostgreSQL
const pool = new Pool({
  connectionString,
  // En producción (como Google Cloud Run con Cloud SQL), usualmente se requiere SSL.
  // Permitimos rejectUnauthorized: false como contingencia o de ser requerido.
  ssl: process.env.DB_SSL === 'true' || process.env.NODE_ENV === 'production' 
    ? { rejectUnauthorized: false } 
    : undefined
});

// Instanciamos el adaptador de base de datos para Prisma 7
const adapter = new PrismaPg(pool);

// Instancia única del cliente de Prisma
const prisma = new PrismaClient({ adapter });

module.exports = prisma;

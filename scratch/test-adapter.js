const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');

console.log('Pool constructor:', Pool);
console.log('PrismaPg class:', PrismaPg);
console.log('PrismaClient class:', PrismaClient);

try {
  // Let's see if PrismaPg accepts a Pool or an options object
  const pool = new Pool({ connectionString: 'postgresql://dummy:dummy@localhost:5432/dummy' });
  const adapterWithPool = new PrismaPg(pool);
  console.log('Successfully constructed PrismaPg with Pool instance.');
} catch (e) {
  console.error('Failed with Pool instance:', e.message);
}

try {
  const adapterWithOptions = new PrismaPg({ connectionString: 'postgresql://dummy:dummy@localhost:5432/dummy' });
  console.log('Successfully constructed PrismaPg with options object.');
} catch (e) {
  console.error('Failed with options object:', e.message);
}

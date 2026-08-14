const { Storage } = require('@google-cloud/storage');
const path = require('path');
require('dotenv').config();

// Inicialización de Google Cloud Storage.
// En Google Cloud Run se detectan automáticamente las credenciales por defecto (ADC).
// Localmente, puedes definir GOOGLE_APPLICATION_CREDENTIALS y GCP_PROJECT_ID en el archivo .env.
const storageOptions = {};
if (process.env.GCP_PROJECT_ID) {
  storageOptions.projectId = process.env.GCP_PROJECT_ID;
}
if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  storageOptions.keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS;
}

const storage = new Storage(storageOptions);
const bucketName = process.env.GCS_BUCKET_NAME;

/**
 * Sube un buffer a un bucket de Google Cloud Storage y devuelve la URL pública.
 * @param {Buffer} fileBuffer Buffer del archivo a subir.
 * @param {string} originalName Nombre original del archivo.
 * @param {string} mimeType Tipo MIME del archivo (ej. image/png).
 * @returns {Promise<string>} URL pública del archivo.
 */
async function uploadToGCS(fileBuffer, originalName, mimeType) {
  if (!bucketName) {
    throw new Error('GCS_BUCKET_NAME no está configurada en las variables de entorno.');
  }

  const bucket = storage.bucket(bucketName);
  
  // Limpiamos el nombre original y añadimos un timestamp único para evitar colisiones
  const cleanName = path.basename(originalName).replace(/[^a-zA-Z0-9.]/g, '_');
  const uniqueName = `products/${Date.now()}_${cleanName}`;
  
  const file = bucket.file(uniqueName);

  // Subimos el archivo a GCS usando el buffer en memoria
  await file.save(fileBuffer, {
    metadata: {
      contentType: mimeType,
      // Si deseas habilitar cache-control para las imágenes
      cacheControl: 'public, max-age=31536000',
    },
    resumable: false,
  });

  // Retorna la URL pública estándar de acceso al objeto
  return `https://storage.googleapis.com/${bucketName}/${uniqueName}`;
}

module.exports = {
  storage,
  uploadToGCS,
};

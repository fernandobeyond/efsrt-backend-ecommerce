const prisma = require('../config/db');
const { uploadToGCS } = require('../config/gcs');

/**
 * Crea un producto y sube sus imágenes a GCS.
 */
async function createProduct(req, res) {
  try {
    const { nombre, descripcion, precio, stock } = req.body;

    if (!nombre || precio === undefined) {
      return res.status(400).json({ error: 'Los campos nombre y precio son requeridos.' });
    }

    const priceVal = parseFloat(precio);
    const stockVal = stock !== undefined ? parseInt(stock, 10) : 0;

    if (isNaN(priceVal) || priceVal < 0) {
      return res.status(400).json({ error: 'El precio debe ser un número válido mayor o igual a 0.' });
    }

    if (isNaN(stockVal) || stockVal < 0) {
      return res.status(400).json({ error: 'El stock debe ser un número entero mayor o igual a 0.' });
    }

    // Subir archivos a GCS y recolectar URLs
    const imageUrls = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const url = await uploadToGCS(file.buffer, file.originalname, file.mimetype);
        imageUrls.push(url);
      }
    }

    // Crear el producto e insertar imágenes en una sola transacción mediante escrituras anidadas (nested writes)
    const nuevoProducto = await prisma.producto.create({
      data: {
        nombre,
        descripcion,
        precio: priceVal,
        stock: stockVal,
        imagenes: {
          create: imageUrls.map(url => ({ url })),
        },
      },
      include: {
        imagenes: true,
      },
    });

    return res.status(201).json({
      mensaje: 'Producto creado con éxito.',
      producto: nuevoProducto,
    });
  } catch (error) {
    console.error('Error al crear producto:', error);
    return res.status(500).json({ error: 'Error en el servidor al crear el producto.' });
  }
}

/**
 * Lista todos los productos disponibles con sus imágenes.
 */
async function getProducts(req, res) {
  try {
    const productos = await prisma.producto.findMany({
      include: {
        imagenes: true,
      },
    });
    return res.status(200).json(productos);
  } catch (error) {
    console.error('Error al listar productos:', error);
    return res.status(500).json({ error: 'Error en el servidor al obtener los productos.' });
  }
}

/**
 * Obtiene el detalle de un producto por ID.
 */
async function getProductById(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'ID de producto inválido.' });
    }

    const producto = await prisma.producto.findUnique({
      where: { id },
      include: {
        imagenes: true,
      },
    });

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    return res.status(200).json(producto);
  } catch (error) {
    console.error('Error al obtener producto:', error);
    return res.status(500).json({ error: 'Error en el servidor al buscar el producto.' });
  }
}

/**
 * Actualiza los datos de un producto. Opcionalmente sube nuevas imágenes.
 */
async function updateProduct(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'ID de producto inválido.' });
    }

    const { nombre, descripcion, precio, stock } = req.body;

    const dataToUpdate = {};
    if (nombre !== undefined) dataToUpdate.nombre = nombre;
    if (descripcion !== undefined) dataToUpdate.descripcion = descripcion;
    
    if (precio !== undefined) {
      const priceVal = parseFloat(precio);
      if (isNaN(priceVal) || priceVal < 0) {
        return res.status(400).json({ error: 'El precio debe ser un número válido mayor o igual a 0.' });
      }
      dataToUpdate.precio = priceVal;
    }

    if (stock !== undefined) {
      const stockVal = parseInt(stock, 10);
      if (isNaN(stockVal) || stockVal < 0) {
        return res.status(400).json({ error: 'El stock debe ser un número entero mayor o igual a 0.' });
      }
      dataToUpdate.stock = stockVal;
    }

    // Si se envían nuevas imágenes, se suben a GCS y se asocian
    if (req.files && req.files.length > 0) {
      const imageUrls = [];
      for (const file of req.files) {
        const url = await uploadToGCS(file.buffer, file.originalname, file.mimetype);
        imageUrls.push(url);
      }
      dataToUpdate.imagenes = {
        create: imageUrls.map(url => ({ url })),
      };
    }

    const productoActualizado = await prisma.producto.update({
      where: { id },
      data: dataToUpdate,
      include: {
        imagenes: true,
      },
    });

    return res.status(200).json({
      mensaje: 'Producto actualizado con éxito.',
      producto: productoActualizado,
    });
  } catch (error) {
    console.error('Error al actualizar producto:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }
    return res.status(500).json({ error: 'Error en el servidor al actualizar el producto.' });
  }
}

/**
 * Elimina un producto. Las imágenes de ImagenProducto asociadas se borran automáticamente en cascada en la BD.
 */
async function deleteProduct(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'ID de producto inválido.' });
    }

    await prisma.producto.delete({
      where: { id },
    });

    return res.status(200).json({ mensaje: 'Producto eliminado con éxito.' });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }
    return res.status(500).json({ error: 'Error en el servidor al eliminar el producto.' });
  }
}

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};

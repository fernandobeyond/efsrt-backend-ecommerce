const prisma = require('../config/db');

// Clase personalizada para controlar errores dentro de la transacción
class TransactionError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'TransactionError';
  }
}

/**
 * Procesa la compra de productos usando una transacción ACID.
 */
async function createSale(req, res) {
  try {
    const { direccionEntrega, detalles } = req.body;

    if (!direccionEntrega || !detalles || !Array.isArray(detalles) || detalles.length === 0) {
      return res.status(400).json({ error: 'La dirección de entrega y una lista de detalles (productos) no vacía son requeridas.' });
    }

    // Ejecutamos la lógica en una transacción interactiva de Prisma
    const nuevaVenta = await prisma.$transaction(async (tx) => {
      let totalVenta = 0;
      const detallesParaCrear = [];

      for (const item of detalles) {
        const productoId = parseInt(item.productoId, 10);
        const cantidad = parseInt(item.cantidad, 10);

        if (isNaN(productoId) || isNaN(cantidad) || cantidad <= 0) {
          throw new TransactionError('El productoId y la cantidad de cada ítem deben ser números válidos y mayores a 0.');
        }

        // Buscar el producto en la BD para verificar stock y precio original (evitando manipulación del cliente)
        const producto = await tx.producto.findUnique({
          where: { id: productoId },
        });

        if (!producto) {
          throw new TransactionError(`El producto con ID ${productoId} no existe.`, 404);
        }

        // Verificar stock suficiente
        if (producto.stock < cantidad) {
          throw new TransactionError(`Stock insuficiente para el producto "${producto.nombre}". Stock disponible: ${producto.stock}, requerido: ${cantidad}.`);
        }

        // Restar el stock del producto
        await tx.producto.update({
          where: { id: productoId },
          data: {
            stock: {
              decrement: cantidad,
            },
          },
        });

        // Sumar al total y preparar el registro de DetalleVenta
        const precioUnidad = producto.precio;
        totalVenta += precioUnidad * cantidad;

        detallesParaCrear.push({
          productoId,
          cantidad,
          precioUnidad,
        });
      }

      // Crear la venta y sus detalles asociados en cascada
      const venta = await tx.venta.create({
        data: {
          usuarioId: req.user.id, // ID del usuario autenticado
          total: totalVenta,
          direccionEntrega,
          estado: 'recibido', // estado por defecto
          detalles: {
            create: detallesParaCrear,
          },
        },
        include: {
          detalles: {
            include: {
              producto: {
                select: {
                  nombre: true,
                },
              },
            },
          },
        },
      });

      return venta;
    });

    return res.status(201).json({
      mensaje: 'Venta procesada y creada con éxito.',
      venta: nuevaVenta,
    });
  } catch (error) {
    console.error('Error al procesar la venta:', error);
    if (error instanceof TransactionError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return res.status(500).json({ error: 'Error interno del servidor al procesar la compra.' });
  }
}

/**
 * Obtiene el listado de ventas.
 * - Si es ADMIN: Puede listar todas las ventas del sistema.
 * - Si es CLIENTE: Solo puede listar sus propias ventas.
 */
async function getSales(req, res) {
  try {
    const isClient = req.user.rol === 'CLIENTE';
    const whereCondition = isClient ? { usuarioId: req.user.id } : {};

    const ventas = await prisma.venta.findMany({
      where: whereCondition,
      include: {
        usuario: {
          select: {
            id: true,
            nombre: true,
            email: true,
          },
        },
        detalles: {
          include: {
            producto: true,
          },
        },
      },
      orderBy: {
        id: 'desc',
      },
    });

    return res.status(200).json(ventas);
  } catch (error) {
    console.error('Error al listar ventas:', error);
    return res.status(500).json({ error: 'Error en el servidor al obtener las ventas.' });
  }
}

/**
 * Actualiza el estado de una venta (Ej. recibido, envio, entregado).
 * Solo permitido para administradores (ADMIN).
 */
async function updateSaleStatus(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'ID de venta inválido.' });
    }

    const { estado } = req.body;
    const estadosValidos = ['recibido', 'envio', 'entregado'];

    if (!estado || !estadosValidos.includes(estado)) {
      return res.status(400).json({ error: `El estado proporcionado no es válido. Los estados válidos son: ${estadosValidos.join(', ')}` });
    }

    const ventaActualizada = await prisma.venta.update({
      where: { id },
      data: { estado },
      include: {
        detalles: true,
      },
    });

    return res.status(200).json({
      mensaje: `Estado de la venta actualizado a "${estado}".`,
      venta: ventaActualizada,
    });
  } catch (error) {
    console.error('Error al actualizar estado de venta:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Venta no encontrada.' });
    }
    return res.status(500).json({ error: 'Error en el servidor al actualizar el estado de la venta.' });
  }
}

module.exports = {
  createSale,
  getSales,
  updateSaleStatus,
};

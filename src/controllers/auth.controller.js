const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_default_ecommerce';

/**
 * Registra un nuevo usuario en la plataforma.
 */
async function register(req, res) {
  try {
    const { nombre, email, password, rol } = req.body;

    if (!nombre || !email || !password) {
      return res.status(400).json({ error: 'Los campos nombre, email y password son obligatorios.' });
    }

    // Verificar unicidad de correo
    const userExists = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (userExists) {
      return res.status(400).json({ error: 'El correo electrónico ya está registrado.' });
    }

    // Hashing de contraseña
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Asignación de rol
    const userRole = (rol === 'ADMIN') ? 'ADMIN' : 'CLIENTE';

    // Creación en base de datos
    const usuario = await prisma.usuario.create({
      data: {
        nombre,
        email: email.toLowerCase(),
        password_hash: passwordHash,
        rol: userRole,
      },
    });

    // Excluir la contraseña hash del response
    const { password_hash, ...userWithoutPassword } = usuario;

    return res.status(201).json({
      mensaje: 'Usuario registrado con éxito.',
      usuario: userWithoutPassword,
    });
  } catch (error) {
    console.error('Error en registro:', error);
    return res.status(500).json({ error: 'Error en el servidor al registrar el usuario.' });
  }
}

/**
 * Autentica un usuario y genera su token JWT.
 */
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Los campos email y password son obligatorios.' });
    }

    // Buscar al usuario en la BD
    const usuario = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!usuario) {
      return res.status(401).json({ error: 'Credenciales incorrectas.' });
    }

    // Validar contraseña
    const isMatch = await bcrypt.compare(password, usuario.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Credenciales incorrectas.' });
    }

    // Firmar token JWT
    const token = jwt.sign(
      { id: usuario.id, email: usuario.email, rol: usuario.rol },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Excluir contraseña hash del response
    const { password_hash, ...userWithoutPassword } = usuario;

    return res.status(200).json({
      mensaje: 'Autenticación exitosa.',
      token,
      usuario: userWithoutPassword,
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({ error: 'Error en el servidor al iniciar sesión.' });
  }
}

module.exports = {
  register,
  login,
};

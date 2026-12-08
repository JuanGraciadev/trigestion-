const jwt = require('jsonwebtoken');
const Usuario = require('../modelos/usuario');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_patrigestion_2026';

/**
 * Middleware para verificar token JWT de autenticación.
 */
async function verificarAutenticacion(req, res, next) {
  try {
    const authHeader = req.headers.authorization || req.headers['x-auth-token'];

    if (!authHeader) {
      return res.status(401).json({
        ok: false,
        message: 'Acceso no autorizado. Debe iniciar sesión.'
      });
    }

    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : authHeader.trim();

    if (!token) {
      return res.status(401).json({
        ok: false,
        message: 'Formato de token inválido.'
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    const usuario = await Usuario.findOne({ id_usuario: decoded.id_usuario }).lean();
    if (!usuario) {
      return res.status(401).json({
        ok: false,
        message: 'Usuario no encontrado o sesión inválida.'
      });
    }

    if (!usuario.estado) {
      return res.status(403).json({
        ok: false,
        message: 'La cuenta de usuario se encuentra suspendida o inactiva.'
      });
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    return res.status(401).json({
      ok: false,
      message: 'Token inválido o expirado.',
      error: error.message
    });
  }
}

/**
 * Middleware para verificar que el rol del usuario esté entre los permitidos.
 * @param {number|number[]} rolesPermitidos - Uno o varios roles (1: Admin, 2: Trabajador, 3: Cliente)
 */
function verificarRol(...rolesPermitidos) {
  const rolesArray = rolesPermitidos.flat().map(Number);

  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        ok: false,
        message: 'No autenticado.'
      });
    }

    const userRol = Number(req.usuario.id_rol);

    if (!rolesArray.includes(userRol)) {
      return res.status(403).json({
        ok: false,
        message: `Acceso restringido. Requiere rol: [${rolesArray.join(', ')}]. Rol actual: ${userRol}.`
      });
    }

    next();
  };
}

module.exports = {
  verificarAutenticacion,
  verificarRol
};

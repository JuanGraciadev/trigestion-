const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../modelos/usuario');
const Cliente = require('../modelos/cliente');
const Rol = require('../modelos/rol');
const { getNextId } = require('../servicios/autoIncrement');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_patrigestion_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Registro público de nuevos usuarios (rol Cliente por defecto, id_rol = 3).
 * Replica RegisteredUserController::store() de Laravel.
 */
async function registro(req, res) {
  try {
    const { nombres, correo_electronico, email, password, contraseña, direccion, documento_numero, telefono } = req.body;

    const userEmail = (correo_electronico || email || '').trim().toLowerCase();
    const userPass = (contraseña || password || '').trim();

    if (!nombres || !userEmail || !userPass) {
      return res.status(400).json({
        ok: false,
        message: 'Nombres, correo electrónico y contraseña son obligatorios.'
      });
    }

    // Verificar unicidad de correo
    const existe = await Usuario.findOne({ correo_electronico: userEmail });
    if (existe) {
      return res.status(400).json({
        ok: false,
        message: 'Este correo electrónico ya está registrado.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(userPass, salt);

    const nextIdUsuario = await getNextId(Usuario, 'id_usuario');

    const nuevoUsuario = new Usuario({
      id_usuario: nextIdUsuario,
      nombres,
      correo_electronico: userEmail,
      contraseña: passwordHash,
      direccion: direccion || '',
      documento_numero: documento_numero || '',
      telefono: telefono || '',
      id_rol: 3, // Cliente por defecto
      estado: true
    });

    await nuevoUsuario.save();

    // Crear registro en colección de clientes asociada
    const nextIdCliente = await getNextId(Cliente, 'id_cliente');
    await Cliente.create({
      id_cliente: nextIdCliente,
      id_usuario: nextIdUsuario
    });

    const token = jwt.sign(
      { id_usuario: nuevoUsuario.id_usuario, id_rol: nuevoUsuario.id_rol, correo: nuevoUsuario.correo_electronico },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    const usuarioRes = nuevoUsuario.toObject();
    delete usuarioRes.contraseña;

    return res.status(201).json({
      ok: true,
      message: '¡Registro completado con éxito! Tu cuenta ha sido creada.',
      token,
      usuario: usuarioRes
    });
  } catch (error) {
    console.error('Error en registro:', error);
    return res.status(500).json({
      ok: false,
      message: 'Error al registrar el usuario.',
      error: error.message
    });
  }
}

/**
 * Autenticación / Inicio de Sesión de usuario.
 * Replica AuthenticatedSessionController::store() de Laravel.
 */
async function login(req, res) {
  try {
    const { correo_electronico, email, password, contraseña } = req.body;

    const userEmail = (correo_electronico || email || '').trim().toLowerCase();
    const userPass = (contraseña || password || '').trim();

    if (!userEmail || !userPass) {
      return res.status(400).json({
        ok: false,
        message: 'Debe ingresar su correo electrónico y contraseña.'
      });
    }

    const usuario = await Usuario.findOne({ correo_electronico: userEmail });
    if (!usuario) {
      return res.status(401).json({
        ok: false,
        message: 'Credenciales inválidas. Correo o contraseña incorrectos.'
      });
    }

    if (!usuario.estado) {
      return res.status(403).json({
        ok: false,
        message: 'Tu cuenta se encuentra suspendida o inhabilitada. Contacta al administrador.'
      });
    }

    // Verificar contraseña (soporte para bcrypt o coincidencia directa previa)
    let coincide = false;
    if (usuario.contraseña) {
      try {
        coincide = await bcrypt.compare(userPass, usuario.contraseña);
      } catch (e) {
        coincide = false;
      }
      if (!coincide && usuario.contraseña === userPass) {
        coincide = true;
      }
    }

    if (!coincide) {
      return res.status(401).json({
        ok: false,
        message: 'Credenciales inválidas. Correo o contraseña incorrectos.'
      });
    }

    // Obtener información del rol
    const rol = await Rol.findOne({ id_rol: usuario.id_rol }).lean();

    const token = jwt.sign(
      { id_usuario: usuario.id_usuario, id_rol: usuario.id_rol, correo: usuario.correo_electronico },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    // Mapeo a dashboard según rol
    const dashboardRoute = matchDashboard(usuario.id_rol);

    const usuarioRes = usuario.toObject();
    delete usuarioRes.contraseña;
    usuarioRes.rol_nombre = rol ? rol.nombre : `Rol #${usuario.id_rol}`;

    return res.json({
      ok: true,
      message: 'Inicio de sesión exitoso.',
      token,
      usuario: usuarioRes,
      redirect: dashboardRoute
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({
      ok: false,
      message: 'Error al procesar el inicio de sesión.',
      error: error.message
    });
  }
}

/**
 * Retorna el perfil del usuario autenticado actual.
 */
async function perfil(req, res) {
  try {
    const usuario = await Usuario.findOne({ id_usuario: req.usuario.id_usuario }).lean();
    if (!usuario) {
      return res.status(404).json({ ok: false, message: 'Usuario no encontrado.' });
    }

    const rol = await Rol.findOne({ id_rol: usuario.id_rol }).lean();
    delete usuario.contraseña;
    usuario.rol_nombre = rol ? rol.nombre : '';

    return res.json({ ok: true, usuario });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al obtener perfil.', error: error.message });
  }
}

/**
 * Actualiza los datos de perfil del usuario logueado.
 */
async function actualizarPerfil(req, res) {
  try {
    const { nombres, direccion, telefono, documento_numero } = req.body;
    const idUsuario = req.usuario.id_usuario;

    const dataUpdate = {};
    if (nombres !== undefined) dataUpdate.nombres = nombres;
    if (direccion !== undefined) dataUpdate.direccion = direccion;
    if (telefono !== undefined) dataUpdate.telefono = telefono;
    if (documento_numero !== undefined) dataUpdate.documento_numero = documento_numero;

    const actualizado = await Usuario.findOneAndUpdate(
      { id_usuario: idUsuario },
      { $set: dataUpdate },
      { new: true }
    ).lean();

    delete actualizado.contraseña;

    return res.json({
      ok: true,
      message: 'Perfil actualizado exitosamente.',
      usuario: actualizado
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al actualizar perfil.', error: error.message });
  }
}

/**
 * Permite al usuario cambiar su contraseña.
 */
async function cambiarPassword(req, res) {
  try {
    const { password_actual, password_nuevo } = req.body;
    if (!password_actual || !password_nuevo) {
      return res.status(400).json({ ok: false, message: 'Debe ingresar la contraseña actual y la nueva contraseña.' });
    }

    const usuario = await Usuario.findOne({ id_usuario: req.usuario.id_usuario });
    const coincide = await bcrypt.compare(password_actual, usuario.contraseña);

    if (!coincide && usuario.contraseña !== password_actual) {
      return res.status(400).json({ ok: false, message: 'La contraseña actual no es correcta.' });
    }

    const salt = await bcrypt.genSalt(10);
    usuario.contraseña = await bcrypt.hash(password_nuevo, salt);
    await usuario.save();

    return res.json({ ok: true, message: 'Contraseña cambiada correctamente.' });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al cambiar contraseña.', error: error.message });
  }
}

function matchDashboard(idRol) {
  switch (Number(idRol)) {
    case 1:
      return 'admin.dashboard';
    case 2:
      return 'trabajador.dashboard';
    case 3:
      return 'cliente.dashboard';
    default:
      return 'cliente.dashboard';
  }
}

module.exports = {
  registro,
  login,
  perfil,
  actualizarPerfil,
  cambiarPassword
};

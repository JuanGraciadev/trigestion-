const bcrypt = require('bcryptjs');
const Usuario = require('../modelos/usuario');
const Rol = require('../modelos/rol');
const Cliente = require('../modelos/cliente');
const { getNextId } = require('../servicios/autoIncrement');

/**
 * Listado de usuarios con sus respectivos roles y roles disponibles.
 * Replica AdminUsuarioController::index() de Laravel.
 */
async function listarUsuarios(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 15);
    const skip = (page - 1) * limit;

    const total = await Usuario.countDocuments();
    const usuarios = await Usuario.find()
      .sort({ id_usuario: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const roles = await Rol.find().lean();
    const rolesMap = {};
    roles.forEach(r => { rolesMap[r.id_rol] = r.nombre; });

    // Enriquecer con nombre de rol y omitir contraseña
    const usuariosFormateados = usuarios.map(u => {
      delete u.contraseña;
      return {
        ...u,
        rol_nombre: rolesMap[u.id_rol] || `Rol #${u.id_rol}`
      };
    });

    return res.json({
      ok: true,
      data: usuariosFormateados,
      total,
      pagina_actual: page,
      total_paginas: Math.ceil(total / limit) || 1,
      roles
    });
  } catch (error) {
    console.error('Error al listar usuarios:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener usuarios.', error: error.message });
  }
}

/**
 * Creación de usuario administrativo.
 * Replica AdminUsuarioController::store() de Laravel.
 */
async function crearUsuario(req, res) {
  try {
    const { nombres, direccion, email, correo_electronico, password, contraseña, id_rol, telefono, documento_numero } = req.body;

    const userEmail = (correo_electronico || email || '').trim().toLowerCase();
    const userPass = (contraseña || password || '').trim();

    if (!nombres || !direccion || !userEmail || !userPass || !id_rol) {
      return res.status(400).json({
        ok: false,
        message: 'Nombres, dirección, correo electrónico, contraseña y rol son obligatorios.'
      });
    }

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
      direccion,
      correo_electronico: userEmail,
      contraseña: passwordHash,
      id_rol: Number(id_rol),
      telefono: telefono || '',
      documento_numero: documento_numero || '',
      estado: true
    });

    await nuevoUsuario.save();

    // Si es rol 3 (Cliente), registrar también en colección clientes si no existe
    if (Number(id_rol) === 3) {
      const nextIdCliente = await getNextId(Cliente, 'id_cliente');
      await Cliente.create({
        id_cliente: nextIdCliente,
        id_usuario: nextIdUsuario
      });
    }

    const resUser = nuevoUsuario.toObject();
    delete resUser.contraseña;

    return res.status(201).json({
      ok: true,
      message: 'Usuario creado correctamente.',
      usuario: resUser
    });
  } catch (error) {
    console.error('Error al crear usuario:', error);
    return res.status(500).json({ ok: false, message: 'Error al crear usuario.', error: error.message });
  }
}

/**
 * Actualiza la información de un usuario existente.
 * Replica AdminUsuarioController::update() de Laravel.
 */
async function actualizarUsuario(req, res) {
  try {
    const idUsuario = Number(req.params.id);
    const {
      nombres,
      direccion,
      id_rol,
      password,
      contraseña,
      telefono,
      documento_numero,
      estado
    } = req.body;

    const usuario = await Usuario.findOne({ id_usuario: idUsuario });
    if (!usuario) {
      return res.status(404).json({ ok: false, message: 'Usuario no encontrado.' });
    }

    if (nombres) usuario.nombres = nombres;
    if (direccion) usuario.direccion = direccion;
    if (id_rol) usuario.id_rol = Number(id_rol);
    if (telefono !== undefined) usuario.telefono = telefono;
    if (documento_numero !== undefined) usuario.documento_numero = documento_numero;
    if (estado !== undefined) usuario.estado = Boolean(estado);

    const userPass = contraseña || password;
    if (userPass && userPass.trim().length >= 4) {
      const salt = await bcrypt.genSalt(10);
      usuario.contraseña = await bcrypt.hash(userPass.trim(), salt);
    }

    await usuario.save();

    // Si cambió a rol 3 (Cliente), garantizar existencia en tabla Cliente
    if (Number(usuario.id_rol) === 3) {
      const existeCliente = await Cliente.findOne({ id_usuario: usuario.id_usuario });
      if (!existeCliente) {
        const nextIdCliente = await getNextId(Cliente, 'id_cliente');
        await Cliente.create({ id_cliente: nextIdCliente, id_usuario: usuario.id_usuario });
      }
    }

    const resUser = usuario.toObject();
    delete resUser.contraseña;

    return res.json({
      ok: true,
      message: 'Usuario actualizado correctamente.',
      usuario: resUser
    });
  } catch (error) {
    console.error('Error al actualizar usuario:', error);
    return res.status(500).json({ ok: false, message: 'Error al actualizar usuario.', error: error.message });
  }
}

/**
 * Alterna el estado habilitado / inhabilitado de un usuario.
 * Replica AdminUsuarioController::toggleEstado() de Laravel.
 */
async function toggleEstado(req, res) {
  try {
    const idUsuario = Number(req.params.id);

    // Evitar que el administrador se auto-inhabilite
    if (req.usuario && Number(req.usuario.id_usuario) === idUsuario) {
      return res.status(400).json({
        ok: false,
        message: 'No puedes inhabilitar tu propia cuenta mientras tienes la sesión activa.'
      });
    }

    const usuario = await Usuario.findOne({ id_usuario: idUsuario });
    if (!usuario) {
      return res.status(404).json({ ok: false, message: 'Usuario no encontrado.' });
    }

    usuario.estado = !usuario.estado;
    await usuario.save();

    const statusText = usuario.estado ? 'habilitado' : 'inhabilitado';

    return res.json({
      ok: true,
      message: `Usuario ${statusText} correctamente.`,
      estado: usuario.estado
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al cambiar estado de usuario.', error: error.message });
  }
}

/**
 * Obtener listado de roles disponibles.
 */
async function listarRoles(req, res) {
  try {
    let roles = await Rol.find().sort({ id_rol: 1 }).lean();
    if (!roles || roles.length === 0) {
      // Poblar roles por defecto si estuvieran vacíos
      roles = [
        { id_rol: 1, nombre: 'Administrador' },
        { id_rol: 2, nombre: 'Trabajador' },
        { id_rol: 3, nombre: 'Cliente' }
      ];
      await Rol.insertMany(roles);
    }
    return res.json({ ok: true, roles });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al obtener roles.', error: error.message });
  }
}

module.exports = {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  toggleEstado,
  listarRoles
};

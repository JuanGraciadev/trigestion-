const express = require('express');
const router = express.Router();
const usuarioCtrl = require('../controladores/usuario');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Rutas de administración de usuarios (Rol 1: Administrador)
router.get('/', verificarAutenticacion, verificarRol(1), usuarioCtrl.listarUsuarios);
router.post('/', verificarAutenticacion, verificarRol(1), usuarioCtrl.crearUsuario);
router.put('/:id', verificarAutenticacion, verificarRol(1), usuarioCtrl.actualizarUsuario);
router.get('/:id/toggle-estado', verificarAutenticacion, verificarRol(1), usuarioCtrl.toggleEstado);
router.patch('/:id/toggle-estado', verificarAutenticacion, verificarRol(1), usuarioCtrl.toggleEstado);
router.get('/roles/todos', verificarAutenticacion, usuarioCtrl.listarRoles);

module.exports = router;

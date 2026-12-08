const express = require('express');
const router = express.Router();
const presCtrl = require('../controladores/presentacionProducto');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Lectura pública o autenticada para catálogo y producción
router.get('/', presCtrl.listarPresentaciones);

// Modificación permitida para Administrador (1) y Trabajador (2)
router.post('/', verificarAutenticacion, verificarRol(1, 2), presCtrl.crearPresentacion);
router.put('/:id', verificarAutenticacion, verificarRol(1, 2), presCtrl.actualizarPresentacion);
router.delete('/:id', verificarAutenticacion, verificarRol(1, 2), presCtrl.eliminarPresentacion);

module.exports = router;

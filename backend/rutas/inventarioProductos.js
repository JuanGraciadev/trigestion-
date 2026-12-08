const express = require('express');
const router = express.Router();
const invProdCtrl = require('../controladores/inventarioProductos');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Inventario de Productos Terminados (Admin 1 y Trabajador 2)
router.get('/', verificarAutenticacion, verificarRol(1, 2), invProdCtrl.listarInventarioProductos);

module.exports = router;

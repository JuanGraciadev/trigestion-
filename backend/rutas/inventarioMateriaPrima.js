const express = require('express');
const router = express.Router();
const mpCtrl = require('../controladores/inventarioMateriaPrima');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Inventario de Materia Prima (Admin 1 y Trabajador 2)
router.get('/', verificarAutenticacion, verificarRol(1, 2), mpCtrl.listarInventarioMateriaPrima);

module.exports = router;

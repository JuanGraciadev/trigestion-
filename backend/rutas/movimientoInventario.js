const express = require('express');
const router = express.Router();
const movCtrl = require('../controladores/movimientoInventario');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Auditoría accesible para Administrador (1) y Trabajador (2)
router.use(verificarAutenticacion, verificarRol(1, 2));

router.get('/', movCtrl.listarMovimientos);

module.exports = router;

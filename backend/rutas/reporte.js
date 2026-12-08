const express = require('express');
const router = express.Router();
const reporteCtrl = require('../controladores/reporte');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Dashboard de Reportes y Analíticas (Exclusivo Administrador Rol 1)
router.get('/', verificarAutenticacion, verificarRol(1), reporteCtrl.index);

module.exports = router;

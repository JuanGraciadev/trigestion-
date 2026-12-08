const express = require('express');
const router = express.Router();
const devolucionCtrl = require('../controladores/devolucion');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Control de Devolución de Retornables (Admin 1 y Trabajador 2)
router.use(verificarAutenticacion, verificarRol(1, 2));

router.get('/', devolucionCtrl.listarDevoluciones);
router.post('/', devolucionCtrl.registrarDevolucion);

module.exports = router;

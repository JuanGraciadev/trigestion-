const express = require('express');
const router = express.Router();
const produccionCtrl = require('../controladores/produccion');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Producción (Admin 1 y Trabajador 2)
router.use(verificarAutenticacion, verificarRol(1, 2));

router.get('/', produccionCtrl.listarProduccion);
router.post('/calcular-requerimientos', produccionCtrl.calcularRequerimientosEndpoint);
router.post('/', produccionCtrl.crearProduccion);
router.get('/:id/finalizar', produccionCtrl.finalizarProduccion);
router.patch('/:id/finalizar', produccionCtrl.finalizarProduccion);

module.exports = router;

const express = require('express');
const router = express.Router();
const loteCtrl = require('../controladores/lote');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Operaciones compartidas por Admin (1) y Trabajador (2)
router.use(verificarAutenticacion, verificarRol(1, 2));

// Gestión de Lotes
router.get('/', loteCtrl.listarLotes);
router.post('/', loteCtrl.crearLote);
router.put('/:id', loteCtrl.actualizarLote);
router.delete('/:id', loteCtrl.eliminarLoteCascada);

// Gestión de Detalles de Lote
router.get('/:id/detalles', loteCtrl.listarDetallesLote);
router.post('/detalles', loteCtrl.crearDetalleLote);
router.put('/detalles/:id', loteCtrl.actualizarDetalleLote);

module.exports = router;

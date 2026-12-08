const express = require('express');
const router = express.Router();
const mpCtrl = require('../controladores/materiaPrima');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Ambas rutas accesibles por Administrador (1) y Trabajador (2)
router.use(verificarAutenticacion, verificarRol(1, 2));

router.get('/alertas', mpCtrl.alertasStock);
router.get('/', mpCtrl.listarMateriasPrimas);
router.post('/', mpCtrl.crearMateriaPrima);
router.put('/:id', mpCtrl.actualizarMateriaPrima);
router.post('/:id/movimiento', mpCtrl.registrarMovimiento);
router.delete('/:id', verificarRol(1), mpCtrl.eliminarMateriaPrima);

module.exports = router;

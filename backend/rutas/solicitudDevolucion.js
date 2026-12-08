const express = require('express');
const router  = express.Router();
const ctrl    = require('../controladores/solicitudDevolucion');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// Cliente autenticado
router.post('/solicitar',     verificarAutenticacion, ctrl.crearSolicitud);
router.get('/mis-solicitudes',verificarAutenticacion, ctrl.misSolicitudes);

// Admin (1) y Trabajador (2)
router.get('/',               verificarAutenticacion, verificarRol(1, 2), ctrl.listarSolicitudes);
router.patch('/marcar-leidas',verificarAutenticacion, verificarRol(1, 2), ctrl.marcarLeidas);
router.patch('/estado',       verificarAutenticacion, verificarRol(1, 2), ctrl.actualizarEstado);

module.exports = router;

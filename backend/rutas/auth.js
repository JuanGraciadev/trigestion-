const express = require('express');
const router = express.Router();
const authCtrl = require('../controladores/auth');
const { verificarAutenticacion } = require('../middlewares/auth');

router.post('/registro', authCtrl.registro);
router.post('/login', authCtrl.login);
router.get('/perfil', verificarAutenticacion, authCtrl.perfil);
router.put('/perfil', verificarAutenticacion, authCtrl.actualizarPerfil);
router.put('/cambiar-password', verificarAutenticacion, authCtrl.cambiarPassword);

module.exports = router;

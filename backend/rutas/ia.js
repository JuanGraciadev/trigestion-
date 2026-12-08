const express = require('express');
const router = express.Router();
const iaCtrl = require('../controladores/ia');

// POST /api/ia/chat
// No requiere autenticación para que sea accesible mientras se prueba.
// Si se quiere proteger, descomentar el middleware:
// const { verificarAutenticacion } = require('../middlewares/auth');
// router.post('/chat', verificarAutenticacion, iaCtrl.chatIA);

router.post('/chat', iaCtrl.chatIA);

module.exports = router;

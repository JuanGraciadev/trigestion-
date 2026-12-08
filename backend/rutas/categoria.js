const express = require('express');
const router = express.Router();
const categoriaCtrl = require('../controladores/categoria');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');
const { uploadCategoria } = require('../middlewares/upload');

// Listar categorías (público o autenticado)
router.get('/', categoriaCtrl.listarCategorias);

// Gestión exclusiva de administrador (Rol 1)
router.post('/', verificarAutenticacion, verificarRol(1), uploadCategoria.single('img_file'), categoriaCtrl.crearCategoria);
router.put('/:id', verificarAutenticacion, verificarRol(1), uploadCategoria.single('img_file'), categoriaCtrl.actualizarCategoria);
router.get('/:id/toggle-estado', verificarAutenticacion, verificarRol(1), categoriaCtrl.toggleEstado);
router.patch('/:id/toggle-estado', verificarAutenticacion, verificarRol(1), categoriaCtrl.toggleEstado);
router.delete('/:id', verificarAutenticacion, verificarRol(1), categoriaCtrl.eliminarCategoria);
router.post('/agregar-producto', verificarAutenticacion, verificarRol(1), categoriaCtrl.agregarProductoRapido);

module.exports = router;

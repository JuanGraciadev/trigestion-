const express = require('express');
const router = express.Router();
const productoCtrl = require('../controladores/producto');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');
const { uploadProducto } = require('../middlewares/upload');

// Catálogo para clientes y visitantes
router.get('/catalogo', productoCtrl.catalogoCliente);

// Listado de productos general
router.get('/', productoCtrl.listarProductos);

// Operaciones de administración (Rol 1)
router.post('/', verificarAutenticacion, verificarRol(1), uploadProducto.single('img_file'), productoCtrl.crearProducto);
router.put('/:id', verificarAutenticacion, verificarRol(1), uploadProducto.single('img_file'), productoCtrl.actualizarProducto);
router.get('/:id/toggle-estado', verificarAutenticacion, verificarRol(1), productoCtrl.toggleEstado);
router.patch('/:id/toggle-estado', verificarAutenticacion, verificarRol(1), productoCtrl.toggleEstado);
router.delete('/:id', verificarAutenticacion, verificarRol(1), productoCtrl.eliminarProducto);

module.exports = router;

const express = require('express');
const router = express.Router();
const ventaCtrl = require('../controladores/venta');
const { verificarAutenticacion, verificarRol } = require('../middlewares/auth');

// -----------------------------------------------------------------------------
// CARRITO (Cliente / Sesión)
// -----------------------------------------------------------------------------
router.post('/carrito/agregar',    verificarAutenticacion, ventaCtrl.agregarAlCarrito);
router.get('/carrito/obtener',     verificarAutenticacion, ventaCtrl.obtenerCarrito);
router.post('/carrito/actualizar', verificarAutenticacion, ventaCtrl.actualizarCarrito);
router.post('/carrito/eliminar',   verificarAutenticacion, ventaCtrl.eliminarDelCarrito);
router.post('/carrito/finalizar',  verificarAutenticacion, ventaCtrl.finalizarCompra);

// -----------------------------------------------------------------------------
// CLIENTE - Mis Compras
// -----------------------------------------------------------------------------
router.get('/mis-compras', verificarAutenticacion, ventaCtrl.misCompras);

// -----------------------------------------------------------------------------
// COMPROBANTE / FACTURA
// -----------------------------------------------------------------------------
router.get('/factura/:id', verificarAutenticacion, ventaCtrl.obtenerFactura);

// -----------------------------------------------------------------------------
// ADMINISTRADOR (Rol 1)
// -----------------------------------------------------------------------------
router.get('/', verificarAutenticacion, verificarRol(1), ventaCtrl.listarVentas);
router.post('/cambiar-estado', verificarAutenticacion, verificarRol(1), ventaCtrl.cambiarEstado);
router.post('/crear-pos', verificarAutenticacion, verificarRol(1), ventaCtrl.crearPOS);

module.exports = router;

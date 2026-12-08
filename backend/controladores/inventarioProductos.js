const InventarioProducto = require('../modelos/inventarioProductos');
const Produccion = require('../modelos/produccion');
const Producto = require('../modelos/producto');
const Usuario = require('../modelos/usuario');
const Venta = require('../modelos/venta');
const DetalleVenta = require('../modelos/detalleVenta');
const Cliente = require('../modelos/cliente');
const Categoria = require('../modelos/categoria');
const { disponibleLote, ESTADOS_QUE_DESCUENTAN } = require('../servicios/stockService');

/**
 * Listado del inventario de productos terminados con relaciones, KPIs reales (descontando ventas)
 * y trazabilidad de entradas y salidas.
 */
async function listarInventarioProductos(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 15);
    const skip = (page - 1) * limit;

    const totalEntradas = await InventarioProducto.countDocuments();

    // 1. Suma total de unidades ingresadas desde producción
    const sumResult = await InventarioProducto.aggregate([
      { $group: { _id: null, total: { $sum: '$cantidad' } } }
    ]);
    const totalIngresado = sumResult.length > 0 ? sumResult[0].total : 0;

    // 2. Suma total de unidades vendidas / despachadas (ventas confirmadas/no canceladas)
    const ventasValidas = await Venta.find({
      estado: { $in: ESTADOS_QUE_DESCUENTAN }
    }).select('id_venta').lean();
    const idVentasValidas = ventasValidas.map(v => v.id_venta);

    let totalVendido = 0;
    let ventasPorProdMap = {};
    if (idVentasValidas.length > 0) {
      const vendidosAgg = await DetalleVenta.aggregate([
        { $match: { id_venta: { $in: idVentasValidas } } },
        { $group: { _id: '$id_producto', total: { $sum: '$cantidad' } } }
      ]);
      vendidosAgg.forEach(v => {
        ventasPorProdMap[v._id] = v.total;
        totalVendido += v.total;
      });
    }

    // 3. Stock disponible neto actual
    const totalUnidades = Math.max(0, totalIngresado - totalVendido);

    // 4. Stock y existencias por producto
    const todosProductos = await Producto.find().lean();
    const categorias = await Categoria.find().lean();
    const catMap = {};
    categorias.forEach(c => { catMap[c.id_categoria] = c.nombre; });

    const prodIds = todosProductos.map(p => p.id_producto);
    const stockMap = await disponibleLote(prodIds);

    // Suma de entradas por producto
    const ingresosPorProdAgg = await InventarioProducto.aggregate([
      { $group: { _id: '$id_producto', total: { $sum: '$cantidad' } } }
    ]);
    const ingresosPorProdMap = {};
    ingresosPorProdAgg.forEach(i => { ingresosPorProdMap[i._id] = i.total; });

    const resumenProductos = todosProductos.map(p => {
      const producido = ingresosPorProdMap[p.id_producto] || 0;
      const vendido = ventasPorProdMap[p.id_producto] || 0;
      const disponible = stockMap[p.id_producto] || 0;
      return {
        id_producto: p.id_producto,
        nombre: p.nombre,
        categoria: catMap[p.id_categoria] || 'General',
        precio: p.precio,
        producido,
        vendido,
        disponible,
        estado: p.estado,
        retornable: p.retornable
      };
    });

    const productosConStock = Object.values(stockMap).filter(qty => qty > 0).length;

    // 5. Entradas paginadas de inventario_productos
    const inventario = await InventarioProducto.find()
      .sort({ id_inventario: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const prodMap = {};
    todosProductos.forEach(p => { prodMap[p.id_producto] = p; });

    const produccionIds = [...new Set(inventario.map(i => i.id_produccion).filter(Boolean))];
    const producciones = await Produccion.find({ id_produccion: { $in: produccionIds } }).lean();
    const produccionMap = {};
    producciones.forEach(p => { produccionMap[p.id_produccion] = p; });

    const userIds = [...new Set(inventario.map(i => i.id_usuario).filter(Boolean))];
    const usuarios = await Usuario.find({ id_usuario: { $in: userIds } }).lean();
    const userMap = {};
    usuarios.forEach(u => { userMap[u.id_usuario] = u.nombres; });

    const inventarioFormateado = inventario.map(item => ({
      ...item,
      producto_nombre: prodMap[item.id_producto] ? prodMap[item.id_producto].nombre : 'N/A',
      lote_produccion: produccionMap[item.id_produccion] ? produccionMap[item.id_produccion].lote_produccion : 'N/A',
      usuario_nombre: userMap[item.id_usuario] || 'N/A'
    }));

    // 6. Últimas salidas por ventas (descuentos de inventario)
    const ultimasVentas = await Venta.find({ estado: { $in: ESTADOS_QUE_DESCUENTAN } })
      .sort({ id_venta: -1 })
      .limit(30)
      .lean();

    const ultimasVentasIds = ultimasVentas.map(v => v.id_venta);
    const detallesSalidas = await DetalleVenta.find({ id_venta: { $in: ultimasVentasIds } }).lean();

    const clienteIds = [...new Set(ultimasVentas.map(v => v.id_cliente).filter(Boolean))];
    const clientes = await Cliente.find({ id_cliente: { $in: clienteIds } }).lean();
    const cliUserMap = {};
    clientes.forEach(c => { cliUserMap[c.id_cliente] = c.id_usuario; });

    const clienteUserIds = [...new Set(clientes.map(c => c.id_usuario))];
    const clientesUsuarios = await Usuario.find({ id_usuario: { $in: clienteUserIds } }).lean();
    const nombreClienteMap = {};
    clientesUsuarios.forEach(u => { nombreClienteMap[u.id_usuario] = u.nombres; });

    const ventaMap = {};
    ultimasVentas.forEach(v => {
      const idUser = cliUserMap[v.id_cliente];
      ventaMap[v.id_venta] = {
        fecha: v.fecha,
        estado: v.estado,
        cliente_nombre: nombreClienteMap[idUser] || 'Cliente Mostrador / POS',
        metodo_pago: v.metodo_pago || 'Efectivo',
        notas: v.notas || ''
      };
    });

    const salidas = detallesSalidas.map(d => {
      const v = ventaMap[d.id_venta] || {};
      return {
        id_detalle: d.id_detalle_venta,
        id_venta: d.id_venta,
        id_producto: d.id_producto,
        producto_nombre: prodMap[d.id_producto] ? prodMap[d.id_producto].nombre : 'N/A',
        cantidad: d.cantidad,
        precio_unitario: d.precio_unitario,
        fecha: v.fecha,
        estado: v.estado,
        cliente_nombre: v.cliente_nombre,
        metodo_pago: v.metodo_pago
      };
    }).sort((a, b) => b.id_venta - a.id_venta);

    return res.json({
      ok: true,
      data: inventarioFormateado,
      salidas,
      resumenProductos,
      kpis: {
        totalUnidades,     // Stock disponible real neto
        totalIngresado,    // Producido
        totalVendido,      // Descontado por ventas
        totalEntradas,     // Lotes / movimientos de entrada
        productosConStock, // Cantidad de productos con stock > 0
        stockPorProducto: stockMap
      },
      pagina_actual: page,
      total_paginas: Math.ceil(totalEntradas / limit) || 1
    });
  } catch (error) {
    console.error('Error al listar inventario de productos:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener inventario de productos.', error: error.message });
  }
}

module.exports = {
  listarInventarioProductos
};

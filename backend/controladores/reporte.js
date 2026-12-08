const Venta = require('../modelos/venta');
const DetalleVenta = require('../modelos/detalleVenta');
const Producto = require('../modelos/producto');
const Categoria = require('../modelos/categoria');
const InventarioMateriaPrima = require('../modelos/inventarioMateriaPrima');
const InventarioProducto = require('../modelos/inventarioProductos');
const Produccion = require('../modelos/produccion');
const Lote = require('../modelos/lote');
const Detalle = require('../modelos/detalle');

/**
 * Resuelve las fechas de inicio y fin para el filtro de reportes.
 */
function resolverRangoFechas(filtroKey = '30dias', fechaInicio, fechaFin) {
  const hoy = new Date();
  let start = new Date(hoy);
  let end = new Date(hoy);
  end.setHours(23, 59, 59, 999);

  switch (filtroKey) {
    case 'hoy':
      start.setHours(0, 0, 0, 0);
      break;
    case 'ayer':
      start.setDate(hoy.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(hoy.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      break;
    case '7dias':
      start.setDate(hoy.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      break;
    case '30dias':
      start.setDate(hoy.getDate() - 29);
      start.setHours(0, 0, 0, 0);
      break;
    case 'este_mes':
      start = new Date(hoy.getFullYear(), hoy.getMonth(), 1, 0, 0, 0);
      end = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0, 23, 59, 59, 999);
      break;
    case 'mes_anterior':
      start = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1, 0, 0, 0);
      end = new Date(hoy.getFullYear(), hoy.getMonth(), 0, 23, 59, 59, 999);
      break;
    case 'este_ano':
      start = new Date(hoy.getFullYear(), 0, 1, 0, 0, 0);
      end = new Date(hoy.getFullYear(), 11, 31, 23, 59, 59, 999);
      break;
    case 'personalizado':
      if (fechaInicio && fechaFin) {
        start = new Date(fechaInicio);
        start.setHours(0, 0, 0, 0);
        end = new Date(fechaFin);
        end.setHours(23, 59, 59, 999);
        if (start > end) {
          const tmp = start;
          start = end;
          end = tmp;
        }
      } else {
        start.setDate(hoy.getDate() - 29);
        start.setHours(0, 0, 0, 0);
      }
      break;
    default:
      start.setDate(hoy.getDate() - 29);
      start.setHours(0, 0, 0, 0);
      break;
  }

  return { start, end, filtro: filtroKey };
}

/**
 * Reportes analíticos completos con KPIs, gráficos y tablas.
 * Replica ReporteController e index / ReportService de Laravel.
 */
async function index(req, res) {
  try {
    const { filtro, fecha_inicio, fecha_fin } = req.query;
    const { start, end, filtro: filtroAplicado } = resolverRangoFechas(filtro, fecha_inicio, fecha_fin);

    // Ventas en el rango
    const matchRango = {
      fecha: { $gte: start, $lte: end }
    };

    const ventasRango = await Venta.find(matchRango).lean();
    const ventasValidas = ventasRango.filter(v => v.estado !== 'Cancelado');

    const totalVentas = ventasValidas.reduce((sum, v) => sum + (Number(v.total) || 0), 0);
    const totalPedidos = ventasRango.length;
    const pedidosCompletados = ventasRango.filter(v => v.estado === 'Entregado').length;
    const ticketPromedio = totalPedidos > 0 ? totalVentas / totalPedidos : 0;

    const kpis = {
      total_ventas: totalVentas,
      total_pedidos: totalPedidos,
      pedidos_completados: pedidosCompletados,
      ticket_promedio: Number(ticketPromedio.toFixed(2))
    };

    // Ventas por día
    const ventasPorDiaMap = {};
    ventasValidas.forEach(v => {
      const fechaStr = new Date(v.fecha).toISOString().slice(0, 10);
      if (!ventasPorDiaMap[fechaStr]) {
        ventasPorDiaMap[fechaStr] = { fecha: fechaStr, total: 0, cantidad: 0 };
      }
      ventasPorDiaMap[fechaStr].total += Number(v.total) || 0;
      ventasPorDiaMap[fechaStr].cantidad += 1;
    });
    const ventasPorDia = Object.values(ventasPorDiaMap).sort((a, b) => a.fecha.localeCompare(b.fecha));

    // Ventas por estado
    const ventasPorEstado = {
      Pendiente: ventasRango.filter(v => v.estado === 'Pendiente').length,
      'En Proceso': ventasRango.filter(v => v.estado === 'En Proceso').length,
      Entregado: ventasRango.filter(v => v.estado === 'Entregado').length,
      Cancelado: ventasRango.filter(v => v.estado === 'Cancelado').length
    };

    // Ventas por método de pago
    const ventasMetodoPagoMap = {};
    ventasValidas.forEach(v => {
      const metodo = v.metodo_pago || 'Efectivo';
      if (!ventasMetodoPagoMap[metodo]) {
        ventasMetodoPagoMap[metodo] = { metodo, total: 0, cantidad: 0 };
      }
      ventasMetodoPagoMap[metodo].total += Number(v.total) || 0;
      ventasMetodoPagoMap[metodo].cantidad += 1;
    });
    const ventasMetodoPago = Object.values(ventasMetodoPagoMap);

    // Top 10 productos más vendidos
    const ventaIdsValidas = ventasValidas.map(v => v.id_venta);
    let topProductos = [];
    if (ventaIdsValidas.length > 0) {
      const detallesValidos = await DetalleVenta.find({ id_venta: { $in: ventaIdsValidas } }).lean();
      const prodSumMap = {};

      detallesValidos.forEach(d => {
        if (!prodSumMap[d.id_producto]) {
          prodSumMap[d.id_producto] = { id_producto: d.id_producto, cantidad: 0, total: 0 };
        }
        prodSumMap[d.id_producto].cantidad += Number(d.cantidad) || 0;
        prodSumMap[d.id_producto].total += (Number(d.precio_unitario) || 0) * (Number(d.cantidad) || 0);
      });

      const topIds = Object.keys(prodSumMap).map(Number);
      const productos = await Producto.find({ id_producto: { $in: topIds } }).lean();
      const prodMap = {};
      productos.forEach(p => { prodMap[p.id_producto] = p; });

      topProductos = Object.values(prodSumMap).map(item => ({
        ...item,
        nombre: prodMap[item.id_producto] ? prodMap[item.id_producto].nombre : `Producto #${item.id_producto}`,
        precio: prodMap[item.id_producto] ? prodMap[item.id_producto].precio : 0
      })).sort((a, b) => b.cantidad - a.cantidad).slice(0, 10);
    }

    // Ventas por categoría
    const categorias = await Categoria.find().lean();
    const productosTodos = await Producto.find().lean();
    const prodCatMap = {};
    productosTodos.forEach(p => { prodCatMap[p.id_producto] = p.id_categoria; });

    const catTotals = {};
    categorias.forEach(c => { catTotals[c.id_categoria] = { categoria: c.nombre, total: 0 }; });

    if (ventaIdsValidas.length > 0) {
      const detalles = await DetalleVenta.find({ id_venta: { $in: ventaIdsValidas } }).lean();
      detalles.forEach(d => {
        const catId = prodCatMap[d.id_producto];
        if (catId && catTotals[catId]) {
          catTotals[catId].total += (Number(d.precio_unitario) || 0) * (Number(d.cantidad) || 0);
        }
      });
    }
    const ventasCategoria = Object.values(catTotals);

    // Estado del inventario
    const totalMpIngresoAgg = await InventarioMateriaPrima.aggregate([
      { $group: { _id: null, total: { $sum: '$ingreso' } } }
    ]);
    const totalMpIngreso = totalMpIngresoAgg.length > 0 ? totalMpIngresoAgg[0].total : 0;
    const totalMpRegistros = await InventarioMateriaPrima.countDocuments();

    const totalProdIngresoAgg = await InventarioProducto.aggregate([
      { $group: { _id: null, total: { $sum: '$cantidad' } } }
    ]);
    const totalProdIngreso = totalProdIngresoAgg.length > 0 ? totalProdIngresoAgg[0].total : 0;
    const totalProdRegistros = await InventarioProducto.countDocuments();

    const estadoInventario = {
      materia_prima: {
        total_unidades: totalMpIngreso,
        total_registros: totalMpRegistros
      },
      productos: {
        total_unidades: totalProdIngreso,
        total_entradas: totalProdRegistros,
        total_catalogo: productosTodos.length
      }
    };

    // Resumen de Producción
    const produccion = {
      total: await Produccion.countDocuments(),
      en_curso: await Produccion.countDocuments({ estado: 'En Producción' }),
      finalizadas: await Produccion.countDocuments({ estado: 'Finalizada' })
    };

    // Resumen de Lotes
    const lotes = {
      total_lotes: await Lote.countDocuments(),
      total_detalles: await Detalle.countDocuments()
    };

    return res.json({
      ok: true,
      dateRange: {
        filtro: filtroAplicado,
        fecha_inicio: start.toISOString().slice(0, 10),
        fecha_fin: end.toISOString().slice(0, 10)
      },
      kpis,
      ventasPorDia,
      ventasPorEstado,
      ventasMetodoPago,
      topProductos,
      ventasCategoria,
      estadoInventario,
      produccion,
      lotes
    });
  } catch (error) {
    console.error('Error al generar reportes:', error);
    return res.status(500).json({ ok: false, message: 'Error al generar reportes.', error: error.message });
  }
}

module.exports = {
  index
};

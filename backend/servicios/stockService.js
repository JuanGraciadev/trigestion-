const InventarioProducto = require('../modelos/inventarioProductos');
const DetalleVenta = require('../modelos/detalleVenta');
const Venta = require('../modelos/venta');

const ESTADOS_QUE_DESCUENTAN = ['Pendiente', 'En Proceso', 'Entregado'];

/**
 * Calcula el stock disponible de un producto específico.
 * Stock disponible = total ingresado en inventario_productos - total vendido en ventas ('En Proceso' o 'Entregado')
 * 
 * @param {number} idProducto
 * @returns {Promise<number>}
 */
async function disponible(idProducto) {
  const idProdNum = Number(idProducto);

  // 1. Total ingresado a inventario de productos terminados
  const inventarioEntries = await InventarioProducto.find({ id_producto: idProdNum }).select('cantidad').lean();
  const ingresado = inventarioEntries.reduce((sum, item) => sum + (Number(item.cantidad) || 0), 0);

  // 2. Ventas confirmadas ('En Proceso' o 'Entregado')
  const ventasConfirmadas = await Venta.find({
    estado: { $in: ESTADOS_QUE_DESCUENTAN }
  }).select('id_venta').lean();

  const idVentasConfirmadas = ventasConfirmadas.map(v => v.id_venta);

  let vendido = 0;
  if (idVentasConfirmadas.length > 0) {
    const detalles = await DetalleVenta.find({
      id_producto: idProdNum,
      id_venta: { $in: idVentasConfirmadas }
    }).select('cantidad').lean();

    vendido = detalles.reduce((sum, d) => sum + (Number(d.cantidad) || 0), 0);
  }

  return Math.max(0, ingresado - vendido);
}

/**
 * Calcula el stock disponible para una lista de productos en bloque.
 * 
 * @param {number[]} idsProductos
 * @returns {Promise<Record<number, number>>} Mapa de id_producto -> stock
 */
async function disponibleLote(idsProductos = []) {
  const map = {};
  if (!idsProductos.length) return map;

  const numericIds = idsProductos.map(Number);

  // 1. Ingresados agrupados por producto
  const ingresados = await InventarioProducto.aggregate([
    { $match: { id_producto: { $in: numericIds } } },
    { $group: { _id: '$id_producto', total: { $sum: '$cantidad' } } }
  ]);

  // 2. Ventas confirmadas
  const ventasConfirmadas = await Venta.find({
    estado: { $in: ESTADOS_QUE_DESCUENTAN }
  }).select('id_venta').lean();

  const idVentasConfirmadas = ventasConfirmadas.map(v => v.id_venta);

  let vendidos = [];
  if (idVentasConfirmadas.length > 0) {
    vendidos = await DetalleVenta.aggregate([
      {
        $match: {
          id_producto: { $in: numericIds },
          id_venta: { $in: idVentasConfirmadas }
        }
      },
      { $group: { _id: '$id_producto', total: { $sum: '$cantidad' } } }
    ]);
  }

  const mapIngresado = {};
  ingresados.forEach(i => { mapIngresado[i._id] = i.total; });

  const mapVendido = {};
  vendidos.forEach(v => { mapVendido[v._id] = v.total; });

  numericIds.forEach(id => {
    const ing = mapIngresado[id] || 0;
    const ven = mapVendido[id] || 0;
    map[id] = Math.max(0, ing - ven);
  });

  return map;
}

module.exports = {
  disponible,
  disponibleLote,
  ESTADOS_QUE_DESCUENTAN
};

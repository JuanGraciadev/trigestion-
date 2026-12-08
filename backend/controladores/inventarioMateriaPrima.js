const InventarioMateriaPrima = require('../modelos/inventarioMateriaPrima');
const Detalle = require('../modelos/detalle');
const Lote = require('../modelos/lote');

/**
 * Listado del inventario de materia prima con datos de detalle, lote y KPIs.
 * Replica InventarioMateriaPrimaController::index() de Laravel.
 */
async function listarInventarioMateriaPrima(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 15);
    const skip = (page - 1) * limit;

    const totalRegistros = await InventarioMateriaPrima.countDocuments();
    const conStock = await InventarioMateriaPrima.countDocuments({ ingreso: { $gt: 0 } });

    // Suma de ingreso total
    const sumResult = await InventarioMateriaPrima.aggregate([
      { $group: { _id: null, total: { $sum: '$ingreso' } } }
    ]);
    const totalIngreso = sumResult.length > 0 ? sumResult[0].total : 0;

    const registros = await InventarioMateriaPrima.find()
      .sort({ id_inventario_materia: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Enriquecer con detalle y lote
    const detalleIds = [...new Set(registros.map(r => r.id_detalles).filter(Boolean))];
    const detalles = await Detalle.find({ id_detalles: { $in: detalleIds } }).lean();
    const detalleMap = {};
    detalles.forEach(d => { detalleMap[d.id_detalles] = d; });

    const loteIds = [...new Set(detalles.map(d => d.id_lote).filter(Boolean))];
    const lotes = await Lote.find({ id_lote: { $in: loteIds } }).lean();
    const loteMap = {};
    lotes.forEach(l => { loteMap[l.id_lote] = l; });

    const dataFormateada = registros.map(r => {
      const det = detalleMap[r.id_detalles] || null;
      const lot = det ? loteMap[det.id_lote] || null : null;
      return {
        ...r,
        detalle: det,
        lote: lot
      };
    });

    return res.json({
      ok: true,
      data: dataFormateada,
      kpis: {
        totalIngreso,
        totalRegistros,
        conStock
      },
      pagina_actual: page,
      total_paginas: Math.ceil(totalRegistros / limit) || 1
    });
  } catch (error) {
    console.error('Error al listar inventario de materia prima:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener inventario de materia prima.', error: error.message });
  }
}

module.exports = {
  listarInventarioMateriaPrima
};

const MovimientoInventario = require('../modelos/movimientoInventario');
const Usuario = require('../modelos/usuario');

/**
 * Listar trazabilidad de movimientos de inventario (Materia Prima y Productos Terminados).
 */
async function listarMovimientos(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 30);
    const skip = (page - 1) * limit;

    const filtro = {};
    if (req.query.tipo_recurso) {
      filtro.tipo_recurso = req.query.tipo_recurso;
    }
    if (req.query.origen) {
      filtro.origen = req.query.origen;
    }
    if (req.query.id_recurso) {
      filtro.id_recurso = Number(req.query.id_recurso);
    }

    const total = await MovimientoInventario.countDocuments(filtro);
    const movimientos = await MovimientoInventario.find(filtro)
      .sort({ id_movimiento: -1, fecha: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Enriquecer con nombres de usuario
    const userIds = [...new Set(movimientos.map(m => m.id_usuario).filter(Boolean))];
    const usuarios = await Usuario.find({ id_usuario: { $in: userIds } }).select('id_usuario nombres').lean();
    const userMap = {};
    usuarios.forEach(u => { userMap[u.id_usuario] = u.nombres; });

    const data = movimientos.map(m => ({
      ...m,
      usuario_nombre: userMap[m.id_usuario] || 'Sistema'
    }));

    return res.json({
      ok: true,
      data,
      total,
      pagina_actual: page,
      total_paginas: Math.ceil(total / limit) || 1
    });
  } catch (error) {
    console.error('Error al listar movimientos de inventario:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener movimientos.', error: error.message });
  }
}

module.exports = {
  listarMovimientos
};

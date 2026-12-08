const Lote = require('../modelos/lote');
const Detalle = require('../modelos/detalle');
const InventarioMateriaPrima = require('../modelos/inventarioMateriaPrima');
const Usuario = require('../modelos/usuario');
const { getNextId } = require('../servicios/autoIncrement');

/**
 * Listado de lotes con conteo de detalles y usuario responsable.
 * Replica LoteController::index() de Laravel.
 */
async function listarLotes(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 15);
    const skip = (page - 1) * limit;

    const total = await Lote.countDocuments();
    const lotes = await Lote.find()
      .sort({ id_lote: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Contar detalles por lote
    const counts = await Detalle.aggregate([
      { $group: { _id: '$id_lote', count: { $sum: 1 } } }
    ]);
    const countsMap = {};
    counts.forEach(c => { countsMap[c._id] = c.count; });

    // Usuarios
    const userIds = [...new Set(lotes.map(l => l.id_usuario))];
    const usuarios = await Usuario.find({ id_usuario: { $in: userIds } }).lean();
    const userMap = {};
    usuarios.forEach(u => { userMap[u.id_usuario] = u.nombres; });

    const lotesConDatos = lotes.map(l => ({
      ...l,
      detalles_count: countsMap[l.id_lote] || 0,
      usuario_nombre: userMap[l.id_usuario] || 'N/A'
    }));

    return res.json({
      ok: true,
      data: lotesConDatos,
      total,
      pagina_actual: page,
      total_paginas: Math.ceil(total / limit) || 1
    });
  } catch (error) {
    console.error('Error al listar lotes:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener lotes.', error: error.message });
  }
}

/**
 * Crear un nuevo lote.
 * Replica LoteController::store() de Laravel.
 */
async function crearLote(req, res) {
  try {
    const { codigo_lote } = req.body;
    if (!codigo_lote) {
      return res.status(400).json({ ok: false, message: 'El código de lote es obligatorio.' });
    }

    const idUsuario = req.usuario ? req.usuario.id_usuario : 1;
    const nextId = await getNextId(Lote, 'id_lote');

    const nuevoLote = new Lote({
      id_lote: nextId,
      codigo_lote,
      id_usuario: idUsuario
    });

    await nuevoLote.save();

    return res.status(201).json({
      ok: true,
      message: 'Lote creado con éxito. Ahora ingresa los detalles del lote.',
      lote: nuevoLote
    });
  } catch (error) {
    console.error('Error al crear lote:', error);
    return res.status(500).json({ ok: false, message: 'Error al crear lote.', error: error.message });
  }
}

/**
 * Actualizar código del lote.
 * Replica LoteController::update() de Laravel.
 */
async function actualizarLote(req, res) {
  try {
    const idLote = Number(req.params.id);
    const { codigo_lote } = req.body;

    if (!codigo_lote) {
      return res.status(400).json({ ok: false, message: 'El código de lote es obligatorio.' });
    }

    const lote = await Lote.findOne({ id_lote: idLote });
    if (!lote) {
      return res.status(404).json({ ok: false, message: 'Lote no encontrado.' });
    }

    lote.codigo_lote = codigo_lote;
    await lote.save();

    return res.json({
      ok: true,
      message: 'El código de lote se ha actualizado.',
      lote
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al actualizar lote.', error: error.message });
  }
}

/**
 * Eliminar lote en cascada (limpia materia prima asociada, detalles y el lote).
 * Replica LoteController::destroy() de Laravel.
 */
async function eliminarLoteCascada(req, res) {
  try {
    const idLote = Number(req.params.id);
    const lote = await Lote.findOne({ id_lote: idLote });
    if (!lote) {
      return res.status(404).json({ ok: false, message: 'Lote no encontrado.' });
    }

    // Paso 1: Obtener IDs de detalles para limpiar entradas en inventario_materia_prima
    const detalles = await Detalle.find({ id_lote: idLote }).select('id_detalles').lean();
    const detalleIds = detalles.map(d => d.id_detalles);

    if (detalleIds.length > 0) {
      await InventarioMateriaPrima.deleteMany({ id_detalles: { $in: detalleIds } });
    }

    // Paso 2: Eliminar detalles
    await Detalle.deleteMany({ id_lote: idLote });

    // Paso 3: Eliminar el lote
    await Lote.deleteOne({ id_lote: idLote });

    return res.json({
      ok: true,
      message: 'El lote y todos sus detalles asociados fueron eliminados correctamente.'
    });
  } catch (error) {
    console.error('Error al eliminar lote:', error);
    return res.status(500).json({ ok: false, message: 'Error al eliminar lote.', error: error.message });
  }
}

/**
 * Obtener detalles de un lote específico.
 * Replica LoteController::detalles() de Laravel.
 */
async function listarDetallesLote(req, res) {
  try {
    const idLote = Number(req.params.id);
    const lote = await Lote.findOne({ id_lote: idLote }).lean();
    if (!lote) {
      return res.status(404).json({ ok: false, message: 'Lote no encontrado.' });
    }

    const detalles = await Detalle.find({ id_lote: idLote }).sort({ id_detalles: -1 }).lean();

    return res.json({
      ok: true,
      lote,
      detalles
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al obtener detalles del lote.', error: error.message });
  }
}

/**
 * Registrar detalle de un lote y crear automáticamente registro en inventario_materia_prima.
 * Replica LoteController::storeDetalle() de Laravel.
 */
async function crearDetalleLote(req, res) {
  try {
    const { id_lote, unidades, tipo_envase, capacidad, proveedor } = req.body;

    if (!id_lote || unidades == null) {
      return res.status(400).json({ ok: false, message: 'ID de lote y unidades son obligatorios.' });
    }

    const loteExiste = await Lote.findOne({ id_lote: Number(id_lote) });
    if (!loteExiste) {
      return res.status(404).json({ ok: false, message: 'El lote especificado no existe.' });
    }

    const nextIdDetalle = await getNextId(Detalle, 'id_detalles');

    const nuevoDetalle = new Detalle({
      id_detalles: nextIdDetalle,
      id_lote: Number(id_lote),
      unidades: Number(unidades),
      tipo_envase: tipo_envase || '',
      capacidad: capacidad || '',
      proveedor: proveedor || ''
    });

    await nuevoDetalle.save();

    // Auto-crear entrada en inventario_materia_prima
    const nextIdInventario = await getNextId(InventarioMateriaPrima, 'id_inventario_materia');
    await InventarioMateriaPrima.create({
      id_inventario_materia: nextIdInventario,
      ingreso: Number(unidades),
      fecha: new Date(),
      bodega: 'Bodega Principal',
      id_detalles: nextIdDetalle,
      id_retornables: null
    });

    return res.status(201).json({
      ok: true,
      message: 'Los detalles se registraron exitosamente y se ingresaron a materia prima.',
      detalle: nuevoDetalle
    });
  } catch (error) {
    console.error('Error al crear detalle de lote:', error);
    return res.status(500).json({ ok: false, message: 'Error al registrar detalle.', error: error.message });
  }
}

/**
 * Actualizar detalle de un lote.
 * Replica LoteController::updateDetalle() de Laravel.
 */
async function actualizarDetalleLote(req, res) {
  try {
    const idDetalle = Number(req.params.id);
    const { unidades, tipo_envase, capacidad, proveedor } = req.body;

    const detalle = await Detalle.findOne({ id_detalles: idDetalle });
    if (!detalle) {
      return res.status(404).json({ ok: false, message: 'Detalle no encontrado.' });
    }

    if (unidades != null) detalle.unidades = Number(unidades);
    if (tipo_envase !== undefined) detalle.tipo_envase = tipo_envase;
    if (capacidad !== undefined) detalle.capacidad = capacidad;
    if (proveedor !== undefined) detalle.proveedor = proveedor;

    await detalle.save();

    return res.json({
      ok: true,
      message: 'Los detalles se actualizaron correctamente.',
      detalle
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al actualizar detalle.', error: error.message });
  }
}

module.exports = {
  listarLotes,
  crearLote,
  actualizarLote,
  eliminarLoteCascada,
  listarDetallesLote,
  crearDetalleLote,
  actualizarDetalleLote
};

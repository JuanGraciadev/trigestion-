const PresentacionProducto = require('../modelos/presentacionProducto');
const Producto = require('../modelos/producto');
const MateriaPrima = require('../modelos/materiaPrima');
const { getNextId } = require('../servicios/autoIncrement');

/**
 * Listar presentaciones comerciales. Puede filtrarse por id_producto.
 */
async function listarPresentaciones(req, res) {
  try {
    const idProducto = req.query.id_producto ? Number(req.query.id_producto) : null;
    const filtro = { activo: true };
    if (idProducto) filtro.id_producto = idProducto;

    const presentaciones = await PresentacionProducto.find(filtro)
      .sort({ id_producto: 1, unidades_por_paca: 1 })
      .lean();

    // Enriquecer con nombres de producto y materias primas
    const prodIds = [...new Set(presentaciones.map(p => p.id_producto))];
    const productos = await Producto.find({ id_producto: { $in: prodIds } }).lean();
    const prodMap = {};
    productos.forEach(p => { prodMap[p.id_producto] = p; });

    // Extraer todos los IDs de materia prima involucrados
    const mpIds = new Set();
    presentaciones.forEach(p => {
      (p.materiales_por_unidad || []).forEach(m => mpIds.add(m.id_materia_prima));
      (p.materiales_por_paca || []).forEach(m => mpIds.add(m.id_materia_prima));
    });

    const materias = await MateriaPrima.find({ id_materia_prima: { $in: [...mpIds] } }).lean();
    const mpMap = {};
    materias.forEach(m => { mpMap[m.id_materia_prima] = m; });

    const presentacionesEnriquecidas = presentaciones.map(p => {
      const prod = prodMap[p.id_producto];
      return {
        ...p,
        producto_nombre: prod ? prod.nombre : 'N/A',
        precio_producto_unitario: prod ? prod.precio : 0,
        materiales_por_unidad: (p.materiales_por_unidad || []).map(m => ({
          ...m,
          nombre: mpMap[m.id_materia_prima]?.nombre || m.nombre || 'Materia Prima #' + m.id_materia_prima,
          unidad_medida: mpMap[m.id_materia_prima]?.unidad_medida || m.unidad_medida || 'unidades',
          stock_disponible: mpMap[m.id_materia_prima]?.stock || 0
        })),
        materiales_por_paca: (p.materiales_por_paca || []).map(m => ({
          ...m,
          nombre: mpMap[m.id_materia_prima]?.nombre || m.nombre || 'Materia Prima #' + m.id_materia_prima,
          unidad_medida: mpMap[m.id_materia_prima]?.unidad_medida || m.unidad_medida || 'unidades',
          stock_disponible: mpMap[m.id_materia_prima]?.stock || 0
        }))
      };
    });

    return res.json({
      ok: true,
      data: presentacionesEnriquecidas
    });
  } catch (error) {
    console.error('Error al listar presentaciones:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener presentaciones.', error: error.message });
  }
}

/**
 * Crear una presentación de paca comercial.
 */
async function crearPresentacion(req, res) {
  try {
    const {
      id_producto,
      nombre,
      unidades_por_paca,
      precio_paca,
      materiales_por_unidad,
      materiales_por_paca
    } = req.body;

    if (!id_producto || !nombre || !unidades_por_paca) {
      return res.status(400).json({
        ok: false,
        message: 'Producto, nombre de presentación y unidades por paca son obligatorios.'
      });
    }

    const unids = Number(unidades_por_paca);
    if (isNaN(unids) || unids <= 0) {
      return res.status(400).json({
        ok: false,
        message: 'La cantidad de unidades por paca debe ser un número entero mayor a 0.'
      });
    }

    const producto = await Producto.findOne({ id_producto: Number(id_producto) });
    if (!producto) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado.' });
    }

    // Normalizar listas de insumos
    const matUnidad = Array.isArray(materiales_por_unidad)
      ? materiales_por_unidad.map(m => ({
          id_materia_prima: Number(m.id_materia_prima),
          nombre: m.nombre || '',
          cantidad: Math.max(0.0001, Number(m.cantidad) || 1),
          unidad_medida: m.unidad_medida || 'unidades'
        }))
      : [];

    const matPaca = Array.isArray(materiales_por_paca)
      ? materiales_por_paca.map(m => ({
          id_materia_prima: Number(m.id_materia_prima),
          nombre: m.nombre || '',
          cantidad: Math.max(0.0001, Number(m.cantidad) || 1),
          unidad_medida: m.unidad_medida || 'unidades'
        }))
      : [];

    const nextId = await getNextId(PresentacionProducto, 'id_presentacion');
    const precioCalculado = precio_paca != null && Number(precio_paca) > 0
      ? Number(precio_paca)
      : Number(producto.precio) * unids;

    const nueva = new PresentacionProducto({
      id_presentacion: nextId,
      id_producto: Number(id_producto),
      nombre: nombre.trim(),
      unidades_por_paca: unids,
      precio_paca: precioCalculado,
      materiales_por_unidad: matUnidad,
      materiales_por_paca: matPaca,
      activo: true
    });

    await nueva.save();

    return res.status(201).json({
      ok: true,
      message: `Presentación "${nueva.nombre}" configurada con éxito.`,
      presentacion: nueva
    });
  } catch (error) {
    console.error('Error al crear presentación:', error);
    return res.status(500).json({ ok: false, message: 'Error al configurar presentación.', error: error.message });
  }
}

/**
 * Actualizar una presentación.
 */
async function actualizarPresentacion(req, res) {
  try {
    const id = Number(req.params.id);
    const {
      nombre,
      unidades_por_paca,
      precio_paca,
      materiales_por_unidad,
      materiales_por_paca
    } = req.body;

    const presentacion = await PresentacionProducto.findOne({ id_presentacion: id });
    if (!presentacion) {
      return res.status(404).json({ ok: false, message: 'Presentación no encontrada.' });
    }

    if (nombre) presentacion.nombre = nombre.trim();
    if (unidades_por_paca != null) {
      const u = Number(unidades_por_paca);
      if (u <= 0) return res.status(400).json({ ok: false, message: 'Unidades por paca debe ser mayor a 0.' });
      presentacion.unidades_por_paca = u;
    }
    if (precio_paca != null) presentacion.precio_paca = Math.max(0, Number(precio_paca));

    if (materiales_por_unidad !== undefined && Array.isArray(materiales_por_unidad)) {
      presentacion.materiales_por_unidad = materiales_por_unidad.map(m => ({
        id_materia_prima: Number(m.id_materia_prima),
        nombre: m.nombre || '',
        cantidad: Math.max(0.0001, Number(m.cantidad) || 1),
        unidad_medida: m.unidad_medida || 'unidades'
      }));
    }

    if (materiales_por_paca !== undefined && Array.isArray(materiales_por_paca)) {
      presentacion.materiales_por_paca = materiales_por_paca.map(m => ({
        id_materia_prima: Number(m.id_materia_prima),
        nombre: m.nombre || '',
        cantidad: Math.max(0.0001, Number(m.cantidad) || 1),
        unidad_medida: m.unidad_medida || 'unidades'
      }));
    }

    await presentacion.save();

    return res.json({
      ok: true,
      message: 'Presentación actualizada con éxito.',
      presentacion
    });
  } catch (error) {
    console.error('Error al actualizar presentación:', error);
    return res.status(500).json({ ok: false, message: 'Error al actualizar presentación.', error: error.message });
  }
}

/**
 * Eliminar (desactivar) una presentación.
 */
async function eliminarPresentacion(req, res) {
  try {
    const id = Number(req.params.id);
    const presentacion = await PresentacionProducto.findOne({ id_presentacion: id });
    if (!presentacion) {
      return res.status(404).json({ ok: false, message: 'Presentación no encontrada.' });
    }

    presentacion.activo = false;
    await presentacion.save();

    return res.json({
      ok: true,
      message: 'Presentación eliminada.'
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al eliminar presentación.', error: error.message });
  }
}

module.exports = {
  listarPresentaciones,
  crearPresentacion,
  actualizarPresentacion,
  eliminarPresentacion
};

const MateriaPrima = require('../modelos/materiaPrima');
const MovimientoInventario = require('../modelos/movimientoInventario');
const { getNextId } = require('../servicios/autoIncrement');

/**
 * Devuelve solo los insumos con stock bajo o agotados.
 * Útil para paneles de alerta y dashboards.
 */
async function alertasStock(req, res) {
  try {
    const materias = await MateriaPrima.find({ estado: true })
      .select('id_materia_prima codigo nombre unidad_medida stock stock_minimo bodega')
      .lean();

    const agotados = materias.filter((m) => (m.stock || 0) <= 0);
    const stockBajo = materias.filter((m) => (m.stock || 0) > 0 && m.stock <= (m.stock_minimo || 10));

    return res.json({
      ok: true,
      hayAlertas: agotados.length > 0 || stockBajo.length > 0,
      totales: { agotados: agotados.length, stockBajo: stockBajo.length },
      agotados,
      stockBajo,
    });
  } catch (error) {
    console.error('Error al obtener alertas de stock:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener alertas.', error: error.message });
  }
}

/**
 * Listado de materias primas con KPIs y búsqueda.
 */
async function listarMateriasPrimas(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 50);
    const skip = (page - 1) * limit;
    const buscar = (req.query.buscar || '').trim();

    const filtro = { estado: true };
    if (buscar) {
      filtro.$or = [
        { nombre: { $regex: buscar, $options: 'i' } },
        { codigo: { $regex: buscar, $options: 'i' } },
        { unidad_medida: { $regex: buscar, $options: 'i' } }
      ];
    }

    const total = await MateriaPrima.countDocuments(filtro);
    const materias = await MateriaPrima.find(filtro)
      .sort({ nombre: 1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // KPIs generales
    const todas = await MateriaPrima.find({ estado: true }).select('stock stock_minimo').lean();
    const totalItems = todas.length;
    const sinStock = todas.filter(m => (m.stock || 0) <= 0).length;
    const stockBajo = todas.filter(m => (m.stock || 0) > 0 && m.stock <= (m.stock_minimo || 10)).length;
    const totalUnidades = todas.reduce((acc, m) => acc + (m.stock || 0), 0);

    return res.json({
      ok: true,
      data: materias,
      kpis: {
        totalItems,
        sinStock,
        stockBajo,
        totalUnidades
      },
      total,
      pagina_actual: page,
      total_paginas: Math.ceil(total / limit) || 1
    });
  } catch (error) {
    console.error('Error al listar materias primas:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener materias primas.', error: error.message });
  }
}

/**
 * Registrar una nueva materia prima.
 */
async function crearMateriaPrima(req, res) {
  try {
    const { codigo, nombre, unidad_medida, stock, stock_minimo, costo_unitario, bodega, descripcion } = req.body;

    if (!codigo || !nombre) {
      return res.status(400).json({ ok: false, message: 'El código y el nombre son obligatorios.' });
    }

    const codigoExiste = await MateriaPrima.findOne({ codigo: codigo.trim() });
    if (codigoExiste) {
      return res.status(400).json({ ok: false, message: `Ya existe una materia prima con el código "${codigo}".` });
    }

    const stockInicial = Math.max(0, Number(stock) || 0);
    const nextId = await getNextId(MateriaPrima, 'id_materia_prima');

    const nuevaMateria = new MateriaPrima({
      id_materia_prima: nextId,
      codigo: codigo.trim(),
      nombre: nombre.trim(),
      unidad_medida: (unidad_medida || 'unidades').trim().toLowerCase(),
      stock: stockInicial,
      stock_minimo: stock_minimo != null ? Math.max(0, Number(stock_minimo)) : 10,
      costo_unitario: costo_unitario != null ? Math.max(0, Number(costo_unitario)) : 0,
      bodega: bodega || 'Bodega Principal',
      descripcion: descripcion || '',
      estado: true
    });

    await nuevaMateria.save();

    // Si tiene stock inicial, registrar movimiento
    if (stockInicial > 0) {
      const nextIdMov = await getNextId(MovimientoInventario, 'id_movimiento');
      await MovimientoInventario.create({
        id_movimiento: nextIdMov,
        tipo_recurso: 'MATERIA_PRIMA',
        id_recurso: nuevaMateria.id_materia_prima,
        nombre_recurso: nuevaMateria.nombre,
        tipo_movimiento: 'ENTRADA',
        cantidad: stockInicial,
        stock_anterior: 0,
        stock_nuevo: stockInicial,
        origen: 'INICIAL',
        descripcion: 'Inventario inicial registrado',
        id_usuario: req.usuario ? req.usuario.id_usuario : 1,
        fecha: new Date()
      });
    }

    return res.status(201).json({
      ok: true,
      message: 'Materia prima creada con éxito.',
      materiaPrima: nuevaMateria
    });
  } catch (error) {
    console.error('Error al crear materia prima:', error);
    return res.status(500).json({ ok: false, message: 'Error al registrar materia prima.', error: error.message });
  }
}

/**
 * Actualizar una materia prima existente.
 */
async function actualizarMateriaPrima(req, res) {
  try {
    const id = Number(req.params.id);
    const { codigo, nombre, unidad_medida, stock_minimo, costo_unitario, bodega, descripcion } = req.body;

    const materia = await MateriaPrima.findOne({ id_materia_prima: id });
    if (!materia) {
      return res.status(404).json({ ok: false, message: 'Materia prima no encontrada.' });
    }

    if (codigo && codigo.trim() !== materia.codigo) {
      const codigoDuplicado = await MateriaPrima.findOne({ codigo: codigo.trim(), id_materia_prima: { $ne: id } });
      if (codigoDuplicado) {
        return res.status(400).json({ ok: false, message: `Ya existe otra materia prima con el código "${codigo}".` });
      }
      materia.codigo = codigo.trim();
    }

    if (nombre) materia.nombre = nombre.trim();
    if (unidad_medida) materia.unidad_medida = unidad_medida.trim().toLowerCase();
    if (stock_minimo != null) materia.stock_minimo = Math.max(0, Number(stock_minimo));
    if (costo_unitario != null) materia.costo_unitario = Math.max(0, Number(costo_unitario));
    if (bodega !== undefined) materia.bodega = bodega;
    if (descripcion !== undefined) materia.descripcion = descripcion;

    await materia.save();

    return res.json({
      ok: true,
      message: 'Materia prima actualizada correctamente.',
      materiaPrima: materia
    });
  } catch (error) {
    console.error('Error al actualizar materia prima:', error);
    return res.status(500).json({ ok: false, message: 'Error al actualizar materia prima.', error: error.message });
  }
}

/**
 * Registrar movimiento manual (Entrada, Salida o Ajuste) en una materia prima.
 */
async function registrarMovimiento(req, res) {
  try {
    const id = Number(req.params.id);
    const { tipo_movimiento, cantidad, motivo } = req.body;

    if (!['ENTRADA', 'SALIDA', 'AJUSTE'].includes(tipo_movimiento)) {
      return res.status(400).json({ ok: false, message: 'Tipo de movimiento inválido (ENTRADA, SALIDA, AJUSTE).' });
    }

    const cant = Number(cantidad);
    if (isNaN(cant) || cant <= 0) {
      return res.status(400).json({ ok: false, message: 'La cantidad debe ser un número positivo mayor a 0.' });
    }

    const materia = await MateriaPrima.findOne({ id_materia_prima: id });
    if (!materia) {
      return res.status(404).json({ ok: false, message: 'Materia prima no encontrada.' });
    }

    const stockAnterior = materia.stock || 0;
    let stockNuevo = stockAnterior;

    if (tipo_movimiento === 'ENTRADA') {
      stockNuevo = stockAnterior + cant;
    } else if (tipo_movimiento === 'SALIDA') {
      if (stockAnterior < cant) {
        return res.status(400).json({
          ok: false,
          message: `Stock insuficiente. Disponible: ${stockAnterior} ${materia.unidad_medida}, se intentó retirar: ${cant} ${materia.unidad_medida}.`
        });
      }
      stockNuevo = stockAnterior - cant;
    } else if (tipo_movimiento === 'AJUSTE') {
      stockNuevo = cant;
    }

    materia.stock = stockNuevo;
    await materia.save();

    const nextIdMov = await getNextId(MovimientoInventario, 'id_movimiento');
    const movimiento = await MovimientoInventario.create({
      id_movimiento: nextIdMov,
      tipo_recurso: 'MATERIA_PRIMA',
      id_recurso: materia.id_materia_prima,
      nombre_recurso: materia.nombre,
      tipo_movimiento,
      cantidad: tipo_movimiento === 'AJUSTE' ? Math.abs(stockNuevo - stockAnterior) : cant,
      stock_anterior: stockAnterior,
      stock_nuevo: stockNuevo,
      origen: tipo_movimiento === 'ENTRADA' ? 'ENTRADA_MANUAL' : tipo_movimiento === 'SALIDA' ? 'SALIDA_MANUAL' : 'AJUSTE',
      descripcion: motivo || `Movimiento manual de ${tipo_movimiento.toLowerCase()}`,
      id_usuario: req.usuario ? req.usuario.id_usuario : 1,
      fecha: new Date()
    });

    return res.json({
      ok: true,
      message: `Movimiento de ${tipo_movimiento} registrado con éxito. Nuevo stock: ${stockNuevo} ${materia.unidad_medida}.`,
      materiaPrima: materia,
      movimiento
    });
  } catch (error) {
    console.error('Error al registrar movimiento:', error);
    return res.status(500).json({ ok: false, message: 'Error al registrar movimiento.', error: error.message });
  }
}

/**
 * Eliminar (desactivar) una materia prima.
 */
async function eliminarMateriaPrima(req, res) {
  try {
    const id = Number(req.params.id);
    const materia = await MateriaPrima.findOne({ id_materia_prima: id });
    if (!materia) {
      return res.status(404).json({ ok: false, message: 'Materia prima no encontrada.' });
    }

    materia.estado = false;
    await materia.save();

    return res.json({
      ok: true,
      message: 'Materia prima desactivada del catálogo.'
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al eliminar materia prima.', error: error.message });
  }
}

module.exports = {
  alertasStock,
  listarMateriasPrimas,
  crearMateriaPrima,
  actualizarMateriaPrima,
  registrarMovimiento,
  eliminarMateriaPrima
};

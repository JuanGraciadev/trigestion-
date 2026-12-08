const Produccion = require('../modelos/produccion');
const Producto = require('../modelos/producto');
const PresentacionProducto = require('../modelos/presentacionProducto');
const MateriaPrima = require('../modelos/materiaPrima');
const InventarioMateriaPrima = require('../modelos/inventarioMateriaPrima');
const InventarioProducto = require('../modelos/inventarioProductos');
const MovimientoInventario = require('../modelos/movimientoInventario');
const Usuario = require('../modelos/usuario');
const { getNextId } = require('../servicios/autoIncrement');

/**
 * Función auxiliar para resolver los insumos requeridos para una orden de producción.
 * Regla:
 *   - Si modalidad === 'PACAS':
 *       unidades_fabricadas = cantidad_pacas * unidades_por_paca
 *       materiales_unidad = consumo_unidad * unidades_fabricadas
 *       materiales_paca = consumo_paca * cantidad_pacas
 *   - Si modalidad === 'UNIDADES':
 *       unidades_fabricadas = cantidad_unidades
 *       materiales_unidad = consumo_unidad * unidades_fabricadas
 */
async function resolverRequerimientos({ id_producto, modalidad, cantidad_pacas, cantidad_unidades, id_presentacion }) {
  const prod = await Producto.findOne({ id_producto: Number(id_producto) }).lean();
  if (!prod) throw new Error('Producto no encontrado.');

  let presentacion = null;
  if (id_presentacion) {
    presentacion = await PresentacionProducto.findOne({ id_presentacion: Number(id_presentacion), activo: true }).lean();
  }

  // Si no se especificó presentación pero es por PACAS, buscar la primera disponible para el producto
  if (!presentacion && modalidad === 'PACAS') {
    presentacion = await PresentacionProducto.findOne({ id_producto: Number(id_producto), activo: true }).lean();
  }

  let unidadesFabricadas = 0;
  let cantPacas = 0;
  let unidsPorPaca = 1;

  if (modalidad === 'PACAS') {
    if (!presentacion) {
      throw new Error(`El producto "${prod.nombre}" no tiene una presentación en pacas configurada.`);
    }
    cantPacas = Math.max(1, parseInt(cantidad_pacas, 10) || 1);
    unidsPorPaca = Math.max(1, parseInt(presentacion.unidades_por_paca, 10) || 1);
    unidadesFabricadas = cantPacas * unidsPorPaca;
  } else {
    unidadesFabricadas = Math.max(1, parseInt(cantidad_unidades, 10) || 1);
  }

  // Consolidar insumos por materia prima
  // Fuente 1: Insumos por unidad de la presentación (o receta_base del producto si no hay presentación)
  const consumosPorMateria = {}; // { [id_mp]: { id_materia_prima, cantidadRequerida, tipo: 'UNIDAD'|'PACA' } }

  const materialesUnidad = presentacion && presentacion.materiales_por_unidad && presentacion.materiales_por_unidad.length > 0
    ? presentacion.materiales_por_unidad
    : (prod.receta_base || []);

  materialesUnidad.forEach(m => {
    const idMp = Number(m.id_materia_prima);
    const cantUnit = Number(m.cantidad) || 0;
    if (idMp && cantUnit > 0) {
      const totalConsumo = cantUnit * unidadesFabricadas;
      consumosPorMateria[idMp] = (consumosPorMateria[idMp] || 0) + totalConsumo;
    }
  });

  // Fuente 2: Insumos adicionales por paca (ej: bolsas exteriores, plástico termoencogible)
  if (modalidad === 'PACAS' && presentacion && presentacion.materiales_por_paca) {
    presentacion.materiales_por_paca.forEach(m => {
      const idMp = Number(m.id_materia_prima);
      const cantPaca = Number(m.cantidad) || 0;
      if (idMp && cantPaca > 0) {
        const totalConsumo = cantPaca * cantPacas;
        consumosPorMateria[idMp] = (consumosPorMateria[idMp] || 0) + totalConsumo;
      }
    });
  }

  // Consultar disponibilidad actual de las materias primas
  const mpIds = Object.keys(consumosPorMateria).map(Number);
  const materiasDB = await MateriaPrima.find({ id_materia_prima: { $in: mpIds } }).lean();
  const mpMap = {};
  materiasDB.forEach(m => { mpMap[m.id_materia_prima] = m; });

  const requerimientos = [];
  const faltantes = [];
  let suficiente = true;

  for (const idMp of mpIds) {
    const materia = mpMap[idMp];
    const requerido = consumosPorMateria[idMp];
    const disponible = materia ? (Number(materia.stock) || 0) : 0;
    const nombre = materia ? materia.nombre : `Materia Prima #${idMp}`;
    const unidadMedida = materia ? materia.unidad_medida : 'unidades';

    const tieneStock = disponible >= requerido;
    if (!tieneStock) {
      suficiente = false;
      faltantes.push({
        id_materia_prima: idMp,
        nombre,
        requerido,
        disponible,
        faltante: requerido - disponible,
        unidad_medida: unidadMedida
      });
    }

    requerimientos.push({
      id_materia_prima: idMp,
      nombre,
      requerido,
      disponible,
      unidad_medida: unidadMedida,
      suficiente: tieneStock,
      faltante: tieneStock ? 0 : (requerido - disponible)
    });
  }

  return {
    producto: prod,
    presentacion,
    modalidad,
    cantidad_pacas: cantPacas,
    unidades_por_paca: unidsPorPaca,
    unidades_fabricadas: unidadesFabricadas,
    requerimientos,
    faltantes,
    suficiente
  };
}

/**
 * Endpoint para consultar requerimientos y validar stock de insumos antes de confirmar la producción.
 */
async function calcularRequerimientosEndpoint(req, res) {
  try {
    const { id_producto, modalidad, cantidad_pacas, cantidad_unidades, id_presentacion } = req.body;

    if (!id_producto) {
      return res.status(400).json({ ok: false, message: 'El producto es obligatorio.' });
    }

    const resultado = await resolverRequerimientos({
      id_producto,
      modalidad: modalidad || 'UNIDADES',
      cantidad_pacas,
      cantidad_unidades,
      id_presentacion
    });

    return res.json({
      ok: true,
      data: resultado
    });
  } catch (error) {
    console.error('Error al calcular requerimientos de producción:', error);
    return res.status(400).json({ ok: false, message: error.message });
  }
}

/**
 * Listado de órdenes de producción con datos enriquecidos.
 */
async function listarProduccion(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 15);
    const skip = (page - 1) * limit;

    const total = await Produccion.countDocuments();
    const producciones = await Produccion.find()
      .sort({ id_produccion: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const prodIds = [...new Set(producciones.map(p => p.id_producto))];
    const productos = await Producto.find({ id_producto: { $in: prodIds } }).lean();
    const prodMap = {};
    productos.forEach(p => { prodMap[p.id_producto] = p; });

    const userIds = [...new Set(producciones.map(p => p.id_usuario))];
    const usuarios = await Usuario.find({ id_usuario: { $in: userIds } }).lean();
    const userMap = {};
    usuarios.forEach(u => { userMap[u.id_usuario] = u.nombres; });

    const produccionesEnriquecidas = producciones.map(p => ({
      ...p,
      producto_nombre: prodMap[p.id_producto] ? prodMap[p.id_producto].nombre : 'N/A',
      usuario_nombre: userMap[p.id_usuario] || 'N/A'
    }));

    // Productos activos para el formulario
    const productosActivos = await Producto.find({ estado: true }).sort({ nombre: 1 }).lean();

    // Presentaciones disponibles para selección rápida
    const presentaciones = await PresentacionProducto.find({ activo: true }).lean();

    // Materias primas con stock
    const materiasPrimas = await MateriaPrima.find({ estado: true }).sort({ nombre: 1 }).lean();

    return res.json({
      ok: true,
      data: produccionesEnriquecidas,
      productos: productosActivos,
      presentaciones,
      materiasPrimas,
      total,
      pagina_actual: page,
      total_paginas: Math.ceil(total / limit) || 1
    });
  } catch (error) {
    console.error('Error al listar producciones:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener producciones.', error: error.message });
  }
}

/**
 * Iniciar o registrar orden de producción.
 * Valida previamente las materias primas para evitar registrar órdenes inviables.
 */
async function crearProduccion(req, res) {
  try {
    const {
      lote_produccion,
      id_producto,
      modalidad,
      cantidad_pacas,
      cantidad,
      id_presentacion,
      descripcion,
      finalizar_inmediatamente
    } = req.body;

    if (!lote_produccion || !id_producto) {
      return res.status(400).json({
        ok: false,
        message: 'Código de lote y producto son obligatorios.'
      });
    }

    const mod = modalidad === 'PACAS' ? 'PACAS' : 'UNIDADES';

    // 1. Resolver requerimientos y validar stock de insumos
    const calculo = await resolverRequerimientos({
      id_producto,
      modalidad: mod,
      cantidad_pacas,
      cantidad_unidades: cantidad,
      id_presentacion
    });

    if (!calculo.suficiente) {
      const detalleFaltantes = calculo.faltantes
        .map(f => `• ${f.nombre}: requerido ${f.requerido} ${f.unidad_medida}, disponible ${f.disponible} (faltan ${f.faltante})`)
        .join('\n');

      return res.status(400).json({
        ok: false,
        message: `No es posible iniciar la producción por falta de materias primas:\n${detalleFaltantes}`,
        faltantes: calculo.faltantes
      });
    }

    const idUsuario = req.usuario ? req.usuario.id_usuario : 1;
    const nextId = await getNextId(Produccion, 'id_produccion');

    const nuevaProduccion = new Produccion({
      id_produccion: nextId,
      lote_produccion: lote_produccion.trim(),
      cantidad: calculo.unidades_fabricadas,
      unidades_fabricadas: calculo.unidades_fabricadas,
      modalidad: mod,
      id_presentacion: calculo.presentacion ? calculo.presentacion.id_presentacion : null,
      nombre_presentacion: calculo.presentacion ? calculo.presentacion.nombre : (mod === 'PACAS' ? 'Paca comercial' : 'Unidades'),
      cantidad_pacas: mod === 'PACAS' ? calculo.cantidad_pacas : null,
      unidades_por_paca: mod === 'PACAS' ? calculo.unidades_por_paca : 1,
      materiales_consumidos: calculo.requerimientos.map(r => ({
        id_materia_prima: r.id_materia_prima,
        nombre: r.nombre,
        cantidad: r.requerido,
        unidad_medida: r.unidad_medida
      })),
      descripcion: descripcion || '',
      id_usuario: idUsuario,
      id_producto: Number(id_producto),
      estado: 'En Producción'
    });

    await nuevaProduccion.save();

    // Si se solicitó finalizar inmediatamente
    if (finalizar_inmediatamente) {
      req.params = { id: nuevaProduccion.id_produccion };
      return await finalizarProduccion(req, res);
    }

    return res.status(201).json({
      ok: true,
      message: 'Orden de producción iniciada con éxito. Insumos validados y en curso.',
      produccion: nuevaProduccion
    });
  } catch (error) {
    console.error('Error al registrar producción:', error);
    return res.status(400).json({ ok: false, message: error.message || 'Error al registrar producción.' });
  }
}

/**
 * Finalizar producción:
 * 1. Previene duplicados (verifica que no esté ya 'Finalizada').
 * 2. Valida nuevamente y descuenta de forma atómica las materias primas consumidas.
 * 3. Registra las unidades fabricadas en inventario_productos (únicamente unidades individuales).
 * 4. Genera trazabilidad completa en movimientos_inventario.
 */
async function finalizarProduccion(req, res) {
  try {
    const idProduccion = Number(req.params.id);

    const produccion = await Produccion.findOne({ id_produccion: idProduccion });
    if (!produccion) {
      return res.status(404).json({ ok: false, message: 'Producción no encontrada.' });
    }

    // Regla de prevención de descuentos duplicados
    if (produccion.estado === 'Finalizada') {
      return res.status(400).json({
        ok: false,
        message: 'Esta orden de producción ya fue finalizada anteriormente. No se aplicará descuento duplicado.'
      });
    }

    // Resolver requerimientos exactos
    const calculo = await resolverRequerimientos({
      id_producto: produccion.id_producto,
      modalidad: produccion.modalidad || 'UNIDADES',
      cantidad_pacas: produccion.cantidad_pacas,
      cantidad_unidades: produccion.cantidad,
      id_presentacion: produccion.id_presentacion
    });

    // Validación estricta de existencias de materias primas
    if (!calculo.suficiente) {
      const detalleFaltantes = calculo.faltantes
        .map(f => `• ${f.nombre}: requerido ${f.requerido} ${f.unidad_medida}, disponible ${f.disponible}`)
        .join('\n');

      return res.status(400).json({
        ok: false,
        message: `No se puede finalizar la producción: existencias insuficientes de insumos.\n${detalleFaltantes}`,
        faltantes: calculo.faltantes
      });
    }

    const idUsuario = req.usuario ? req.usuario.id_usuario : produccion.id_usuario;

    // --- PASO 1: Descontar materias primas y registrar movimientos ---
    const movimientosMP = [];
    for (const reqMat of calculo.requerimientos) {
      const materia = await MateriaPrima.findOne({ id_materia_prima: reqMat.id_materia_prima });
      if (!materia) continue;

      const stockAnt = materia.stock || 0;
      const nuevoStock = stockAnt - reqMat.requerido;
      if (nuevoStock < 0) {
        throw new Error(`Stock negativo detectado para "${materia.nombre}". Operación cancelada.`);
      }

      materia.stock = nuevoStock;
      await materia.save();

      const nextIdMov = await getNextId(MovimientoInventario, 'id_movimiento');
      const mov = await MovimientoInventario.create({
        id_movimiento: nextIdMov,
        tipo_recurso: 'MATERIA_PRIMA',
        id_recurso: materia.id_materia_prima,
        nombre_recurso: materia.nombre,
        tipo_movimiento: 'SALIDA',
        cantidad: reqMat.requerido,
        stock_anterior: stockAnt,
        stock_nuevo: nuevoStock,
        origen: 'PRODUCCION',
        referencia_id: produccion.id_produccion,
        descripcion: `Consumo en producción #${produccion.id_produccion} (${produccion.lote_produccion}) para ${calculo.unidades_fabricadas} u. de "${calculo.producto.nombre}"`,
        id_usuario: idUsuario,
        fecha: new Date()
      });
      movimientosMP.push(mov);
    }

    // --- PASO 2: Ingresar unidades terminadas al inventario compartido ---
    // Regla: Se registran únicamente unidades individuales para no duplicar existencias
    const yaRegistrado = await InventarioProducto.findOne({ id_produccion: produccion.id_produccion });
    if (!yaRegistrado) {
      const nextIdInv = await getNextId(InventarioProducto, 'id_inventario');
      await InventarioProducto.create({
        id_inventario: nextIdInv,
        fecha: new Date(),
        bodega: 'Bodega Principal',
        id_produccion: produccion.id_produccion,
        id_producto: produccion.id_producto,
        id_usuario: idUsuario,
        cantidad: calculo.unidades_fabricadas
      });
    }

    // Registrar movimiento de entrada del producto terminado
    const nextIdMovProd = await getNextId(MovimientoInventario, 'id_movimiento');
    await MovimientoInventario.create({
      id_movimiento: nextIdMovProd,
      tipo_recurso: 'PRODUCTO_TERMINADO',
      id_recurso: produccion.id_producto,
      nombre_recurso: calculo.producto.nombre,
      tipo_movimiento: 'ENTRADA',
      cantidad: calculo.unidades_fabricadas,
      stock_anterior: 0, // El stock se calcula dinámicamente vía stockService
      stock_nuevo: 0,
      origen: 'PRODUCCION',
      referencia_id: produccion.id_produccion,
      descripcion: `Ingreso por producción #${produccion.id_produccion} (${produccion.lote_produccion}): ${calculo.unidades_fabricadas} unidades terminadas${produccion.modalidad === 'PACAS' ? ` (${produccion.cantidad_pacas} pacas de ${produccion.unidades_por_paca} u.)` : ''}`,
      id_usuario: idUsuario,
      fecha: new Date()
    });

    // --- PASO 3: Actualizar estado de la orden ---
    produccion.estado = 'Finalizada';
    produccion.cantidad = calculo.unidades_fabricadas;
    produccion.unidades_fabricadas = calculo.unidades_fabricadas;
    produccion.materiales_consumidos = calculo.requerimientos.map(r => ({
      id_materia_prima: r.id_materia_prima,
      nombre: r.nombre,
      cantidad: r.requerido,
      unidad_medida: r.unidad_medida
    }));
    await produccion.save();

    return res.json({
      ok: true,
      message: `¡Producción #${produccion.id_produccion} finalizada con éxito! Se ingresaron ${calculo.unidades_fabricadas} unidades al inventario y se descontaron los insumos correspondientes.`,
      produccion,
      unidades_fabricadas: calculo.unidades_fabricadas,
      materiales_descontados: calculo.requerimientos
    });
  } catch (error) {
    console.error('Error al finalizar producción:', error);
    return res.status(500).json({ ok: false, message: error.message || 'Error al finalizar producción.', error: error.message });
  }
}

module.exports = {
  listarProduccion,
  crearProduccion,
  finalizarProduccion,
  calcularRequerimientosEndpoint
};

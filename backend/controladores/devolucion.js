const DevolucionRetornables = require('../modelos/devolucionRetornables');
const Producto = require('../modelos/producto');
const Usuario = require('../modelos/usuario');
const Cliente = require('../modelos/cliente');
const Venta = require('../modelos/venta');
const DetalleVenta = require('../modelos/detalleVenta');
const Detalle = require('../modelos/detalle');
const Produccion = require('../modelos/produccion');
const InventarioMateriaPrima = require('../modelos/inventarioMateriaPrima');
const Lote = require('../modelos/lote');
const MateriaPrima = require('../modelos/materiaPrima');
const MovimientoInventario = require('../modelos/movimientoInventario');
const { getNextId } = require('../servicios/autoIncrement');

// Estados de venta que cuentan como "entregado al cliente" para balances
const ESTADOS_ENTREGA = ['Entregado', 'En Proceso'];

/**
 * Resuelve la trazabilidad completa de un producto retornable:
 * Producto → Producción → Inv. Materia Prima → Detalle → Lote
 * También resuelve la materia prima del envase desde la receta_base del producto.
 * Devuelve id_detalles, id_lote, tipo_envase, codigo_lote e id_materia_prima.
 */
async function resolverTrazabilidad(idProd) {
  let result = { id_detalles: null, id_lote: null, tipo_envase: '', codigo_lote: '', id_materia_prima: null };

  // 1. Buscar producciones vinculadas al producto (más reciente primero)
  const producciones = await Produccion.find({ id_producto: idProd })
    .sort({ id_produccion: -1 })
    .lean();

  for (const produccion of producciones) {
    // 1a. Si la producción tiene materiales_consumidos, buscar el envase allí
    if (produccion.materiales_consumidos && produccion.materiales_consumidos.length > 0) {
      // Buscar la materia prima del envase en la receta_base del producto
      const prod = await Producto.findOne({ id_producto: idProd }).lean();
      if (prod && prod.receta_base && prod.receta_base.length > 0) {
        // El primer item de la receta suele ser el envase principal (garrafón/botella)
        const recetaEnvase = prod.receta_base[0];
        result.id_materia_prima = recetaEnvase.id_materia_prima;
      }
    }

    // 1b. Buscar el registro de inventario de materia prima usado
    if (produccion.id_inventario_materia) {
      const imp = await InventarioMateriaPrima.findOne({
        id_inventario_materia: produccion.id_inventario_materia
      }).lean();
      if (imp && imp.id_detalles) {
        const detalle = await Detalle.findOne({ id_detalles: imp.id_detalles }).lean();
        if (detalle) {
          const lote = detalle.id_lote
            ? await Lote.findOne({ id_lote: detalle.id_lote }).lean()
            : null;

          result = {
            id_detalles: detalle.id_detalles,
            id_lote: detalle.id_lote || null,
            tipo_envase: detalle.tipo_envase || '',
            codigo_lote: lote ? lote.codigo_lote : '',
            id_materia_prima: result.id_materia_prima
          };
          break; // Cadena válida encontrada
        }
      }
    }
  }

  // 2. Si no se encontró id_materia_prima, usar la receta_base del producto
  if (!result.id_materia_prima) {
    const prod = await Producto.findOne({ id_producto: idProd }).lean();
    if (prod && prod.receta_base && prod.receta_base.length > 0) {
      result.id_materia_prima = prod.receta_base[0].id_materia_prima;
    }
  }

  return result;
}

/**
 * Calcula los balances de envases retornables por cliente y producto.
 * Considera ventas entregadas y en proceso (estados donde el envase ya está en manos del cliente).
 */
async function obtenerBalancesCalculados() {
  const productosRetornables = await Producto.find({ retornable: true }).lean();
  if (!productosRetornables.length) return [];

  const clientes = await Cliente.find().lean();
  if (!clientes.length) return [];

  const userIds = clientes.map(c => c.id_usuario);
  const usuarios = await Usuario.find({ id_usuario: { $in: userIds } }).lean();
  const userMap = {};
  usuarios.forEach(u => { userMap[u.id_usuario] = u; });

  const clienteMap = {};
  clientes.forEach(c => { clienteMap[c.id_usuario] = c.id_cliente; });

  // Ventas en estados de entrega (Entregado o En Proceso)
  const ventasEntregadas = await Venta.find({ estado: { $in: ESTADOS_ENTREGA } }).lean();
  const idVentasEntregadas = ventasEntregadas.map(v => v.id_venta);

  // Detalles de ventas de productos retornables
  const prodRetornableIds = productosRetornables.map(p => p.id_producto);
  const detallesVentas = idVentasEntregadas.length > 0 ? await DetalleVenta.find({
    id_venta: { $in: idVentasEntregadas },
    id_producto: { $in: prodRetornableIds }
  }).lean() : [];

  // Devoluciones registradas
  const devoluciones = await DevolucionRetornables.find({
    id_producto: { $in: prodRetornableIds }
  }).lean();

  const balances = [];

  for (const usuario of usuarios) {
    const idCli = clienteMap[usuario.id_usuario];
    if (!idCli) continue;

    for (const prod of productosRetornables) {
      // 1. Total entregado: suma de detalles de ventas entregadas de este cliente
      const ventasCliIds = ventasEntregadas.filter(v => v.id_cliente === idCli).map(v => v.id_venta);
      const entregado = detallesVentas
        .filter(d => ventasCliIds.includes(d.id_venta) && d.id_producto === prod.id_producto)
        .reduce((sum, d) => sum + (Number(d.cantidad) || 0), 0);

      // 2. Total devuelto: suma de devoluciones de este usuario para este producto
      const devuelto = devoluciones
        .filter(d => d.id_usuario === usuario.id_usuario && d.id_producto === prod.id_producto)
        .reduce((sum, d) => sum + (Number(d.cantidad) || 0), 0);

      if (entregado > 0 || devuelto > 0) {
        balances.push({
          id_usuario: usuario.id_usuario,
          cliente_nombre: usuario.nombres,
          cliente_documento: usuario.documento_numero || '',
          id_producto: prod.id_producto,
          producto_nombre: prod.nombre,
          total_entregado: entregado,
          total_devuelto: devuelto,
          en_consumo: Math.max(0, entregado - devuelto)
        });
      }
    }
  }

  balances.sort((a, b) => a.cliente_nombre.localeCompare(b.cliente_nombre));
  return balances;
}

/**
 * Listado de balances de clientes, historial de devoluciones y KPIs.
 */
async function listarDevoluciones(req, res) {
  try {
    const balances = await obtenerBalancesCalculados();

    const historial = await DevolucionRetornables.find()
      .sort({ fecha: -1 })
      .limit(50)
      .lean();

    // Enriquecer historial con producto, usuario, lote y detalle
    const prodIds = [...new Set(historial.map(h => h.id_producto))];
    const productos = await Producto.find({ id_producto: { $in: prodIds } }).lean();
    const prodMap = {};
    productos.forEach(p => { prodMap[p.id_producto] = p.nombre; });

    const userIds = [...new Set(historial.map(h => h.id_usuario))];
    const usuarios = await Usuario.find({ id_usuario: { $in: userIds } }).lean();
    const userMap = {};
    usuarios.forEach(u => { userMap[u.id_usuario] = u.nombres; });

    // Trazabilidad: detalle y lote de cada devolución
    const detIds = [...new Set(historial.map(h => h.id_detalles).filter(Boolean))];
    const loteIds = [...new Set(historial.map(h => h.id_lote).filter(Boolean))];

    const detallesArr = detIds.length > 0
      ? await Detalle.find({ id_detalles: { $in: detIds } }).lean()
      : [];
    const detMapH = {};
    detallesArr.forEach(d => { detMapH[d.id_detalles] = d; });

    const lotesArr = loteIds.length > 0
      ? await Lote.find({ id_lote: { $in: loteIds } }).lean()
      : [];
    const loteMap = {};
    lotesArr.forEach(l => { loteMap[l.id_lote] = l; });

    const historialEnriquecido = historial.map(h => {
      const det = h.id_detalles ? detMapH[h.id_detalles] : null;
      const lote = h.id_lote ? loteMap[h.id_lote] : null;
      return {
        ...h,
        producto_nombre: prodMap[h.id_producto] || 'N/A',
        usuario_nombre: userMap[h.id_usuario] || 'N/A',
        tipo_envase: det ? det.tipo_envase : '',
        codigo_lote: lote ? lote.codigo_lote : '',
        estado_envase: h.estado_envase || 'bueno'
      };
    });

    const totalEntregados = balances.reduce((sum, b) => sum + b.total_entregado, 0);
    const totalDevueltos = balances.reduce((sum, b) => sum + b.total_devuelto, 0);
    const totalEnConsumo = balances.reduce((sum, b) => sum + b.en_consumo, 0);

    return res.json({
      ok: true,
      balances,
      historial: historialEnriquecido,
      kpis: {
        totalEntregados,
        totalDevueltos,
        totalEnConsumo
      }
    });
  } catch (error) {
    console.error('Error al listar devoluciones:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener devoluciones.', error: error.message });
  }
}

/**
 * Registrar la devolución de envases retornables.
 * - Actualiza el stock en materias_primas
 * - Registra movimiento en movimientos_inventario (origen DEVOLUCION)
 * - Mantiene compatibilidad con inventario_materia_prima legacy
 */
async function registrarDevolucion(req, res) {
  try {
    const { id_usuario, id_producto, cantidad, bodega, estado_envase } = req.body;

    const idUserNum = Number(id_usuario);
    const idProdNum = Number(id_producto);
    const cantNum = parseInt(cantidad, 10);
    const danado = estado_envase === 'danado';
    const bodegaNombre = bodega || 'Bodega Principal';

    if (!idUserNum || !idProdNum || !cantNum || cantNum < 1) {
      return res.status(400).json({ ok: false, message: 'Usuario, producto y cantidad válida son obligatorios.' });
    }

    // Verificar que el producto sea retornable
    const prod = await Producto.findOne({ id_producto: idProdNum });
    if (!prod || !prod.retornable) {
      return res.status(400).json({ ok: false, message: 'El producto seleccionado no es de tipo retornable.' });
    }

    // Validar con el balance en consumo del cliente
    const balances = await obtenerBalancesCalculados();
    const match = balances.find(b => b.id_usuario === idUserNum && b.id_producto === idProdNum);
    const enConsumo = match ? match.en_consumo : 0;

    if (cantNum > enConsumo) {
      return res.status(400).json({
        ok: false,
        message: `Cantidad no permitida. El cliente solo tiene ${enConsumo} envase(s) en consumo pendientes de devolución.`
      });
    }

    // 1. Resolver trazabilidad: encontrar el lote/detalle original y la materia prima del envase
    const trazabilidad = await resolverTrazabilidad(idProdNum);

    // 2. Guardar registro de devolución con trazabilidad completa
    const nextIdRet = await getNextId(DevolucionRetornables, 'id_retornables');
    const devolucion = new DevolucionRetornables({
      id_retornables: nextIdRet,
      cantidad: cantNum,
      id_producto: idProdNum,
      id_usuario: idUserNum,
      fecha: new Date(),
      id_detalles: trazabilidad.id_detalles,
      id_lote: trazabilidad.id_lote,
      estado_envase: danado ? 'danado' : 'bueno'
    });
    await devolucion.save();

    // 3. Actualizar stock en materias_primas (si se encontró la materia prima del envase)
    let stockAnterior = 0;
    let stockNuevo = 0;
    let materiaPrimaInfo = null;

    if (trazabilidad.id_materia_prima) {
      const materiaPrima = await MateriaPrima.findOne({ id_materia_prima: trazabilidad.id_materia_prima });
      if (materiaPrima) {
        stockAnterior = materiaPrima.stock || 0;

        if (!danado) {
          // Envase en buen estado → reingresa al stock
          stockNuevo = stockAnterior + cantNum;
        } else {
          // Envase dañado → no reingresa, el stock no cambia (solo se registra la baja)
          stockNuevo = stockAnterior;
        }

        materiaPrima.stock = stockNuevo;
        await materiaPrima.save();

        materiaPrimaInfo = {
          id_materia_prima: materiaPrima.id_materia_prima,
          nombre: materiaPrima.nombre,
          unidad_medida: materiaPrima.unidad_medida
        };
      }
    }

    // 4. Registrar movimiento en movimientos_inventario (trazabilidad)
    const nextIdMov = await getNextId(MovimientoInventario, 'id_movimiento');
    await MovimientoInventario.create({
      id_movimiento: nextIdMov,
      tipo_recurso: 'MATERIA_PRIMA',
      id_recurso: trazabilidad.id_materia_prima || 0,
      nombre_recurso: materiaPrimaInfo ? materiaPrimaInfo.nombre : `Devolución de ${prod.nombre}`,
      tipo_movimiento: danado ? 'SALIDA' : 'ENTRADA',
      cantidad: cantNum,
      stock_anterior: stockAnterior,
      stock_nuevo: stockNuevo,
      origen: 'DEVOLUCION',
      descripcion: danado
        ? `Devolución de ${cantNum} envase(s) dañado(s) — Cliente: ${match ? match.cliente_nombre : 'N/A'} — Producto: ${prod.nombre}`
        : `Reingreso por devolución de ${cantNum} envase(s) en buen estado — Cliente: ${match ? match.cliente_nombre : 'N/A'} — Producto: ${prod.nombre}`,
      referencia_id: devolucion.id_retornables,
      id_usuario: req.usuario ? req.usuario.id_usuario : 1,
      fecha: new Date()
    });

    // 5. Mantener compatibilidad con inventario_materia_prima legacy
    const nextIdImp = await getNextId(InventarioMateriaPrima, 'id_inventario_materia');
    if (trazabilidad.id_detalles) {
      await InventarioMateriaPrima.create({
        id_inventario_materia: nextIdImp,
        ingreso: danado ? -cantNum : cantNum,
        fecha: new Date(),
        bodega: bodegaNombre,
        id_detalles: trazabilidad.id_detalles,
        id_retornables: devolucion.id_retornables
      });
    }

    const loteInfo = trazabilidad.codigo_lote ? ` (Lote: ${trazabilidad.codigo_lote})` : '';
    const mpInfo = materiaPrimaInfo ? ` — Materia Prima: ${materiaPrimaInfo.nombre} (Stock: ${stockNuevo} ${materiaPrimaInfo.unidad_medida})` : '';
    const msg = danado
      ? `Se registraron ${cantNum} envase(s) devueltos como DAÑADOS.${loteInfo}${mpInfo}`
      : `Se recibieron ${cantNum} envase(s) y reingresaron al stock de materia prima.${loteInfo}${mpInfo}`;

    return res.status(201).json({
      ok: true,
      message: msg,
      devolucion,
      trazabilidad,
      stockActualizado: materiaPrimaInfo ? { stock_anterior: stockAnterior, stock_nuevo: stockNuevo } : null
    });
  } catch (error) {
    console.error('Error al registrar devolución:', error);
    return res.status(500).json({ ok: false, message: 'Error al registrar devolución.', error: error.message });
  }
}

module.exports = {
  listarDevoluciones,
  registrarDevolucion
};

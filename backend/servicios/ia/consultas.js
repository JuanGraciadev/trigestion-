/**
 * Módulo de consultas de SOLO LECTURA para el Asistente IA de PATri-Gestion.
 *
 * IMPORTANTE:
 *  - Todas las funciones son exclusivamente READ (find / aggregate / countDocuments).
 *  - Ninguna función crea, modifica ni elimina datos.
 *  - Los datos de usuarios excluyen siempre: contraseña, remember_token.
 *  - La IA nunca ejecuta queries directamente; solo llama estas funciones.
 */

const Usuario             = require('../../modelos/usuario');
const Rol                 = require('../../modelos/rol');
const Producto            = require('../../modelos/producto');
const Categoria           = require('../../modelos/categoria');
const Venta               = require('../../modelos/venta');
const DetalleVenta        = require('../../modelos/detalleVenta');
const InventarioProducto  = require('../../modelos/inventarioProductos');
const InventarioMP        = require('../../modelos/inventarioMateriaPrima');
const Detalle             = require('../../modelos/detalle');
const Produccion          = require('../../modelos/produccion');
const Cliente             = require('../../modelos/cliente');

// Campos sensibles que NUNCA se envían a la IA
const CAMPOS_EXCLUIDOS_USUARIO = { contraseña: 0, remember_token: 0, _id: 0, __v: 0 };

// ─────────────────────────────────────────────────────────────────────────────
// USUARIOS
// ─────────────────────────────────────────────────────────────────────────────

/** Resumen general de usuarios por rol */
async function consultarUsuarios() {
  const [total, roles, porRol] = await Promise.all([
    Usuario.countDocuments(),
    Rol.find({}, { _id: 0, __v: 0 }).lean(),
    Usuario.aggregate([
      { $group: { _id: '$id_rol', total: { $sum: 1 } } }
    ])
  ]);

  // Mapear id_rol → nombre
  const mapaRoles = {};
  roles.forEach(r => { mapaRoles[r.id_rol] = r.nombre; });

  const distribucion = porRol.map(item => ({
    rol: mapaRoles[item._id] || `Rol #${item._id}`,
    total: item.total
  }));

  return { total, distribucion };
}

/** Lista de usuarios (sin datos sensibles) */
async function listarUsuarios({ limite = 20 } = {}) {
  return Usuario.find(
    {},
    { ...CAMPOS_EXCLUIDOS_USUARIO }
  )
    .sort({ createdAt: -1 })
    .limit(limite)
    .lean();
}

/** Conteo de usuarios activos e inactivos */
async function estadoUsuarios() {
  const [activos, inactivos] = await Promise.all([
    Usuario.countDocuments({ estado: true }),
    Usuario.countDocuments({ estado: false })
  ]);
  return { activos, inactivos };
}

// ─────────────────────────────────────────────────────────────────────────────
// CATEGORÍAS
// ─────────────────────────────────────────────────────────────────────────────

/** Todas las categorías con conteo de productos */
async function consultarCategorias() {
  const [categorias, productosPorCategoria] = await Promise.all([
    Categoria.find({}, { _id: 0, __v: 0 }).lean(),
    Producto.aggregate([
      { $group: { _id: '$id_categoria', total: { $sum: 1 } } }
    ])
  ]);

  const mapa = {};
  productosPorCategoria.forEach(p => { mapa[p._id] = p.total; });

  return categorias.map(cat => ({
    id_categoria: cat.id_categoria,
    nombre: cat.nombre,
    descripcion: cat.descripcion || '',
    estado: cat.estado,
    total_productos: mapa[cat.id_categoria] || 0
  }));
}

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCTOS
// ─────────────────────────────────────────────────────────────────────────────

/** Lista de productos con nombre de categoría */
async function consultarProductos({ soloActivos = false } = {}) {
  const filtro = soloActivos ? { estado: true } : {};
  const [productos, categorias] = await Promise.all([
    Producto.find(filtro, { _id: 0, __v: 0 }).lean(),
    Categoria.find({}, { _id: 0, id_categoria: 1, nombre: 1 }).lean()
  ]);

  const mapaCat = {};
  categorias.forEach(c => { mapaCat[c.id_categoria] = c.nombre; });

  return productos.map(p => ({
    id_producto: p.id_producto,
    nombre: p.nombre,
    precio: p.precio,
    estado: p.estado,
    retornable: p.retornable,
    categoria: mapaCat[p.id_categoria] || `Categoría #${p.id_categoria}`
  }));
}

/** Buscar producto por nombre (búsqueda parcial, insensible a mayúsculas) */
async function buscarProducto(nombreBuscado) {
  const regex = new RegExp(nombreBuscado, 'i');
  const [productos, categorias] = await Promise.all([
    Producto.find({ nombre: regex }, { _id: 0, __v: 0 }).lean(),
    Categoria.find({}, { _id: 0, id_categoria: 1, nombre: 1 }).lean()
  ]);

  const mapaCat = {};
  categorias.forEach(c => { mapaCat[c.id_categoria] = c.nombre; });

  return productos.map(p => ({
    id_producto: p.id_producto,
    nombre: p.nombre,
    precio: p.precio,
    estado: p.estado,
    retornable: p.retornable,
    categoria: mapaCat[p.id_categoria] || `Categoría #${p.id_categoria}`
  }));
}

/** Productos por categoría */
async function productosPorCategoria(nombreCategoria) {
  const regex = new RegExp(nombreCategoria, 'i');
  const cat = await Categoria.findOne({ nombre: regex }, { _id: 0 }).lean();
  if (!cat) return { categoria: nombreCategoria, productos: [], encontrado: false };

  const productos = await Producto.find(
    { id_categoria: cat.id_categoria },
    { _id: 0, nombre: 1, precio: 1, estado: 1, retornable: 1 }
  ).lean();

  return { categoria: cat.nombre, productos, encontrado: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// INVENTARIO DE PRODUCTOS TERMINADOS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Stock actual por producto: suma de cantidad en inventario_productos,
 * menos lo vendido (ventas con estado != 'Cancelada').
 */
async function consultarInventarioProductos() {
  const [ingresos, ventas, productos] = await Promise.all([
    InventarioProducto.aggregate([
      { $group: { _id: '$id_producto', total_ingresado: { $sum: '$cantidad' } } }
    ]),
    Venta.aggregate([
      { $match: { estado: { $ne: 'Cancelada' } } },
      { $group: { _id: '$id_producto', total_vendido: { $sum: '$cantidad' } } }
    ]),
    Producto.find({}, { _id: 0, id_producto: 1, nombre: 1, estado: 1 }).lean()
  ]);

  const mapaIngreso = {};
  ingresos.forEach(i => { mapaIngreso[i._id] = i.total_ingresado; });

  const mapaVentas = {};
  ventas.forEach(v => { mapaVentas[v._id] = v.total_vendido; });

  const mapaProducto = {};
  productos.forEach(p => { mapaProducto[p.id_producto] = p.nombre; });

  // Unir todos los id_producto únicos
  const ids = new Set([
    ...Object.keys(mapaIngreso).map(Number),
    ...Object.keys(mapaVentas).map(Number)
  ]);

  const stock = [];
  ids.forEach(id => {
    const ingresado = mapaIngreso[id] || 0;
    const vendido   = mapaVentas[id]  || 0;
    const disponible = ingresado - vendido;
    stock.push({
      id_producto: id,
      nombre: mapaProducto[id] || `Producto #${id}`,
      ingresado,
      vendido,
      disponible
    });
  });

  stock.sort((a, b) => b.disponible - a.disponible);
  return stock;
}

// ─────────────────────────────────────────────────────────────────────────────
// INVENTARIO DE MATERIA PRIMA
// ─────────────────────────────────────────────────────────────────────────────

/** Resumen de materia prima: registros totales, últimos ingresos */
async function consultarInventarioMP() {
  const [total, ultimosIngresos] = await Promise.all([
    InventarioMP.countDocuments(),
    InventarioMP.aggregate([
      { $sort: { fecha: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'detalles',
          localField: 'id_detalles',
          foreignField: 'id_detalles',
          as: 'detalle'
        }
      },
      { $unwind: { path: '$detalle', preserveNullAndEmpty: true } },
      {
        $project: {
          _id: 0,
          id_inventario_materia: 1,
          ingreso: 1,
          fecha: 1,
          bodega: 1,
          tipo_envase: '$detalle.tipo_envase',
          capacidad: '$detalle.capacidad',
          proveedor: '$detalle.proveedor',
          unidades: '$detalle.unidades'
        }
      }
    ])
  ]);

  return { total_registros: total, ultimos_ingresos: ultimosIngresos };
}

// ─────────────────────────────────────────────────────────────────────────────
// VENTAS
// ─────────────────────────────────────────────────────────────────────────────

/** Estadísticas generales de ventas */
async function consultarVentasResumen() {
  const [total, porEstado, ingresos] = await Promise.all([
    Venta.countDocuments(),
    Venta.aggregate([
      { $group: { _id: '$estado', total: { $sum: 1 }, monto: { $sum: '$total' } } }
    ]),
    Venta.aggregate([
      { $match: { estado: { $ne: 'Cancelada' } } },
      { $group: { _id: null, total_ingresos: { $sum: '$total' }, cantidad_ventas: { $sum: 1 } } }
    ])
  ]);

  return {
    total_ventas: total,
    ingresos_totales: ingresos[0]?.total_ingresos || 0,
    ventas_confirmadas: ingresos[0]?.cantidad_ventas || 0,
    por_estado: porEstado.map(e => ({ estado: e._id || 'Sin estado', total: e.total, monto: e.monto }))
  };
}

/** Ventas del mes actual */
async function consultarVentasMesActual() {
  const ahora = new Date();
  const inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const fin    = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0, 23, 59, 59);

  const [total, ingresos] = await Promise.all([
    Venta.countDocuments({ fecha: { $gte: inicio, $lte: fin } }),
    Venta.aggregate([
      { $match: { fecha: { $gte: inicio, $lte: fin }, estado: { $ne: 'Cancelada' } } },
      { $group: { _id: null, monto: { $sum: '$total' } } }
    ])
  ]);

  const mes = ahora.toLocaleString('es-CO', { month: 'long', year: 'numeric' });
  return { mes, total_ventas: total, ingresos: ingresos[0]?.monto || 0 };
}

/** Ventas del día de hoy */
async function consultarVentasHoy() {
  const hoy = new Date();
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const fin    = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59);

  const [total, ingresos] = await Promise.all([
    Venta.countDocuments({ fecha: { $gte: inicio, $lte: fin } }),
    Venta.aggregate([
      { $match: { fecha: { $gte: inicio, $lte: fin }, estado: { $ne: 'Cancelada' } } },
      { $group: { _id: null, monto: { $sum: '$total' } } }
    ])
  ]);

  return { total_ventas: total, ingresos: ingresos[0]?.monto || 0 };
}

/** Productos más vendidos (top N) */
async function consultarProductosMasVendidos({ top = 5 } = {}) {
  const [ranking, productos] = await Promise.all([
    Venta.aggregate([
      { $match: { estado: { $ne: 'Cancelada' } } },
      { $group: { _id: '$id_producto', total_vendido: { $sum: '$cantidad' }, ingresos: { $sum: '$total' } } },
      { $sort: { total_vendido: -1 } },
      { $limit: top }
    ]),
    Producto.find({}, { _id: 0, id_producto: 1, nombre: 1 }).lean()
  ]);

  const mapa = {};
  productos.forEach(p => { mapa[p.id_producto] = p.nombre; });

  return ranking.map((r, i) => ({
    posicion: i + 1,
    nombre: mapa[r._id] || `Producto #${r._id}`,
    total_vendido: r.total_vendido,
    ingresos: r.ingresos
  }));
}

/** Ventas recientes (últimas N) */
async function consultarVentasRecientes({ limite = 5 } = {}) {
  const [ventas, productos] = await Promise.all([
    Venta.find({}, { _id: 0, __v: 0 }).sort({ fecha: -1 }).limit(limite).lean(),
    Producto.find({}, { _id: 0, id_producto: 1, nombre: 1 }).lean()
  ]);

  const mapa = {};
  productos.forEach(p => { mapa[p.id_producto] = p.nombre; });

  return ventas.map(v => ({
    id_venta: v.id_venta,
    fecha: v.fecha,
    producto: mapa[v.id_producto] || `Producto #${v.id_producto}`,
    cantidad: v.cantidad,
    total: v.total,
    estado: v.estado,
    metodo_pago: v.metodo_pago
  }));
}

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCCIÓN
// ─────────────────────────────────────────────────────────────────────────────

/** Resumen de producciones */
async function consultarProduccion() {
  const [total, porEstado, productos] = await Promise.all([
    Produccion.countDocuments(),
    Produccion.aggregate([
      { $group: { _id: '$estado', total: { $sum: 1 }, unidades: { $sum: '$cantidad' } } }
    ]),
    Producto.find({}, { _id: 0, id_producto: 1, nombre: 1 }).lean()
  ]);

  return {
    total_ordenes: total,
    por_estado: porEstado.map(e => ({
      estado: e._id || 'Sin estado',
      total_ordenes: e.total,
      unidades_producidas: e.unidades
    }))
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTAR
// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
  // Usuarios
  consultarUsuarios,
  listarUsuarios,
  estadoUsuarios,
  // Categorías
  consultarCategorias,
  // Productos
  consultarProductos,
  buscarProducto,
  productosPorCategoria,
  // Inventario
  consultarInventarioProductos,
  consultarInventarioMP,
  // Ventas
  consultarVentasResumen,
  consultarVentasMesActual,
  consultarVentasHoy,
  consultarProductosMasVendidos,
  consultarVentasRecientes,
  // Producción
  consultarProduccion
};

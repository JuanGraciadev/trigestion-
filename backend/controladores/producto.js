const Producto = require('../modelos/producto');
const Categoria = require('../modelos/categoria');
const { getNextId } = require('../servicios/autoIncrement');
const { disponible, disponibleLote } = require('../servicios/stockService');

/**
 * Listado de productos para administración con stock en tiempo real y KPIs.
 * Replica ProductoController::index() de Laravel.
 */
async function listarProductos(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 16);
    const skip = (page - 1) * limit;

    const totalProductos = await Producto.countDocuments();
    const activos = await Producto.countDocuments({ estado: true });
    const inactivos = totalProductos - activos;

    const categorias = await Categoria.find().lean();
    const totalCategorias = categorias.length;
    const catMap = {};
    categorias.forEach(c => { catMap[c.id_categoria] = c.nombre; });

    const productos = await Producto.find()
      .sort({ id_producto: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const ids = productos.map(p => p.id_producto);
    const stockMap = await disponibleLote(ids);

    const productosConStock = productos.map(p => ({
      ...p,
      categoria_nombre: catMap[p.id_categoria] || '',
      stock: stockMap[p.id_producto] || 0
    }));

    return res.json({
      ok: true,
      data: productosConStock,
      categorias,
      kpis: {
        totalProductos,
        activos,
        inactivos,
        totalCategorias
      },
      pagina_actual: page,
      total_paginas: Math.ceil(totalProductos / limit) || 1
    });
  } catch (error) {
    console.error('Error al listar productos:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener productos.', error: error.message });
  }
}

/**
 * Crear nuevo producto.
 * Replica ProductoController::store() de Laravel.
 */
async function crearProducto(req, res) {
  try {
    const { nombre, precio, id_categoria, retornable } = req.body;
    let imagen = req.body.imagen || '';

    if (!nombre || precio == null || !id_categoria) {
      return res.status(400).json({
        ok: false,
        message: 'Nombre, precio y categoría son obligatorios.'
      });
    }

    if (req.file) {
      imagen = `uploads/productos/${req.file.filename}`;
    }

    const idUsuario = req.usuario ? req.usuario.id_usuario : 1;
    const nextId = await getNextId(Producto, 'id_producto');

    const nuevoProducto = new Producto({
      id_producto: nextId,
      nombre,
      precio: Number(precio),
      imagen,
      id_usuario: idUsuario,
      id_categoria: Number(id_categoria),
      retornable: retornable === true || retornable === 'true' || retornable === 1 || retornable === '1',
      estado: true
    });

    await nuevoProducto.save();

    return res.status(201).json({
      ok: true,
      message: 'Producto creado correctamente.',
      producto: nuevoProducto
    });
  } catch (error) {
    console.error('Error al crear producto:', error);
    return res.status(500).json({ ok: false, message: 'Error al crear producto.', error: error.message });
  }
}

/**
 * Actualizar producto existente.
 * Replica ProductoController::update() de Laravel.
 */
async function actualizarProducto(req, res) {
  try {
    const idProducto = Number(req.params.id);
    const { nombre, precio, id_categoria, retornable } = req.body;

    const producto = await Producto.findOne({ id_producto: idProducto });
    if (!producto) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado.' });
    }

    if (nombre) producto.nombre = nombre;
    if (precio != null) producto.precio = Number(precio);
    if (id_categoria) producto.id_categoria = Number(id_categoria);
    if (retornable !== undefined) {
      producto.retornable = retornable === true || retornable === 'true' || retornable === 1 || retornable === '1';
    }

    if (req.file) {
      producto.imagen = `uploads/productos/${req.file.filename}`;
    } else if (req.body.imagen !== undefined) {
      producto.imagen = req.body.imagen;
    }

    await producto.save();

    return res.json({
      ok: true,
      message: 'Producto actualizado correctamente.',
      producto
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al actualizar producto.', error: error.message });
  }
}

/**
 * Alternar estado activo / inactivo del producto.
 * Replica ProductoController::toggleEstado() de Laravel.
 */
async function toggleEstado(req, res) {
  try {
    const idProducto = Number(req.params.id);
    const producto = await Producto.findOne({ id_producto: idProducto });
    if (!producto) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado.' });
    }

    producto.estado = !producto.estado;
    await producto.save();

    const statusText = producto.estado ? 'habilitado' : 'inhabilitado';

    return res.json({
      ok: true,
      message: `El producto ha sido ${statusText}.`,
      estado: producto.estado
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al cambiar estado del producto.', error: error.message });
  }
}

/**
 * Eliminar producto.
 * Replica ProductoController::destroy() de Laravel.
 */
async function eliminarProducto(req, res) {
  try {
    const idProducto = Number(req.params.id);
    const producto = await Producto.findOne({ id_producto: idProducto });
    if (!producto) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado.' });
    }

    await Producto.deleteOne({ id_producto: idProducto });

    return res.json({
      ok: true,
      message: 'Producto eliminado correctamente.'
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al eliminar producto.', error: error.message });
  }
}

/**
 * Catálogo público / de clientes con filtros por categoría y stock disponible.
 * Replica ProductoController::catalogo() de Laravel.
 */
async function catalogoCliente(req, res) {
  try {
    const filtroCat = req.query.cat ? Number(req.query.cat) : null;

    const query = { estado: true };
    if (filtroCat) {
      query.id_categoria = filtroCat;
    }

    const productos = await Producto.find(query).sort({ id_producto: -1 }).lean();
    const categorias = await Categoria.find({ estado: true }).sort({ nombre: 1 }).lean();

    const ids = productos.map(p => p.id_producto);
    const stockMap = await disponibleLote(ids);

    const catMap = {};
    categorias.forEach(c => { catMap[c.id_categoria] = c.nombre; });

    const productosFormateados = productos.map(p => ({
      ...p,
      categoria_nombre: catMap[p.id_categoria] || '',
      stock: stockMap[p.id_producto] || 0
    }));

    return res.json({
      ok: true,
      productos: productosFormateados,
      categorias,
      filtroCat
    });
  } catch (error) {
    console.error('Error al obtener catálogo:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener catálogo.', error: error.message });
  }
}

module.exports = {
  listarProductos,
  crearProducto,
  actualizarProducto,
  toggleEstado,
  eliminarProducto,
  catalogoCliente
};

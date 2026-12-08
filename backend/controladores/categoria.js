const Categoria = require('../modelos/categoria');
const Producto = require('../modelos/producto');
const { getNextId } = require('../servicios/autoIncrement');

/**
 * Listado de categorías con conteo de productos y KPIs.
 * Replica CategoriaController::index() de Laravel.
 */
async function listarCategorias(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 12);
    const skip = (page - 1) * limit;

    const totalCats = await Categoria.countDocuments();
    const catsActivas = await Categoria.countDocuments({ estado: true });

    const categorias = await Categoria.find()
      .sort({ id_categoria: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Contar productos asociados por categoría
    const counts = await Producto.aggregate([
      { $group: { _id: '$id_categoria', count: { $sum: 1 } } }
    ]);
    const countsMap = {};
    counts.forEach(c => { countsMap[c._id] = c.count; });

    const totalProds = await Producto.countDocuments();

    const categoriasConConteo = categorias.map(c => ({
      ...c,
      productos_count: countsMap[c.id_categoria] || 0
    }));

    return res.json({
      ok: true,
      data: categoriasConConteo,
      kpis: {
        totalCats,
        catsActivas,
        totalProds
      },
      pagina_actual: page,
      total_paginas: Math.ceil(totalCats / limit) || 1
    });
  } catch (error) {
    console.error('Error al listar categorías:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener categorías.', error: error.message });
  }
}

/**
 * Crear nueva categoría.
 * Replica CategoriaController::store() de Laravel.
 */
async function crearCategoria(req, res) {
  try {
    const { nombre, descripcion } = req.body;
    let imagen = req.body.imagen || '';

    if (!nombre) {
      return res.status(400).json({ ok: false, message: 'El nombre de la categoría es obligatorio.' });
    }

    if (req.file) {
      imagen = `uploads/categorias/${req.file.filename}`;
    }

    const nextId = await getNextId(Categoria, 'id_categoria');

    const nuevaCategoria = new Categoria({
      id_categoria: nextId,
      nombre,
      descripcion: descripcion || '',
      imagen,
      estado: true
    });

    await nuevaCategoria.save();

    return res.status(201).json({
      ok: true,
      message: 'Categoría creada correctamente.',
      categoria: nuevaCategoria
    });
  } catch (error) {
    console.error('Error al crear categoría:', error);
    return res.status(500).json({ ok: false, message: 'Error al crear la categoría.', error: error.message });
  }
}

/**
 * Actualizar categoría existente.
 * Replica CategoriaController::update() de Laravel.
 */
async function actualizarCategoria(req, res) {
  try {
    const idCategoria = Number(req.params.id);
    const { nombre, descripcion } = req.body;

    const categoria = await Categoria.findOne({ id_categoria: idCategoria });
    if (!categoria) {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada.' });
    }

    if (nombre) categoria.nombre = nombre;
    if (descripcion !== undefined) categoria.descripcion = descripcion;

    if (req.file) {
      categoria.imagen = `uploads/categorias/${req.file.filename}`;
    } else if (req.body.imagen !== undefined) {
      categoria.imagen = req.body.imagen;
    }

    await categoria.save();

    return res.json({
      ok: true,
      message: 'Categoría actualizada correctamente.',
      categoria
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al actualizar categoría.', error: error.message });
  }
}

/**
 * Alternar estado activo / inactivo de la categoría.
 * Replica CategoriaController::toggleEstado() de Laravel.
 */
async function toggleEstado(req, res) {
  try {
    const idCategoria = Number(req.params.id);
    const categoria = await Categoria.findOne({ id_categoria: idCategoria });
    if (!categoria) {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada.' });
    }

    categoria.estado = !categoria.estado;
    await categoria.save();

    const statusText = categoria.estado ? 'habilitada' : 'inhabilitada';

    return res.json({
      ok: true,
      message: `La categoría ha sido ${statusText}.`,
      estado: categoria.estado
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al cambiar estado de categoría.', error: error.message });
  }
}

/**
 * Eliminar categoría si no tiene productos asociados.
 * Replica CategoriaController::destroy() de Laravel.
 */
async function eliminarCategoria(req, res) {
  try {
    const idCategoria = Number(req.params.id);
    const categoria = await Categoria.findOne({ id_categoria: idCategoria });
    if (!categoria) {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada.' });
    }

    const prodsCount = await Producto.countDocuments({ id_categoria: idCategoria });
    if (prodsCount > 0) {
      return res.status(400).json({
        ok: false,
        message: `La categoría tiene ${prodsCount} producto(s) asociado(s). Debe reasignarlos o eliminarlos primero.`
      });
    }

    await Categoria.deleteOne({ id_categoria: idCategoria });

    return res.json({
      ok: true,
      message: 'Categoría eliminada correctamente.'
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al eliminar categoría.', error: error.message });
  }
}

/**
 * Agregar un producto rápido asociado a una categoría.
 * Replica CategoriaController::agregarProducto() de Laravel.
 */
async function agregarProductoRapido(req, res) {
  try {
    const { nombre, precio, id_categoria } = req.body;

    if (!nombre || precio == null || !id_categoria) {
      return res.status(400).json({
        ok: false,
        message: 'Nombre, precio y categoría son obligatorios.'
      });
    }

    const catExiste = await Categoria.findOne({ id_categoria: Number(id_categoria) });
    if (!catExiste) {
      return res.status(404).json({ ok: false, message: 'La categoría seleccionada no existe.' });
    }

    const idUsuario = req.usuario ? req.usuario.id_usuario : 1;
    const nextId = await getNextId(Producto, 'id_producto');

    const nuevoProducto = new Producto({
      id_producto: nextId,
      nombre,
      precio: Number(precio),
      imagen: '',
      id_usuario: idUsuario,
      id_categoria: Number(id_categoria),
      retornable: false,
      estado: true
    });

    await nuevoProducto.save();

    return res.status(201).json({
      ok: true,
      message: 'El producto se ha agregado a la categoría exitosamente.',
      producto: nuevoProducto
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al agregar producto rápido.', error: error.message });
  }
}

module.exports = {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  toggleEstado,
  eliminarCategoria,
  agregarProductoRapido
};

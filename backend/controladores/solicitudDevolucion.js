const SolicitudDevolucion = require('../modelos/solicitudDevolucion');
const Producto            = require('../modelos/producto');
const Venta               = require('../modelos/venta');
const DetalleVenta        = require('../modelos/detalleVenta');
const Cliente             = require('../modelos/cliente');
const Usuario             = require('../modelos/usuario');
const { getNextId }       = require('../servicios/autoIncrement');

// ─── Cliente solicita devolver envase(s) ─────────────────────────────────────
async function crearSolicitud(req, res) {
  try {
    const idUsuario = req.usuario.id_usuario;
    const { id_producto, id_venta, cantidad, notas } = req.body;

    if (!id_producto || !id_venta || !cantidad || cantidad < 1) {
      return res.status(400).json({ ok: false, message: 'Producto, venta y cantidad son obligatorios.' });
    }

    // Verificar que el producto sea retornable
    const prod = await Producto.findOne({ id_producto: Number(id_producto), retornable: true });
    if (!prod) {
      return res.status(400).json({ ok: false, message: 'El producto seleccionado no es retornable.' });
    }

    // Verificar que la venta pertenece al cliente y está entregada
    const cliente = await Cliente.findOne({ id_usuario: idUsuario }).lean();
    if (!cliente) {
      return res.status(404).json({ ok: false, message: 'Cliente no encontrado.' });
    }
    const venta = await Venta.findOne({ id_venta: Number(id_venta), id_cliente: cliente.id_cliente }).lean();
    if (!venta) {
      return res.status(404).json({ ok: false, message: 'Venta no encontrada.' });
    }
    if (venta.estado !== 'Entregado') {
      return res.status(400).json({ ok: false, message: 'Solo puedes solicitar devolución de pedidos con estado "Entregado".' });
    }

    // Verificar que no exista ya una solicitud pendiente para esta venta+producto
    const yaExiste = await SolicitudDevolucion.findOne({
      id_usuario: idUsuario,
      id_venta: Number(id_venta),
      id_producto: Number(id_producto),
      estado: 'pendiente'
    });
    if (yaExiste) {
      return res.status(400).json({ ok: false, message: 'Ya tienes una solicitud pendiente para este producto en esta venta.' });
    }

    const nextId = await getNextId(SolicitudDevolucion, 'id_solicitud');
    const solicitud = await SolicitudDevolucion.create({
      id_solicitud: nextId,
      id_usuario:   idUsuario,
      id_producto:  Number(id_producto),
      id_venta:     Number(id_venta),
      cantidad:     Number(cantidad),
      notas:        notas || '',
      estado:       'pendiente',
      leida:        false
    });

    return res.status(201).json({
      ok: true,
      message: '¡Solicitud enviada! El equipo procesará tu devolución pronto.',
      solicitud
    });
  } catch (err) {
    console.error('Error al crear solicitud de devolución:', err);
    return res.status(500).json({ ok: false, message: 'Error al procesar la solicitud.' });
  }
}

// ─── Cliente: ver sus propias solicitudes ────────────────────────────────────
async function misSolicitudes(req, res) {
  try {
    const idUsuario = req.usuario.id_usuario;
    const solicitudes = await SolicitudDevolucion.find({ id_usuario: idUsuario })
      .sort({ createdAt: -1 })
      .lean();

    const prodIds = [...new Set(solicitudes.map(s => s.id_producto))];
    const productos = await Producto.find({ id_producto: { $in: prodIds } }).lean();
    const prodMap = {};
    productos.forEach(p => { prodMap[p.id_producto] = p.nombre; });

    const enriquecidas = solicitudes.map(s => ({
      ...s,
      producto_nombre: prodMap[s.id_producto] || `Producto #${s.id_producto}`
    }));

    return res.json({ ok: true, solicitudes: enriquecidas });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Error al obtener solicitudes.' });
  }
}

// ─── Admin/Trabajador: listar solicitudes pendientes (notificaciones) ─────────
async function listarSolicitudes(req, res) {
  try {
    const todas = await SolicitudDevolucion.find()
      .sort({ createdAt: -1 })
      .lean();

    const prodIds  = [...new Set(todas.map(s => s.id_producto))];
    const userIds  = [...new Set(todas.map(s => s.id_usuario))];

    const [productos, usuarios] = await Promise.all([
      Producto.find({ id_producto: { $in: prodIds } }).lean(),
      Usuario.find({ id_usuario: { $in: userIds } }, { contraseña: 0, remember_token: 0 }).lean()
    ]);

    const prodMap = {};
    productos.forEach(p => { prodMap[p.id_producto] = p.nombre; });
    const userMap = {};
    usuarios.forEach(u => { userMap[u.id_usuario] = u.nombres; });

    const enriquecidas = todas.map(s => ({
      ...s,
      producto_nombre: prodMap[s.id_producto] || `Producto #${s.id_producto}`,
      cliente_nombre:  userMap[s.id_usuario]  || `Usuario #${s.id_usuario}`
    }));

    const noLeidas = enriquecidas.filter(s => !s.leida && s.estado === 'pendiente').length;

    return res.json({ ok: true, solicitudes: enriquecidas, noLeidas });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Error al obtener solicitudes.' });
  }
}

// ─── Admin/Trabajador: marcar solicitudes como leídas ────────────────────────
async function marcarLeidas(req, res) {
  try {
    await SolicitudDevolucion.updateMany(
      { leida: false, estado: 'pendiente' },
      { $set: { leida: true } }
    );
    return res.json({ ok: true, message: 'Notificaciones marcadas como leídas.' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Error al marcar notificaciones.' });
  }
}

// ─── Admin/Trabajador: cambiar estado de solicitud ────────────────────────────
async function actualizarEstado(req, res) {
  try {
    const { id_solicitud, estado } = req.body;
    if (!['procesada', 'rechazada', 'pendiente'].includes(estado)) {
      return res.status(400).json({ ok: false, message: 'Estado inválido.' });
    }

    const sol = await SolicitudDevolucion.findOneAndUpdate(
      { id_solicitud: Number(id_solicitud) },
      { $set: { estado, leida: true } },
      { new: true }
    );

    if (!sol) return res.status(404).json({ ok: false, message: 'Solicitud no encontrada.' });

    return res.json({ ok: true, message: `Solicitud marcada como ${estado}.`, solicitud: sol });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Error al actualizar estado.' });
  }
}

module.exports = {
  crearSolicitud,
  misSolicitudes,
  listarSolicitudes,
  marcarLeidas,
  actualizarEstado
};

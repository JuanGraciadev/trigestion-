const Venta = require('../modelos/venta');
const DetalleVenta = require('../modelos/detalleVenta');
const Producto = require('../modelos/producto');
const PresentacionProducto = require('../modelos/presentacionProducto');
const MovimientoInventario = require('../modelos/movimientoInventario');
const Cliente = require('../modelos/cliente');
const Usuario = require('../modelos/usuario');
const { getNextId } = require('../servicios/autoIncrement');
const { disponible, disponibleLote } = require('../servicios/stockService');

// Almacén en memoria de carritos por usuario (o por id_usuario / sesión)
const carritosEnMemoria = new Map();

function getCarritoUsuario(idUsuario) {
  if (!carritosEnMemoria.has(idUsuario)) {
    carritosEnMemoria.set(idUsuario, {});
  }
  return carritosEnMemoria.get(idUsuario);
}

/**
 * Listado de ventas para el Administrador con métricas y datos de clientes.
 * Replica VentaController::index() de Laravel.
 */
async function listarVentas(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 15);
    const skip = (page - 1) * limit;

    const totalVentas = await Venta.countDocuments();
    const ventas = await Venta.find()
      .sort({ id_venta: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Clientes y Usuarios
    const clienteIds = [...new Set(ventas.map(v => v.id_cliente).filter(Boolean))];
    const clientes = await Cliente.find({ id_cliente: { $in: clienteIds } }).lean();
    const cliMap = {};
    clientes.forEach(c => { cliMap[c.id_cliente] = c.id_usuario; });

    const userIds = [...new Set(clientes.map(c => c.id_usuario))];
    const usuarios = await Usuario.find({ id_usuario: { $in: userIds } }).lean();
    const userMap = {};
    usuarios.forEach(u => { userMap[u.id_usuario] = u; });

    // Detalles de cada venta
    const ventaIds = ventas.map(v => v.id_venta);
    const detalles = await DetalleVenta.find({ id_venta: { $in: ventaIds } }).lean();

    const prodIds = [...new Set(detalles.map(d => d.id_producto))];
    const productos = await Producto.find({ id_producto: { $in: prodIds } }).lean();
    const prodMap = {};
    productos.forEach(p => { prodMap[p.id_producto] = p; });

    const ventasFormateadas = ventas.map(v => {
      const idUser = cliMap[v.id_cliente];
      const user = userMap[idUser] || null;

      const items = detalles.filter(d => d.id_venta === v.id_venta).map(d => ({
        ...d,
        producto_nombre: prodMap[d.id_producto] ? prodMap[d.id_producto].nombre : 'N/A',
        producto_img: prodMap[d.id_producto] ? prodMap[d.id_producto].imagen : ''
      }));

      return {
        ...v,
        cliente_nombre: user ? user.nombres : 'N/A',
        cliente_email: user ? user.correo_electronico : '',
        cliente_telefono: user ? user.telefono : '',
        cliente_direccion: user ? user.direccion : '',
        detalles: items
      };
    });

    // Métricas
    const stats = {
      Pendiente: await Venta.countDocuments({ estado: 'Pendiente' }),
      'En Proceso': await Venta.countDocuments({ estado: 'En Proceso' }),
      Entregado: await Venta.countDocuments({ estado: 'Entregado' }),
      Cancelado: await Venta.countDocuments({ estado: 'Cancelado' }),
      total_ingresos: 0
    };

    const ingresosAgg = await Venta.aggregate([
      { $match: { estado: { $nin: ['Pendiente', 'Cancelado'] } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    stats.total_ingresos = ingresosAgg.length > 0 ? ingresosAgg[0].total : 0;

    // Productos activos para el modal POS con stock en tiempo real
    const productosActivos = await Producto.find({ estado: true }).sort({ nombre: 1 }).lean();
    const stockMap = await disponibleLote(productosActivos.map(p => p.id_producto));
    const prodsConStock = productosActivos.map(p => ({
      ...p,
      stock: stockMap[p.id_producto] || 0
    }));

    // Lista de clientes registrados (rol 3)
    const clientesUsuarios = await Usuario.find({ id_rol: 3 }).sort({ nombres: 1 }).lean();
    const clientesLista = clientesUsuarios.map(u => {
      delete u.contraseña;
      return u;
    });

    // Presentaciones comerciales de pacas disponibles
    const presentaciones = await PresentacionProducto.find({ activo: true }).lean();

    return res.json({
      ok: true,
      data: ventasFormateadas,
      stats,
      productosActivos: prodsConStock,
      productos: prodsConStock,
      presentaciones,
      clientes: clientesLista,
      total: totalVentas,
      pagina_actual: page,
      total_paginas: Math.ceil(totalVentas / limit) || 1
    });
  } catch (error) {
    console.error('Error al listar ventas:', error);
    return res.status(500).json({ ok: false, message: 'Error al obtener ventas.', error: error.message });
  }
}

/**
 * Cambiar estado de una venta (Pendiente, En Proceso, Entregado, Cancelado).
 * Replica VentaController::cambiarEstado() de Laravel.
 */
async function cambiarEstado(req, res) {
  try {
    const { id_venta, estado } = req.body;
    const estadosPermitidos = ['Pendiente', 'En Proceso', 'Entregado', 'Cancelado'];

    if (!estadosPermitidos.includes(estado)) {
      return res.status(400).json({ ok: false, message: 'Estado inválido.' });
    }

    const venta = await Venta.findOne({ id_venta: Number(id_venta) });
    if (!venta) {
      return res.status(404).json({ ok: false, message: 'Venta no encontrada.' });
    }

    venta.estado = estado;
    if (req.usuario) {
      venta.id_usuario = req.usuario.id_usuario;
    }
    await venta.save();

    return res.json({
      ok: true,
      message: `El pedido #${venta.id_venta} ahora está en estado: ${estado}`,
      venta
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al cambiar estado.', error: error.message });
  }
}

/**
 * Registro de venta directa POS (Punto de Venta Administrativo).
 * Valida stock disponible, crea cliente si no existe y descuenta existencias en tiempo real.
 * Replica VentaController::crearPOS() de Laravel.
 */
async function crearPOS(req, res) {
  try {
    const { id_cliente, cliente_nombre, pos_producto, pos_cantidad, items: itemsBody, notas, metodo_pago } = req.body;

    let idUsuarioCliente = Number(id_cliente);

    // Normalizar lista de ítems provenientes del cuerpo o de los arreglos pos_producto/pos_cantidad
    let rawItems = [];
    if (Array.isArray(itemsBody) && itemsBody.length > 0) {
      rawItems = itemsBody;
    } else {
      const productosIds = Array.isArray(pos_producto) ? pos_producto.map(Number) : [Number(pos_producto)];
      const cantidades = Array.isArray(pos_cantidad) ? pos_cantidad.map(Number) : [Number(pos_cantidad)];
      rawItems = productosIds.map((pid, idx) => ({
        id_producto: pid,
        cantidad: cantidades[idx] || 1,
        tipo_venta: 'UNIDAD'
      }));
    }

    if (!rawItems.length || rawItems.some(p => !p.id_producto || isNaN(p.id_producto) || Number(p.id_producto) <= 0)) {
      return res.status(400).json({ ok: false, message: 'Debe seleccionar al menos un producto válido.' });
    }

    // Si no se proporcionó id_cliente o es mostrador, asignar/crear usuario Cliente Mostrador
    if (!idUsuarioCliente || isNaN(idUsuarioCliente)) {
      let usuarioMostrador = await Usuario.findOne({ correo_electronico: 'mostrador@trigestion.com' });
      if (!usuarioMostrador) {
        const nextIdUser = await getNextId(Usuario, 'id_usuario');
        usuarioMostrador = await Usuario.create({
          id_usuario: nextIdUser,
          nombres: 'Cliente Mostrador / Venta Rápida',
          correo_electronico: 'mostrador@trigestion.com',
          contraseña: 'pos-internal-pass',
          id_rol: 3,
          estado: true,
          direccion: 'Punto de Venta / Mostrador',
          documento_numero: '2222222222',
          telefono: '0000000000'
        });
      }
      idUsuarioCliente = usuarioMostrador.id_usuario;
    }

    const prodIds = [...new Set(rawItems.map(i => Number(i.id_producto)))];
    const productos = await Producto.find({ id_producto: { $in: prodIds } }).lean();
    const prodMap = {};
    productos.forEach(p => { prodMap[p.id_producto] = p; });

    const presIds = rawItems.map(i => i.id_presentacion).filter(Boolean).map(Number);
    const presentaciones = presIds.length > 0 ? await PresentacionProducto.find({ id_presentacion: { $in: presIds } }).lean() : [];
    const presMap = {};
    presentaciones.forEach(pr => { presMap[pr.id_presentacion] = pr; });

    // Procesar y validar cada renglón de la venta
    const itemsValidados = [];
    const acumuladoPorProducto = {}; // Para validar stock total solicitado si repite producto

    for (const raw of rawItems) {
      const pid = Number(raw.id_producto);
      const prod = prodMap[pid];
      if (!prod) continue;

      const esPaca = raw.tipo_venta === 'PACA';
      let cantPacas = null;
      let unidsPorPaca = 1;
      let nombrePres = '';
      let idPres = raw.id_presentacion ? Number(raw.id_presentacion) : null;
      let precioUnit = Number(prod.precio);
      let unidadesTotales = 0;

      if (esPaca) {
        cantPacas = Math.max(1, parseInt(raw.cantidad_pacas, 10) || 1);
        let pres = idPres ? presMap[idPres] : null;
        if (!pres) {
          pres = await PresentacionProducto.findOne({ id_producto: pid, activo: true }).lean();
        }
        if (pres) {
          idPres = pres.id_presentacion;
          unidsPorPaca = Math.max(1, Number(pres.unidades_por_paca) || 1);
          nombrePres = pres.nombre;
          if (pres.precio_paca && Number(pres.precio_paca) > 0) {
            precioUnit = Number(pres.precio_paca) / unidsPorPaca;
          }
        } else {
          unidsPorPaca = Math.max(1, parseInt(raw.unidades_por_paca, 10) || 1);
          nombrePres = `Paca x ${unidsPorPaca}`;
        }
        unidadesTotales = cantPacas * unidsPorPaca;
      } else {
        unidadesTotales = Math.max(1, parseInt(raw.cantidad, 10) || 1);
      }

      // Acumular y validar stock disponible
      acumuladoPorProducto[pid] = (acumuladoPorProducto[pid] || 0) + unidadesTotales;
      const stockDisponible = await disponible(pid);

      if (stockDisponible < acumuladoPorProducto[pid]) {
        return res.status(400).json({
          ok: false,
          message: `Stock insuficiente para "${prod.nombre}". Disponible: ${stockDisponible} unidades (solicitadas: ${acumuladoPorProducto[pid]} u.${esPaca ? ` equivalentes a ${cantPacas} pacas de ${unidsPorPaca} u.` : ''}).`
        });
      }

      itemsValidados.push({
        id_producto: pid,
        producto_nombre: prod.nombre,
        tipo_venta: esPaca ? 'PACA' : 'UNIDAD',
        id_presentacion: idPres,
        nombre_presentacion: nombrePres,
        cantidad_pacas: cantPacas,
        unidades_por_paca: unidsPorPaca,
        cantidad: unidadesTotales, // Unidades individuales compartidas
        precio_unitario: precioUnit,
        descuento: Number(raw.descuento) || 0
      });
    }

    if (!itemsValidados.length) {
      return res.status(400).json({ ok: false, message: 'No se encontraron productos válidos seleccionados.' });
    }

    // Asegurar registro de Cliente
    let cliente = await Cliente.findOne({ id_usuario: idUsuarioCliente });
    if (!cliente) {
      const nextIdCli = await getNextId(Cliente, 'id_cliente');
      cliente = await Cliente.create({ id_cliente: nextIdCli, id_usuario: idUsuarioCliente });
    }

    const total = itemsValidados.reduce((sum, item) => sum + (item.precio_unitario * item.cantidad), 0);
    const idAdmin = req.usuario ? req.usuario.id_usuario : 1;
    const nextIdVenta = await getNextId(Venta, 'id_venta');

    let notasFinales = notas || 'Venta en mostrador (POS)';
    if (cliente_nombre && cliente_nombre.trim()) {
      notasFinales = `Cliente: ${cliente_nombre.trim()} | ${notasFinales}`;
    }

    const nuevaVenta = new Venta({
      id_venta: nextIdVenta,
      fecha: new Date(),
      cantidad: itemsValidados.reduce((sum, i) => sum + i.cantidad, 0),
      precio: total,
      estado: 'Entregado', // En POS se entrega inmediatamente
      id_cliente: cliente.id_cliente,
      id_usuario: idAdmin,
      id_producto: itemsValidados[0].id_producto,
      total,
      notas: notasFinales,
      metodo_pago: metodo_pago || 'Efectivo'
    });

    await nuevaVenta.save();

    // Crear detalles de la venta y registrar movimientos de salida
    for (const item of itemsValidados) {
      const nextIdDetalle = await getNextId(DetalleVenta, 'id_detalle_venta');
      await DetalleVenta.create({
        id_detalle_venta: nextIdDetalle,
        id_venta: nuevaVenta.id_venta,
        id_producto: item.id_producto,
        cantidad: item.cantidad, // Unidades individuales que descuentan del stock
        precio_unitario: item.precio_unitario,
        descuento: item.descuento || 0,
        tipo_venta: item.tipo_venta,
        id_presentacion: item.id_presentacion,
        nombre_presentacion: item.nombre_presentacion,
        cantidad_pacas: item.cantidad_pacas,
        unidades_por_paca: item.unidades_por_paca
      });

      // Trazabilidad en MovimientoInventario
      const nextIdMov = await getNextId(MovimientoInventario, 'id_movimiento');
      const descMov = item.tipo_venta === 'PACA'
        ? `Venta #${nuevaVenta.id_venta}: ${item.cantidad_pacas} pacas de ${item.unidades_por_paca} u. (${item.cantidad} unidades totales)`
        : `Venta #${nuevaVenta.id_venta}: ${item.cantidad} unidades individuales`;

      await MovimientoInventario.create({
        id_movimiento: nextIdMov,
        tipo_recurso: 'PRODUCTO_TERMINADO',
        id_recurso: item.id_producto,
        nombre_recurso: item.producto_nombre,
        tipo_movimiento: 'SALIDA',
        cantidad: item.cantidad,
        stock_anterior: 0,
        stock_nuevo: 0,
        origen: 'VENTA',
        referencia_id: nuevaVenta.id_venta,
        descripcion: descMov,
        id_usuario: idAdmin,
        fecha: new Date()
      });
    }

    return res.status(201).json({
      ok: true,
      message: `¡Venta #${nuevaVenta.id_venta} registrada con éxito! Total: $${total.toFixed(2)}`,
      venta: nuevaVenta,
      id_venta: nuevaVenta.id_venta
    });
  } catch (error) {
    console.error('Error al registrar venta POS:', error);
    return res.status(500).json({ ok: false, message: 'Error al registrar venta POS.', error: error.message });
  }
}

/**
 * Obtener comprobante / factura de una venta específica en formato JSON.
 * Replica VentaController::obtenerFactura() de Laravel.
 */
async function obtenerFactura(req, res) {
  try {
    const idVenta = Number(req.params.id);
    const venta = await Venta.findOne({ id_venta: idVenta }).lean();

    if (!venta) {
      return res.status(404).json({ ok: false, message: 'Venta no encontrada.' });
    }

    const cliente = await Cliente.findOne({ id_cliente: venta.id_cliente }).lean();
    const clienteUser = cliente ? await Usuario.findOne({ id_usuario: cliente.id_usuario }).lean() : null;

    const detalles = await DetalleVenta.find({ id_venta: idVenta }).lean();
    const prodIds = detalles.map(d => d.id_producto);
    const productos = await Producto.find({ id_producto: { $in: prodIds } }).lean();
    const prodMap = {};
    productos.forEach(p => { prodMap[p.id_producto] = p; });

    const items = detalles.map(d => ({
      producto_nombre: prodMap[d.id_producto] ? prodMap[d.id_producto].nombre : 'Producto #' + d.id_producto,
      producto_img: prodMap[d.id_producto] ? prodMap[d.id_producto].imagen : '',
      cantidad: d.cantidad,
      tipo_venta: d.tipo_venta || 'UNIDAD',
      cantidad_pacas: d.cantidad_pacas || null,
      unidades_por_paca: d.unidades_por_paca || 1,
      nombre_presentacion: d.nombre_presentacion || '',
      precio_unitario: d.precio_unitario,
      descuento: d.descuento || 0
    }));

    const fechaFormateada = venta.fecha ? new Date(venta.fecha).toLocaleDateString('es-CO') : '';

    return res.json({
      ok: true,
      factura: {
        id_venta: venta.id_venta,
        fecha: fechaFormateada,
        cliente: clienteUser ? clienteUser.nombres : 'Cliente General',
        email: clienteUser ? clienteUser.correo_electronico : '',
        telefono: clienteUser ? clienteUser.telefono : '',
        direccion: clienteUser ? clienteUser.direccion : '',
        metodo_pago: venta.metodo_pago || 'Efectivo',
        notas: venta.notas || '',
        items,
        total: venta.total
      }
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al obtener factura.', error: error.message });
  }
}

/**
 * Listado de compras del cliente autenticado.
 * Replica VentaController::misCompras() de Laravel.
 */
async function misCompras(req, res) {
  try {
    const idUsuario = req.usuario.id_usuario;
    const cliente = await Cliente.findOne({ id_usuario: idUsuario }).lean();

    if (!cliente) {
      return res.json({ ok: true, ventas: [] });
    }

    const ventas = await Venta.find({ id_cliente: cliente.id_cliente })
      .sort({ id_venta: -1 })
      .lean();

    const ventaIds = ventas.map(v => v.id_venta);
    const detalles = await DetalleVenta.find({ id_venta: { $in: ventaIds } }).lean();

    const prodIds = [...new Set(detalles.map(d => d.id_producto))];
    const productos = await Producto.find({ id_producto: { $in: prodIds } }).lean();
    const prodMap = {};
    productos.forEach(p => { prodMap[p.id_producto] = p; });

    const ventasConProductos = ventas.map(v => {
      const vDetalles = detalles.filter(d => d.id_venta === v.id_venta);
      const nombresProds = vDetalles.map(d => prodMap[d.id_producto]?.nombre || '').filter(Boolean).join(', ');

      return {
        ...v,
        productos_lista: nombresProds,
        detalles: vDetalles.map(d => ({
          ...d,
          producto_nombre: prodMap[d.id_producto]?.nombre || 'N/A',
          retornable:      prodMap[d.id_producto]?.retornable || false
        }))
      };
    });

    return res.json({
      ok: true,
      ventas: ventasConProductos
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al obtener compras.', error: error.message });
  }
}

// -----------------------------------------------------------------------------
// CARRITO DE COMPRAS (AJAX / API)
// -----------------------------------------------------------------------------

async function agregarAlCarrito(req, res) {
  try {
    const idUsuario = req.usuario ? req.usuario.id_usuario : 'anon';
    const idProducto = Number(req.body.id_producto);
    const cantidad = Math.max(1, parseInt(req.body.cantidad, 10) || 1);

    const prod = await Producto.findOne({ id_producto: idProducto, estado: true });
    if (!prod) {
      return res.status(404).json({ ok: false, msg: 'Producto no encontrado o inactivo.' });
    }

    const stock = await disponible(idProducto);
    if (stock < 1) {
      return res.status(400).json({ ok: false, msg: 'Sin stock disponible para este producto.' });
    }

    const carrito = getCarritoUsuario(idUsuario);

    if (carrito[idProducto]) {
      const nueva = carrito[idProducto].cantidad + cantidad;
      if (nueva > stock) {
        return res.status(400).json({ ok: false, msg: `Stock máximo disponible: ${stock} unidades.` });
      }
      carrito[idProducto].cantidad = nueva;
    } else {
      carrito[idProducto] = {
        id_producto: idProducto,
        nombre: prod.nombre,
        precio_unitario: Number(prod.precio),
        img: prod.imagen || '',
        cantidad
      };
    }

    const total_items = Object.values(carrito).reduce((sum, item) => sum + item.cantidad, 0);

    return res.json({
      ok: true,
      total_items,
      msg: 'Producto añadido al carrito'
    });
  } catch (error) {
    return res.status(500).json({ ok: false, msg: 'Error al agregar al carrito.', error: error.message });
  }
}

async function obtenerCarrito(req, res) {
  try {
    const idUsuario = req.usuario ? req.usuario.id_usuario : 'anon';
    const carrito = getCarritoUsuario(idUsuario);

    const items = Object.values(carrito);
    const total = items.reduce((sum, item) => sum + (item.precio_unitario * item.cantidad), 0);
    const total_items = items.reduce((sum, item) => sum + item.cantidad, 0);

    return res.json({
      ok: true,
      carrito: items,
      total,
      total_items
    });
  } catch (error) {
    return res.status(500).json({ ok: false, msg: 'Error al obtener carrito.', error: error.message });
  }
}

async function actualizarCarrito(req, res) {
  try {
    const idUsuario = req.usuario ? req.usuario.id_usuario : 'anon';
    const idProducto = Number(req.body.id_producto);
    let cantidad = parseInt(req.body.cantidad, 10);
    const carrito = getCarritoUsuario(idUsuario);

    if (isNaN(cantidad) || cantidad <= 0) {
      delete carrito[idProducto];
    } else {
      const stock = await disponible(idProducto);
      if (cantidad > stock) cantidad = stock;
      if (carrito[idProducto]) {
        carrito[idProducto].cantidad = cantidad;
      }
    }

    const items = Object.values(carrito);
    const total = items.reduce((sum, item) => sum + (item.precio_unitario * item.cantidad), 0);
    const total_items = items.reduce((sum, item) => sum + item.cantidad, 0);

    return res.json({
      ok: true,
      carrito: items,
      total,
      total_items
    });
  } catch (error) {
    return res.status(500).json({ ok: false, msg: 'Error al actualizar carrito.', error: error.message });
  }
}

async function eliminarDelCarrito(req, res) {
  try {
    const idUsuario = req.usuario ? req.usuario.id_usuario : 'anon';
    const idProducto = Number(req.body.id_producto);
    const carrito = getCarritoUsuario(idUsuario);

    delete carrito[idProducto];

    const items = Object.values(carrito);
    const total = items.reduce((sum, item) => sum + (item.precio_unitario * item.cantidad), 0);
    const total_items = items.reduce((sum, item) => sum + item.cantidad, 0);

    return res.json({
      ok: true,
      carrito: items,
      total,
      total_items
    });
  } catch (error) {
    return res.status(500).json({ ok: false, msg: 'Error al eliminar del carrito.', error: error.message });
  }
}

async function finalizarCompra(req, res) {
  try {
    const idUsuario = req.usuario ? req.usuario.id_usuario : null;
    if (!idUsuario) {
      return res.status(401).json({ ok: false, msg: 'Debe iniciar sesión para finalizar la compra.' });
    }

    const carrito = getCarritoUsuario(idUsuario);
    const items = Object.values(carrito);

    if (!items.length) {
      return res.status(400).json({ ok: false, msg: 'El carrito está vacío.' });
    }

    const { notas, metodo_pago } = req.body;

    // Verificar stock disponible para cada elemento
    for (const item of items) {
      const stock = await disponible(item.id_producto);
      if (stock < item.cantidad) {
        return res.status(400).json({
          ok: false,
          msg: `Stock insuficiente para "${item.nombre}". Disponible: ${stock} unidades.`
        });
      }
    }

    // Buscar o crear cliente
    let cliente = await Cliente.findOne({ id_usuario: idUsuario });
    if (!cliente) {
      const nextIdCli = await getNextId(Cliente, 'id_cliente');
      cliente = await Cliente.create({ id_cliente: nextIdCli, id_usuario: idUsuario });
    }

    const total = items.reduce((sum, item) => sum + (item.precio_unitario * item.cantidad), 0);
    const nextIdVenta = await getNextId(Venta, 'id_venta');

    const venta = new Venta({
      id_venta: nextIdVenta,
      fecha: new Date(),
      cantidad: items.reduce((sum, item) => sum + item.cantidad, 0),
      precio: total,
      estado: 'Pendiente', // Pedido online del cliente entra en estado Pendiente
      id_cliente: cliente.id_cliente,
      id_usuario: idUsuario,
      id_producto: items[0].id_producto,
      total,
      notas: notas || 'Pedido web del cliente',
      metodo_pago: metodo_pago || 'Efectivo'
    });

    await venta.save();

    for (const item of items) {
      const nextIdDetalle = await getNextId(DetalleVenta, 'id_detalle_venta');
      await DetalleVenta.create({
        id_detalle_venta: nextIdDetalle,
        id_venta: venta.id_venta,
        id_producto: item.id_producto,
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario,
        descuento: 0
      });
    }

    // Vaciar carrito del usuario
    carritosEnMemoria.delete(idUsuario);

    return res.status(201).json({
      ok: true,
      msg: `¡Pedido #${venta.id_venta} realizado con éxito!`,
      id_venta: venta.id_venta,
      total
    });
  } catch (error) {
    console.error('Error al finalizar compra:', error);
    return res.status(500).json({ ok: false, msg: 'Error al procesar la compra.', error: error.message });
  }
}

module.exports = {
  listarVentas,
  cambiarEstado,
  crearPOS,
  obtenerFactura,
  misCompras,
  agregarAlCarrito,
  obtenerCarrito,
  actualizarCarrito,
  eliminarDelCarrito,
  finalizarCompra
};

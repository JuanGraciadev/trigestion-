const ollamaService  = require('../servicios/ollamaService');
const consultas      = require('../servicios/ia/consultas');
const { detectarIntenciones } = require('../servicios/ia/intenciones');

/**
 * Ejecuta las herramientas de consulta detectadas y devuelve
 * un bloque de texto con los datos reales para inyectar al prompt.
 *
 * La IA nunca genera ni ejecuta queries; solo recibe el resultado
 * de estas funciones controladas de solo lectura.
 *
 * @param {Array<string>} intenciones - Lista de herramientas a ejecutar
 * @returns {string} - Contexto de datos formateado para el prompt
 */
async function ejecutarConsultas(intenciones) {
  if (!intenciones || intenciones.length === 0) return '';

  const bloques = [];

  // Ejecutar todas las consultas en paralelo para mayor velocidad
  const promesas = intenciones.map(async (intencion) => {
    try {
      // Herramientas con parámetros (formato "herramienta:parametro")
      if (intencion.startsWith('buscarProducto:')) {
        const nombre = intencion.split(':').slice(1).join(':');
        const datos = await consultas.buscarProducto(nombre);
        if (datos.length === 0) {
          return `[Búsqueda de producto "${nombre}"]\nNo se encontraron productos con ese nombre.`;
        }
        return `[Búsqueda de producto "${nombre}"]\n${JSON.stringify(datos, null, 2)}`;
      }

      if (intencion.startsWith('productosPorCategoria:')) {
        const cat = intencion.split(':').slice(1).join(':');
        const datos = await consultas.productosPorCategoria(cat);
        if (!datos.encontrado) {
          return `[Productos de categoría "${cat}"]\nNo se encontró una categoría con ese nombre.`;
        }
        return `[Productos de la categoría "${datos.categoria}"]\n${JSON.stringify(datos.productos, null, 2)}`;
      }

      // Herramientas sin parámetros
      switch (intencion) {
        case 'consultarUsuarios': {
          const datos = await consultas.consultarUsuarios();
          return `[Usuarios del sistema]\nTotal: ${datos.total}\nDistribución por rol:\n${datos.distribucion.map(d => `- ${d.rol}: ${d.total}`).join('\n')}`;
        }
        case 'estadoUsuarios': {
          const datos = await consultas.estadoUsuarios();
          return `[Estado de usuarios]\nActivos: ${datos.activos} | Inactivos: ${datos.inactivos}`;
        }
        case 'consultarCategorias': {
          const datos = await consultas.consultarCategorias();
          const lineas = datos.map(c =>
            `- ${c.nombre} (${c.total_productos} producto${c.total_productos !== 1 ? 's' : ''}, estado: ${c.estado ? 'activa' : 'inactiva'})`
          ).join('\n');
          return `[Categorías del sistema]\nTotal: ${datos.length}\n${lineas}`;
        }
        case 'consultarProductos': {
          const datos = await consultas.consultarProductos();
          const activos   = datos.filter(p => p.estado).length;
          const inactivos = datos.length - activos;
          const lineas = datos.map(p =>
            `- ${p.nombre} | Precio: $${p.precio} | Categoría: ${p.categoria} | ${p.estado ? 'Disponible' : 'Inactivo'}${p.retornable ? ' | Retornable' : ''}`
          ).join('\n');
          return `[Productos del sistema]\nTotal: ${datos.length} (${activos} activos, ${inactivos} inactivos)\n${lineas}`;
        }
        case 'consultarInventarioProductos': {
          const datos = await consultas.consultarInventarioProductos();
          const conStock   = datos.filter(d => d.disponible > 0);
          const sinStock   = datos.filter(d => d.disponible <= 0);
          const lineas = datos.map(d =>
            `- ${d.nombre}: ${d.disponible} unidades disponibles (ingresadas: ${d.ingresado}, vendidas: ${d.vendido})`
          ).join('\n');
          return `[Inventario de productos terminados]\nProductos con stock: ${conStock.length} | Agotados: ${sinStock.length}\n${lineas}`;
        }
        case 'consultarInventarioMP': {
          const datos = await consultas.consultarInventarioMP();
          const lineas = datos.ultimos_ingresos.map(i =>
            `- Fecha: ${new Date(i.fecha).toLocaleDateString('es-CO')} | Bodega: ${i.bodega || 'N/A'} | Tipo: ${i.tipo_envase || 'N/A'} | Capacidad: ${i.capacidad || 'N/A'} | Proveedor: ${i.proveedor || 'N/A'} | Unidades: ${i.unidades || 'N/A'} | Ingreso: ${i.ingreso}`
          ).join('\n');
          return `[Inventario de materia prima]\nTotal de registros: ${datos.total_registros}\nÚltimos ingresos:\n${lineas}`;
        }
        case 'consultarVentasResumen': {
          const datos = await consultas.consultarVentasResumen();
          const estados = datos.por_estado.map(e => `- ${e.estado}: ${e.total} venta(s), $${e.monto?.toLocaleString('es-CO') || 0}`).join('\n');
          return `[Resumen general de ventas]\nTotal ventas registradas: ${datos.total_ventas}\nIngresos confirmados: $${datos.ingresos_totales?.toLocaleString('es-CO') || 0}\nVentas confirmadas: ${datos.ventas_confirmadas}\nPor estado:\n${estados}`;
        }
        case 'consultarVentasMesActual': {
          const datos = await consultas.consultarVentasMesActual();
          return `[Ventas del mes actual (${datos.mes})]\nTotal ventas: ${datos.total_ventas}\nIngresos: $${datos.ingresos?.toLocaleString('es-CO') || 0}`;
        }
        case 'consultarVentasHoy': {
          const datos = await consultas.consultarVentasHoy();
          return `[Ventas de hoy]\nTotal ventas: ${datos.total_ventas}\nIngresos: $${datos.ingresos?.toLocaleString('es-CO') || 0}`;
        }
        case 'consultarProductosMasVendidos': {
          const datos = await consultas.consultarProductosMasVendidos({ top: 5 });
          if (datos.length === 0) return '[Productos más vendidos]\nNo hay ventas registradas aún.';
          const lineas = datos.map(d => `${d.posicion}. ${d.nombre} — ${d.total_vendido} unidades vendidas — $${d.ingresos?.toLocaleString('es-CO') || 0} en ingresos`).join('\n');
          return `[Productos más vendidos (Top 5)]\n${lineas}`;
        }
        case 'consultarVentasRecientes': {
          const datos = await consultas.consultarVentasRecientes({ limite: 5 });
          if (datos.length === 0) return '[Ventas recientes]\nNo hay ventas registradas.';
          const lineas = datos.map(v =>
            `- Venta #${v.id_venta} | ${new Date(v.fecha).toLocaleDateString('es-CO')} | ${v.producto} | Cantidad: ${v.cantidad} | Total: $${v.total} | Estado: ${v.estado || 'N/A'}`
          ).join('\n');
          return `[Últimas 5 ventas]\n${lineas}`;
        }
        case 'consultarProduccion': {
          const datos = await consultas.consultarProduccion();
          const estados = datos.por_estado.map(e => `- ${e.estado}: ${e.total_ordenes} orden(es), ${e.unidades_producidas} unidades`).join('\n');
          return `[Resumen de producción]\nTotal órdenes: ${datos.total_ordenes}\nPor estado:\n${estados}`;
        }
        default:
          return '';
      }
    } catch (err) {
      console.error(`Error ejecutando consulta "${intencion}":`, err.message);
      // No revelar detalles técnicos; solo omitir ese bloque
      return '';
    }
  });

  const resultados = await Promise.all(promesas);
  return resultados.filter(r => r && r.trim().length > 0).join('\n\n');
}

// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/ia/chat
 *
 * Flujo:
 *  1. Validar body
 *  2. Detectar intenciones en el mensaje
 *  3. Ejecutar consultas de solo lectura a MongoDB
 *  4. Inyectar datos reales en el contexto del prompt
 *  5. Llamar a Ollama / llama3:8b
 *  6. Devolver respuesta
 */
async function chatIA(req, res) {
  try {
    const { mensaje, historial = [] } = req.body;

    if (!mensaje || typeof mensaje !== 'string' || mensaje.trim() === '') {
      return res.status(400).json({
        ok: false,
        message: 'El campo "mensaje" es obligatorio y no puede estar vacío.'
      });
    }

    if (!Array.isArray(historial)) {
      return res.status(400).json({
        ok: false,
        message: 'El campo "historial" debe ser un array.'
      });
    }

    const mensajeLimpio = mensaje.trim();

    // 1. Detectar qué consultas necesita el mensaje
    const intenciones = detectarIntenciones(mensajeLimpio, historial);
    console.log(`[IA] Mensaje: "${mensajeLimpio}"`);
    console.log(`[IA] Intenciones detectadas: ${JSON.stringify(intenciones)}`);

    // 2. Ejecutar consultas de solo lectura y obtener contexto
    let contextoDatos = '';
    if (intenciones.length > 0) {
      try {
        contextoDatos = await ejecutarConsultas(intenciones);
        console.log(`[IA] Contexto generado (${contextoDatos.length} chars):\n${contextoDatos.substring(0, 500)}`);
      } catch (err) {
        console.error('[IA] Error al obtener contexto de MongoDB:', err.message);
      }
    } else {
      console.log('[IA] Sin intenciones detectadas, respuesta conversacional.');
    }

    // 3. Llamar a la IA con el contexto inyectado
    const respuesta = await ollamaService.chat(mensajeLimpio, historial, contextoDatos);

    return res.json({ ok: true, respuesta });

  } catch (error) {
    console.error('Error en chatIA:', error.message);

    if (error.code === 'OLLAMA_UNAVAILABLE') {
      return res.status(503).json({
        ok: false,
        message: 'No pude conectarme con el servicio de inteligencia artificial. Asegúrate de que Ollama esté activo.'
      });
    }
    if (error.code === 'MODEL_NOT_FOUND') {
      return res.status(404).json({
        ok: false,
        message: `Modelo no encontrado. Ejecuta: ollama pull ${ollamaService.OLLAMA_MODEL}`
      });
    }

    return res.status(500).json({
      ok: false,
      message: 'Error al procesar la solicitud con la IA.'
    });
  }
}

module.exports = { chatIA };

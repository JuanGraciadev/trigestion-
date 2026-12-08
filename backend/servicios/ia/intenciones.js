/**
 * Detector de intenciones para el Asistente IA de PATri-Gestion.
 *
 * Analiza el mensaje del usuario (y el historial reciente) y determina
 * qué herramientas de consulta deben ejecutarse antes de llamar a la IA.
 *
 * Principio: la IA NUNCA ejecuta queries; el backend detecta la intención
 * y le inyecta los datos reales en el contexto del prompt.
 */

// ── Helpers de detección ───────────────────────────────────────────────────
const tiene = (texto, palabras) =>
  palabras.some(p => texto.includes(p));

const PALABRAS = {
  usuario:    ['usuario', 'usuarios', 'trabajador', 'trabajadores', 'administrador', 'administradores', 'cliente', 'clientes', 'registrado', 'registrados', 'personal', 'rol', 'roles'],
  categoria:  ['categoría', 'categorias', 'categoria', 'categorías'],
  producto:   ['producto', 'productos', 'artículo', 'articulo', 'item', 'disponible', 'disponibles', 'precio', 'precios', 'retornable', 'retornables'],
  inventario: ['inventario', 'stock', 'existencia', 'existencias', 'almacén', 'almacen', 'bodega', 'disponible', 'disponibles', 'queda', 'quedan', 'agotado', 'agotados', 'poco', 'poca', 'bajo', 'baja'],
  inventarioMP:['materia prima', 'materia', 'insumo', 'insumos', 'envase', 'envases', 'tapa', 'tapas', 'sello', 'sellos', 'proveedor'],
  venta:      ['venta', 'ventas', 'vendido', 'vendimos', 'vendiste', 'vender', 'ingreso', 'ingresos', 'factura', 'cobrado', 'pedido', 'pedidos', 'compra', 'compras'],
  hoy:        ['hoy', 'día de hoy', 'este día'],
  mes:        ['mes', 'este mes', 'mes actual', 'mensual'],
  masVendido: ['más vendido', 'mas vendido', 'mayor venta', 'top venta', 'más demandado', 'mejor vendido'],
  reciente:   ['reciente', 'recientes', 'últimas ventas', 'ultimas ventas', 'última venta', 'ultima venta'],
  produccion: ['producción', 'produccion', 'produciendo', 'fabricación', 'lote', 'lotes', 'orden de producción'],
  buscarProd: ['busca', 'buscar', 'encuentra', 'información sobre', 'detalles de', 'cuánto cuesta', 'cuanto cuesta', 'precio de'],
  porCategoria: ['por categoría', 'por categoria', 'de la categoría', 'de la categoria', 'categoría x', 'en la categoría'],
  combinada:  ['poco inventario y', 'inventario y cuánto', 'inventario y ventas']
};

/**
 * Extrae el nombre del producto de una búsqueda tipo "busca el producto X"
 */
function extraerNombreProducto(texto) {
  const patrones = [
    /(?:busca|buscar|encuentra|información sobre|detalles de|precio de|cuánto cuesta|cuanto cuesta)\s+(?:el producto|la botella|el artículo|el item)?\s*[""']?([a-záéíóúüñ0-9\s\-\.]+)[""']?/i,
    /(?:producto|artículo)\s+[""']?([a-záéíóúüñ0-9\s\-\.]+)[""']?/i
  ];
  for (const pat of patrones) {
    const m = texto.match(pat);
    if (m && m[1] && m[1].trim().length > 1) return m[1].trim();
  }
  return null;
}

/**
 * Extrae el nombre de la categoría de una pregunta tipo "productos de la categoría X"
 */
function extraerNombreCategoria(texto) {
  const patrones = [
    /(?:de la categoría|de la categoria|en la categoría|en la categoria|categoría|categoria)\s+[""']?([a-záéíóúüñ0-9\s\-\.]+)[""']?/i,
    /productos\s+(?:de|del)\s+([a-záéíóúüñ0-9\s\-\.]+)/i
  ];
  for (const pat of patrones) {
    const m = texto.match(pat);
    if (m && m[1] && m[1].trim().length > 1) return m[1].trim();
  }
  return null;
}

/**
 * Determina qué consultas ejecutar basándose en el mensaje del usuario.
 *
 * @param {string} mensaje  - Mensaje actual del usuario
 * @param {Array}  historial - Historial de conversación
 * @returns {Array<string>} - Lista de nombres de herramientas a ejecutar
 */
function detectarIntenciones(mensaje, historial = []) {
  const txt = mensaje.toLowerCase();

  // También revisar el último mensaje del asistente para continuidad contextual
  const ultimaRespuesta = [...historial].reverse().find(m => m.role === 'assistant')?.content?.toLowerCase() || '';

  const intenciones = new Set();

  // Usuarios
  if (tiene(txt, PALABRAS.usuario)) {
    intenciones.add('consultarUsuarios');
    intenciones.add('estadoUsuarios');
  }

  // Categorías
  if (tiene(txt, PALABRAS.categoria)) {
    intenciones.add('consultarCategorias');
    const cat = extraerNombreCategoria(txt);
    if (cat) intenciones.add(`productosPorCategoria:${cat}`);
  }

  // Productos por categoría específica
  if (tiene(txt, PALABRAS.porCategoria)) {
    const cat = extraerNombreCategoria(txt);
    if (cat) intenciones.add(`productosPorCategoria:${cat}`);
    else intenciones.add('consultarProductos');
  }

  // Búsqueda de producto específico
  if (tiene(txt, PALABRAS.buscarProd)) {
    const nombre = extraerNombreProducto(txt);
    if (nombre) intenciones.add(`buscarProducto:${nombre}`);
    else intenciones.add('consultarProductos');
  }

  // Productos en general
  if (tiene(txt, PALABRAS.producto) && !intenciones.has('consultarProductos')) {
    intenciones.add('consultarProductos');
  }

  // Inventario de productos terminados
  if (tiene(txt, PALABRAS.inventario)) {
    intenciones.add('consultarInventarioProductos');
    // Si la conversación previa hablaba de productos, también traer productos
    if (tiene(ultimaRespuesta, ['producto', 'inventario'])) {
      intenciones.add('consultarProductos');
    }
  }

  // Materia prima
  if (tiene(txt, PALABRAS.inventarioMP)) {
    intenciones.add('consultarInventarioMP');
  }

  // Ventas hoy
  if (tiene(txt, PALABRAS.venta) && tiene(txt, PALABRAS.hoy)) {
    intenciones.add('consultarVentasHoy');
  }

  // Ventas mes
  if (tiene(txt, PALABRAS.venta) && tiene(txt, PALABRAS.mes)) {
    intenciones.add('consultarVentasMesActual');
  }

  // Productos más vendidos
  if (tiene(txt, PALABRAS.masVendido)) {
    intenciones.add('consultarProductosMasVendidos');
  }

  // Ventas recientes
  if (tiene(txt, PALABRAS.venta) && tiene(txt, PALABRAS.reciente)) {
    intenciones.add('consultarVentasRecientes');
  }

  // Ventas en general
  if (tiene(txt, PALABRAS.venta) && intenciones.size === 0) {
    intenciones.add('consultarVentasResumen');
  } else if (tiene(txt, PALABRAS.venta)) {
    intenciones.add('consultarVentasResumen');
  }

  // Producción
  if (tiene(txt, PALABRAS.produccion)) {
    intenciones.add('consultarProduccion');
  }

  // Consultas combinadas explícitas
  if (tiene(txt, PALABRAS.combinada)) {
    intenciones.add('consultarInventarioProductos');
    intenciones.add('consultarVentasResumen');
    intenciones.add('consultarProductos');
  }

  // Contexto: si el usuario pregunta "cuántos de ellos / cuántos están agotados"
  // y la respuesta anterior mencionaba productos
  if (
    (txt.includes('ellos') || txt.includes('ellas') || txt.includes('de esos') || txt.includes('de esas')) &&
    tiene(ultimaRespuesta, ['producto', 'inventario', 'stock'])
  ) {
    intenciones.add('consultarInventarioProductos');
    intenciones.add('consultarProductos');
  }

  return Array.from(intenciones);
}

module.exports = { detectarIntenciones, extraerNombreProducto, extraerNombreCategoria };

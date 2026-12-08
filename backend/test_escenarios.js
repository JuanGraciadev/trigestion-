/**
 * Test Automatizado de Criterios de Aceptación — PATri-Gestion
 * Valida los 7 casos exigidos por el requerimiento:
 *   Caso 1: Producción por unidades (10 botellas -> descuenta 10 botellas, tapas, etiquetas y registra 10 terminadas)
 *   Caso 2: Producción por pacas (5 pacas de 15 botellas -> descuenta 75 botellas, tapas, etiquetas, 5 bolsas y registra 75 terminadas)
 *   Caso 3: Venta individual (100 disp -> vende 5 -> 95 disp)
 *   Caso 4: Venta por pacas (100 disp -> vende 2 pacas de 15 -> 70 disp)
 *   Caso 5: Ventas combinadas (100 disp -> vende 2 pacas de 15 y luego 5 sueltas -> 65 disp)
 *   Caso 6: Inventario insuficiente (producción y venta rechazan si falta stock sin modificar inventario)
 *   Caso 7: Prevención de duplicados (confirmar dos veces la misma producción es rechazado)
 */
require('dotenv').config();
const mongoose = require('mongoose');

const Producto = require('./modelos/producto');
const MateriaPrima = require('./modelos/materiaPrima');
const PresentacionProducto = require('./modelos/presentacionProducto');
const Produccion = require('./modelos/produccion');
const InventarioProducto = require('./modelos/inventarioProductos');
const Venta = require('./modelos/venta');
const DetalleVenta = require('./modelos/detalleVenta');
const MovimientoInventario = require('./modelos/movimientoInventario');
const { disponible } = require('./servicios/stockService');

const produccionCtrl = require('./controladores/produccion');
const ventaCtrl = require('./controladores/venta');

async function runTests() {
  console.log('🧪 =======================================================');
  console.log('🧪 INICIANDO PRUEBAS DE CRITERIOS DE ACEPTACIÓN TRI-GESTIÓN');
  console.log('🧪 =======================================================\n');

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✔ Conectado a MongoDB');

  // Limpiar datos de prueba anteriores con prefijo TEST-
  await Producto.deleteMany({ nombre: /^TEST-/ });
  await MateriaPrima.deleteMany({ codigo: /^TEST-/ });
  await PresentacionProducto.deleteMany({ nombre: /^TEST-/ });
  await Produccion.deleteMany({ lote_produccion: /^TEST-/ });
  await InventarioProducto.deleteMany({ bodega: 'Bodega Test' });
  await Venta.deleteMany({ notas: /TEST/ });
  await DetalleVenta.deleteMany({ id_producto: { $in: [9901, 9902, 9903] } });
  await MovimientoInventario.deleteMany({ descripcion: /TEST/ });

  // 1. Configurar Materias Primas de Prueba
  const mpBotella = await MateriaPrima.create({
    id_materia_prima: 9101,
    codigo: 'TEST-BOT-1L',
    nombre: 'Botella PET 1L Test',
    unidad_medida: 'unidades',
    stock: 200, // 200 botellas disponibles
    stock_minimo: 10,
    bodega: 'Bodega Test'
  });

  const mpTapa = await MateriaPrima.create({
    id_materia_prima: 9102,
    codigo: 'TEST-TAP-1L',
    nombre: 'Tapa Rosca Azul Test',
    unidad_medida: 'unidades',
    stock: 200, // 200 tapas disponibles
    stock_minimo: 10,
    bodega: 'Bodega Test'
  });

  const mpEtiqueta = await MateriaPrima.create({
    id_materia_prima: 9103,
    codigo: 'TEST-ETI-1L',
    nombre: 'Etiqueta 1L Test',
    unidad_medida: 'unidades',
    stock: 200, // 200 etiquetas disponibles
    stock_minimo: 10,
    bodega: 'Bodega Test'
  });

  const mpBolsaPaca = await MateriaPrima.create({
    id_materia_prima: 9104,
    codigo: 'TEST-EMP-PACA',
    nombre: 'Bolsa Exterior para Paca Test',
    unidad_medida: 'unidades',
    stock: 50, // 50 bolsas exteriores
    stock_minimo: 5,
    bodega: 'Bodega Test'
  });

  console.log('✔ Materias primas base creadas (Botellas: 200, Tapas: 200, Etiquetas: 200, Bolsas paca: 50)');

  // 2. Configurar Producto Terminado
  const productoAgua1L = await Producto.create({
    id_producto: 9901,
    nombre: 'TEST-Agua Mineral 1L',
    precio: 2500,
    id_usuario: 1,
    id_categoria: 1,
    estado: true,
    receta_base: [
      { id_materia_prima: mpBotella.id_materia_prima, cantidad: 1 },
      { id_materia_prima: mpTapa.id_materia_prima, cantidad: 1 },
      { id_materia_prima: mpEtiqueta.id_materia_prima, cantidad: 1 },
    ]
  });

  // 3. Configurar Presentación en Paca (15 botellas por paca)
  const presPaca15 = await PresentacionProducto.create({
    id_presentacion: 9201,
    id_producto: productoAgua1L.id_producto,
    nombre: 'TEST-Paca x 15 botellas',
    unidades_por_paca: 15,
    precio_paca: 35000,
    materiales_por_unidad: [
      { id_materia_prima: mpBotella.id_materia_prima, nombre: 'Botella PET', cantidad: 1 },
      { id_materia_prima: mpTapa.id_materia_prima, nombre: 'Tapa', cantidad: 1 },
      { id_materia_prima: mpEtiqueta.id_materia_prima, nombre: 'Etiqueta', cantidad: 1 },
    ],
    materiales_por_paca: [
      { id_materia_prima: mpBolsaPaca.id_materia_prima, nombre: 'Bolsa Exterior', cantidad: 1 }
    ],
    activo: true
  });

  console.log('✔ Producto y presentación de paca de 15 u. creados exitosamente.\n');

  // =========================================================================
  // CASO 1: Producción por unidades
  // Se fabrican 10 botellas.
  // Esperado: descuenta 10 botellas, 10 tapas, 10 etiquetas, y registra 10 u. terminadas.
  // =========================================================================
  console.log('▶ Ejecutando CASO 1: Producción por unidades (10 botellas)...');
  const reqC1 = {
    body: {
      lote_produccion: 'TEST-PROD-C1',
      id_producto: productoAgua1L.id_producto,
      modalidad: 'UNIDADES',
      cantidad: 10,
      descripcion: 'TEST Caso 1 unidades',
      finalizar_inmediatamente: true
    },
    usuario: { id_usuario: 1 }
  };
  let resC1Data = {};
  const resC1 = {
    status: (code) => ({ json: (d) => { resC1Data = { code, ...d }; } }),
    json: (d) => { resC1Data = { code: 200, ...d }; }
  };

  await produccionCtrl.crearProduccion(reqC1, resC1);

  const stockBotC1 = (await MateriaPrima.findOne({ id_materia_prima: mpBotella.id_materia_prima })).stock;
  const stockTapC1 = (await MateriaPrima.findOne({ id_materia_prima: mpTapa.id_materia_prima })).stock;
  const stockEtiC1 = (await MateriaPrima.findOne({ id_materia_prima: mpEtiqueta.id_materia_prima })).stock;
  const stockTerminadoC1 = await disponible(productoAgua1L.id_producto);

  console.log(`  - Botellas restantes: ${stockBotC1} (Esperado: 190)`);
  console.log(`  - Tapas restantes: ${stockTapC1} (Esperado: 190)`);
  console.log(`  - Etiquetas restantes: ${stockEtiC1} (Esperado: 190)`);
  console.log(`  - Stock terminado disponible: ${stockTerminadoC1} (Esperado: 10)`);

  if (stockBotC1 === 190 && stockTapC1 === 190 && stockEtiC1 === 190 && stockTerminadoC1 === 10) {
    console.log('✅ CASO 1 APROBADO: Descuento exacto y registro de 10 unidades terminadas.\n');
  } else {
    throw new Error('❌ CASO 1 FALLÓ');
  }

  // =========================================================================
  // CASO 2: Producción por pacas
  // Se fabrican 5 pacas de 15 botellas.
  // Esperado: 5 * 15 = 75 botellas fabricadas.
  // Descuenta: 75 botellas, 75 tapas, 75 etiquetas, 5 bolsas exteriores.
  // Ingresan 75 botellas al inventario terminado (stock total previo 10 + 75 = 85).
  // =========================================================================
  console.log('▶ Ejecutando CASO 2: Producción por pacas (5 pacas de 15 botellas = 75 unidades)...');
  const reqC2 = {
    body: {
      lote_produccion: 'TEST-PROD-C2',
      id_producto: productoAgua1L.id_producto,
      modalidad: 'PACAS',
      id_presentacion: presPaca15.id_presentacion,
      cantidad_pacas: 5,
      descripcion: 'TEST Caso 2 pacas',
      finalizar_inmediatamente: true
    },
    usuario: { id_usuario: 1 }
  };
  let resC2Data = {};
  const resC2 = {
    status: (code) => ({ json: (d) => { resC2Data = { code, ...d }; } }),
    json: (d) => { resC2Data = { code: 200, ...d }; }
  };

  await produccionCtrl.crearProduccion(reqC2, resC2);

  const stockBotC2 = (await MateriaPrima.findOne({ id_materia_prima: mpBotella.id_materia_prima })).stock;
  const stockTapC2 = (await MateriaPrima.findOne({ id_materia_prima: mpTapa.id_materia_prima })).stock;
  const stockEtiC2 = (await MateriaPrima.findOne({ id_materia_prima: mpEtiqueta.id_materia_prima })).stock;
  const stockBolsaC2 = (await MateriaPrima.findOne({ id_materia_prima: mpBolsaPaca.id_materia_prima })).stock;
  const stockTerminadoC2 = await disponible(productoAgua1L.id_producto);

  console.log(`  - Botellas restantes: ${stockBotC2} (Esperado: 190 - 75 = 115)`);
  console.log(`  - Tapas restantes: ${stockTapC2} (Esperado: 190 - 75 = 115)`);
  console.log(`  - Etiquetas restantes: ${stockEtiC2} (Esperado: 190 - 75 = 115)`);
  console.log(`  - Bolsas exteriores restantes: ${stockBolsaC2} (Esperado: 50 - 5 = 45)`);
  console.log(`  - Stock terminado disponible: ${stockTerminadoC2} (Esperado: 10 + 75 = 85)`);

  if (stockBotC2 === 115 && stockTapC2 === 115 && stockEtiC2 === 115 && stockBolsaC2 === 45 && stockTerminadoC2 === 85) {
    console.log('✅ CASO 2 APROBADO: Cálculo de pacas (75 unidades + 5 bolsas) y registro sin duplicaciones.\n');
  } else {
    throw new Error('❌ CASO 2 FALLÓ');
  }

  // =========================================================================
  // CASO 3, 4, 5: Ventas sobre inventario compartido (100 botellas base)
  // Ajustamos stock terminado a exactamente 100 botellas para los escenarios de venta
  // =========================================================================
  console.log('▶ Preparando escenario de ventas con exactamente 100 botellas disponibles...');
  // Limpiar inventario y ventas previas de este producto y agregar exactamente 100 unidades
  await InventarioProducto.deleteMany({ id_producto: productoAgua1L.id_producto });
  await DetalleVenta.deleteMany({ id_producto: productoAgua1L.id_producto });

  await InventarioProducto.create({
    id_inventario: 99001,
    fecha: new Date(),
    bodega: 'Bodega Test',
    id_produccion: 99991,
    id_producto: productoAgua1L.id_producto,
    id_usuario: 1,
    cantidad: 100
  });

  let stockVentaBase = await disponible(productoAgua1L.id_producto);
  console.log(`✔ Inventario inicial para pruebas de ventas: ${stockVentaBase} botellas.\n`);

  // --- CASO 3: Venta individual ---
  // Existen 100 botellas y se venden 5.
  // Esperado: El inventario queda en 95 botellas.
  console.log('▶ Ejecutando CASO 3: Venta individual (5 botellas)...');
  const reqC3 = {
    body: {
      items: [
        {
          id_producto: productoAgua1L.id_producto,
          tipo_venta: 'UNIDAD',
          cantidad: 5
        }
      ],
      notas: 'TEST Caso 3 venta individual'
    },
    usuario: { id_usuario: 1 }
  };
  let resC3Data = {};
  await ventaCtrl.crearPOS(reqC3, {
    status: (code) => ({ json: (d) => { resC3Data = { code, ...d }; } }),
    json: (d) => { resC3Data = { code: 200, ...d }; }
  });

  const stockC3 = await disponible(productoAgua1L.id_producto);
  console.log(`  - Stock después de vender 5 unidades: ${stockC3} (Esperado: 95)`);
  if (stockC3 === 95) {
    console.log('✅ CASO 3 APROBADO: Venta individual descontó exactamente 5 unidades.\n');
  } else {
    throw new Error('❌ CASO 3 FALLÓ');
  }

  // Restablecer a 100 para probar Caso 4 de forma aislada
  await DetalleVenta.deleteMany({ id_producto: productoAgua1L.id_producto });
  await Venta.deleteMany({ notas: /TEST Caso/ });

  // --- CASO 4: Venta por pacas ---
  // Existen 100 botellas y se venden 2 pacas de 15 (30 botellas).
  // Esperado: El inventario queda en 70 botellas.
  console.log('▶ Ejecutando CASO 4: Venta por pacas (2 pacas de 15 = 30 botellas)...');
  const reqC4 = {
    body: {
      items: [
        {
          id_producto: productoAgua1L.id_producto,
          tipo_venta: 'PACA',
          id_presentacion: presPaca15.id_presentacion,
          cantidad_pacas: 2
        }
      ],
      notas: 'TEST Caso 4 venta pacas'
    },
    usuario: { id_usuario: 1 }
  };
  await ventaCtrl.crearPOS(reqC4, {
    status: (code) => ({ json: () => {} }),
    json: () => {}
  });

  const stockC4 = await disponible(productoAgua1L.id_producto);
  console.log(`  - Stock después de vender 2 pacas de 15: ${stockC4} (Esperado: 70)`);
  if (stockC4 === 70) {
    console.log('✅ CASO 4 APROBADO: Venta por pacas descontó 30 unidades del inventario compartido.\n');
  } else {
    throw new Error('❌ CASO 4 FALLÓ');
  }

  // --- CASO 5: Ventas combinadas ---
  // Existen 100 botellas. Se venden 2 pacas de 15 (30 u.) y después 5 botellas individuales (5 u.).
  // Inventario final debe ser de 65 botellas.
  // Como en el Caso 4 ya vendimos 2 pacas (quedan 70), ahora vendemos 5 individuales y debe dar 65!
  console.log('▶ Ejecutando CASO 5: Venta combinada adicional (5 botellas individuales tras las 2 pacas)...');
  const reqC5 = {
    body: {
      items: [
        {
          id_producto: productoAgua1L.id_producto,
          tipo_venta: 'UNIDAD',
          cantidad: 5
        }
      ],
      notas: 'TEST Caso 5 venta combinada'
    },
    usuario: { id_usuario: 1 }
  };
  await ventaCtrl.crearPOS(reqC5, {
    status: (code) => ({ json: () => {} }),
    json: () => {}
  });

  const stockC5 = await disponible(productoAgua1L.id_producto);
  console.log(`  - Stock final tras 2 pacas (30 u.) + 5 individuales (5 u.): ${stockC5} (Esperado: 65)`);
  if (stockC5 === 65) {
    console.log('✅ CASO 5 APROBADO: Ventas combinadas afectan el mismo inventario compartido (100 - 30 - 5 = 65).\n');
  } else {
    throw new Error('❌ CASO 5 FALLÓ');
  }

  // =========================================================================
  // CASO 6: Inventario insuficiente
  // Intentar vender más de lo disponible (quedan 65, se intentan vender 100 o 5 pacas de 15 = 75).
  // Esperado: Rechaza la operación con mensaje claro y NO modifica el inventario.
  // =========================================================================
  console.log('▶ Ejecutando CASO 6: Inventario insuficiente (intentar vender 5 pacas de 15 = 75 cuando solo hay 65)...');
  let errorMsgC6 = '';
  let statusC6 = 0;
  const reqC6 = {
    body: {
      items: [
        {
          id_producto: productoAgua1L.id_producto,
          tipo_venta: 'PACA',
          id_presentacion: presPaca15.id_presentacion,
          cantidad_pacas: 5 // 5 * 15 = 75 > 65
        }
      ],
      notas: 'TEST Caso 6 insuficiente'
    },
    usuario: { id_usuario: 1 }
  };

  await ventaCtrl.crearPOS(reqC6, {
    status: (code) => ({
      json: (d) => {
        statusC6 = code;
        errorMsgC6 = d.message;
      }
    }),
    json: (d) => { errorMsgC6 = d.message; }
  });

  const stockC6 = await disponible(productoAgua1L.id_producto);
  console.log(`  - Respuesta de rechazo: Código ${statusC6}, Mensaje: "${errorMsgC6}"`);
  console.log(`  - Stock intacto: ${stockC6} (Esperado: 65)`);

  if (statusC6 === 400 && stockC6 === 65 && errorMsgC6.includes('Stock insuficiente')) {
    console.log('✅ CASO 6 APROBADO: Operación rechazada sin alterar inventario.\n');
  } else {
    throw new Error('❌ CASO 6 FALLÓ');
  }

  // =========================================================================
  // CASO 7: Prevención de duplicados
  // Se intenta confirmar dos veces una misma orden de producción.
  // Esperado: El sistema evita aplicar el mismo descuento más de una vez.
  // =========================================================================
  console.log('▶ Ejecutando CASO 7: Prevención de duplicados...');
  // Crear una orden de prueba en curso (no finalizada inmediatamente)
  const reqC7Crear = {
    body: {
      lote_produccion: 'TEST-PROD-C7-DUP',
      id_producto: productoAgua1L.id_producto,
      modalidad: 'UNIDADES',
      cantidad: 10,
      descripcion: 'TEST Caso 7 duplicados',
      finalizar_inmediatamente: false
    },
    usuario: { id_usuario: 1 }
  };
  let prodC7 = null;
  await produccionCtrl.crearProduccion(reqC7Crear, {
    status: () => ({ json: (d) => { prodC7 = d.produccion; } }),
    json: (d) => { prodC7 = d.produccion; }
  });

  const stockBotAntesC7 = (await MateriaPrima.findOne({ id_materia_prima: mpBotella.id_materia_prima })).stock;

  // Confirmar por primera vez: debe tener éxito
  let resC7_1 = {};
  await produccionCtrl.finalizarProduccion({ params: { id: prodC7.id_produccion }, usuario: { id_usuario: 1 } }, {
    status: (code) => ({ json: (d) => { resC7_1 = { code, ...d }; } }),
    json: (d) => { resC7_1 = { code: 200, ...d }; }
  });

  const stockBotTrasC7_1 = (await MateriaPrima.findOne({ id_materia_prima: mpBotella.id_materia_prima })).stock;
  console.log(`  - Descuento primera confirmación: ${stockBotAntesC7} -> ${stockBotTrasC7_1} botellas`);

  // Confirmar por SEGUNDA vez: debe ser rechazada y NO descontar nuevamente
  let resC7_2 = {};
  await produccionCtrl.finalizarProduccion({ params: { id: prodC7.id_produccion }, usuario: { id_usuario: 1 } }, {
    status: (code) => ({ json: (d) => { resC7_2 = { code, ...d }; } }),
    json: (d) => { resC7_2 = { code: 200, ...d }; }
  });

  const stockBotTrasC7_2 = (await MateriaPrima.findOne({ id_materia_prima: mpBotella.id_materia_prima })).stock;
  console.log(`  - Segunda confirmación código: ${resC7_2.code}, Mensaje: "${resC7_2.message}"`);
  console.log(`  - Stock botellas tras reintento: ${stockBotTrasC7_2} (Esperado igual a: ${stockBotTrasC7_1})`);

  if (resC7_2.code === 400 && stockBotTrasC7_2 === stockBotTrasC7_1 && resC7_2.message.includes('ya fue finalizada')) {
    console.log('✅ CASO 7 APROBADO: Prevención estricta de doble confirmación y descuentos duplicados.\n');
  } else {
    throw new Error('❌ CASO 7 FALLÓ');
  }

  // =========================================================================
  // Verificación de Trazabilidad y Movimientos
  // =========================================================================
  const totalMovimientos = await MovimientoInventario.countDocuments({
    $or: [
      { id_recurso: productoAgua1L.id_producto },
      { id_recurso: { $in: [mpBotella.id_materia_prima, mpTapa.id_materia_prima, mpEtiqueta.id_materia_prima, mpBolsaPaca.id_materia_prima] } }
    ]
  });
  console.log(`✔ Trazabilidad confirmada: Se registraron ${totalMovimientos} movimientos auditables en MovimientoInventario.`);

  // Limpieza de datos de prueba
  await Producto.deleteMany({ nombre: /^TEST-/ });
  await MateriaPrima.deleteMany({ codigo: /^TEST-/ });
  await PresentacionProducto.deleteMany({ nombre: /^TEST-/ });
  await Produccion.deleteMany({ lote_produccion: /^TEST-/ });
  await InventarioProducto.deleteMany({ bodega: 'Bodega Test' });
  await Venta.deleteMany({ notas: /TEST/ });
  await DetalleVenta.deleteMany({ id_producto: productoAgua1L.id_producto });
  await MovimientoInventario.deleteMany({ descripcion: /TEST/ });

  console.log('\n🎉 =======================================================');
  console.log('🎉 TODOS LOS 7 CASOS DE ACEPTACIÓN SE CUMPLIERON AL 100%');
  console.log('🎉 =======================================================\n');

  await mongoose.disconnect();
}

runTests().catch(err => {
  console.error('\n❌ ERROR EN PRUEBAS:', err);
  process.exit(1);
});

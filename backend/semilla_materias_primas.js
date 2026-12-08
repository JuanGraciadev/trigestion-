const mongoose = require('mongoose');
const MateriaPrima = require('./modelos/materiaPrima');
const PresentacionProducto = require('./modelos/presentacionProducto');
const Producto = require('./modelos/producto');
const MovimientoInventario = require('./modelos/movimientoInventario');
const Detalle = require('./modelos/detalle');
const InventarioMP = require('./modelos/inventarioMateriaPrima');
const { getNextId } = require('./servicios/autoIncrement');
require('dotenv').config();

async function sembrar() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/PATri-Gestion';
  await mongoose.connect(uri);
  console.log('Conectado a MongoDB...');

  // 1. Insumos base para la producción y materiales de empaque
  const insumosDefecto = [
    {
      codigo: 'MP-BOT-1L',
      nombre: 'Botellas PET 1 Litro',
      unidad_medida: 'unidades',
      stock: 1500,
      stock_minimo: 200,
      costo_unitario: 250,
      bodega: 'Bodega Principal',
      descripcion: 'Envases PET transparentes de 1000ml para agua purificada'
    },
    {
      codigo: 'MP-TAP-28',
      nombre: 'Tapas Plásticas 28mm',
      unidad_medida: 'unidades',
      stock: 3500,
      stock_minimo: 500,
      costo_unitario: 50,
      bodega: 'Bodega Principal',
      descripcion: 'Tapas con sello de seguridad para botellas de agua'
    },
    {
      codigo: 'MP-ETQ-1L',
      nombre: 'Etiquetas Termoencogibles 1L',
      unidad_medida: 'unidades',
      stock: 3000,
      stock_minimo: 300,
      costo_unitario: 70,
      bodega: 'Bodega Principal',
      descripcion: 'Etiquetas de marca para botellas de 1 litro'
    },
    {
      codigo: 'MP-BOL-PACA',
      nombre: 'Bolsas Exteriores para Paca',
      unidad_medida: 'unidades',
      stock: 450,
      stock_minimo: 50,
      costo_unitario: 180,
      bodega: 'Bodega Principal',
      descripcion: 'Bolsas plásticas de alta resistencia para embalar pacas de botellas'
    },
    {
      codigo: 'MP-PLA-EMP',
      nombre: 'Plástico Termoencogible para Empaque',
      unidad_medida: 'metros',
      stock: 800,
      stock_minimo: 100,
      costo_unitario: 120,
      bodega: 'Bodega Principal',
      descripcion: 'Película plástica para sellado térmico de paquetes y pacas'
    },
    {
      codigo: 'MP-BOL-600',
      nombre: 'Bolsas de Agua 600 ML',
      unidad_medida: 'unidades',
      stock: 1200,
      stock_minimo: 150,
      costo_unitario: 45,
      bodega: 'Bodega Principal',
      descripcion: 'Bolsas tubulares impresas para agua de 600ml'
    },
    {
      codigo: 'MP-GARRA-15',
      nombre: 'Garrafones Retornables 15 Litros',
      unidad_medida: 'unidades',
      stock: 85,
      stock_minimo: 20,
      costo_unitario: 8500,
      bodega: 'Bodega Principal',
      descripcion: 'Envases rígidos de 15L para distribución'
    }
  ];

  for (const insumo of insumosDefecto) {
    let mp = await MateriaPrima.findOne({ codigo: insumo.codigo });
    if (!mp) {
      const nextId = await getNextId(MateriaPrima, 'id_materia_prima');
      mp = await MateriaPrima.create({
        ...insumo,
        id_materia_prima: nextId
      });
      console.log(`✔ Creado insumo: ${mp.nombre} (${mp.codigo}) - Stock: ${mp.stock}`);

      // Registrar movimiento de auditoría
      const idMov = await getNextId(MovimientoInventario, 'id_movimiento');
      await MovimientoInventario.create({
        id_movimiento: idMov,
        tipo_recurso: 'MATERIA_PRIMA',
        id_recurso: mp.id_materia_prima,
        codigo_recurso: mp.codigo,
        nombre_recurso: mp.nombre,
        tipo_movimiento: 'ENTRADA',
        cantidad: mp.stock,
        stock_anterior: 0,
        stock_nuevo: mp.stock,
        unidad_medida: mp.unidad_medida,
        origen: 'INICIAL',
        motivo: 'Inventario inicial de materias primas',
        descripcion: 'Carga inicial de materias primas e insumos',
        id_usuario: 1,
        bodega: mp.bodega
      });
    } else {
      console.log(`ℹ Ya existe insumo: ${mp.nombre} con stock ${mp.stock}`);
    }
  }

  // 2. Configurar productos y presentaciones de paca con receta (BOM)
  // Producto 1: Agua en botella de 1 litro
  let prod1L = await Producto.findOne({ nombre: /botella.*1.*litro/i });
  if (!prod1L) {
    const nextProdId = await getNextId(Producto, 'id_producto');
    prod1L = await Producto.create({
      id_producto: nextProdId,
      nombre: 'Agua en botella de 1 litro',
      precio: 1500,
      stock_minimo: 50,
      descripcion: 'Agua purificada tratada en botella PET de 1 litro',
      id_categoria: 1,
      id_usuario: 1
    });
    console.log(`✔ Creado producto: ${prod1L.nombre}`);
  }

  const mpBotella = await MateriaPrima.findOne({ codigo: 'MP-BOT-1L' });
  const mpTapa = await MateriaPrima.findOne({ codigo: 'MP-TAP-28' });
  const mpEtiqueta = await MateriaPrima.findOne({ codigo: 'MP-ETQ-1L' });
  const mpBolsaPaca = await MateriaPrima.findOne({ codigo: 'MP-BOL-PACA' });

  let pres1L = await PresentacionProducto.findOne({ id_producto: prod1L.id_producto });
  if (!pres1L && mpBotella && mpTapa && mpEtiqueta && mpBolsaPaca) {
    const nextPresId = await getNextId(PresentacionProducto, 'id_presentacion');
    pres1L = await PresentacionProducto.create({
      id_presentacion: nextPresId,
      id_producto: prod1L.id_producto,
      nombre: 'Paca de 15 unidades',
      unidades_por_paca: 15,
      precio_paca: 20000,
      materiales_por_unidad: [
        { id_materia_prima: mpBotella.id_materia_prima, cantidad: 1, unidad_medida: 'unidades' },
        { id_materia_prima: mpTapa.id_materia_prima, cantidad: 1, unidad_medida: 'unidades' },
        { id_materia_prima: mpEtiqueta.id_materia_prima, cantidad: 1, unidad_medida: 'unidades' }
      ],
      materiales_por_paca: [
        { id_materia_prima: mpBolsaPaca.id_materia_prima, cantidad: 1, unidad_medida: 'unidades' }
      ],
      descripcion: 'Paca de 15 botellas de 1L en bolsa plástica exterior termoencogible'
    });
    console.log(`✔ Creada presentación: ${pres1L.nombre} para ${prod1L.nombre}`);
  }

  // Producto 2: Agua en bolsa de 600 ml
  let prodBolsa = await Producto.findOne({ nombre: /bolsa.*600/i });
  if (!prodBolsa) {
    const nextProdId = await getNextId(Producto, 'id_producto');
    prodBolsa = await Producto.create({
      id_producto: nextProdId,
      nombre: 'Agua en bolsa de 600 ml',
      precio: 800,
      stock_minimo: 50,
      descripcion: 'Bolsa de agua purificada de 600 ml',
      id_categoria: 1,
      id_usuario: 1
    });
    console.log(`✔ Creado producto: ${prodBolsa.nombre}`);
  }

  const mpBolsa600 = await MateriaPrima.findOne({ codigo: 'MP-BOL-600' });
  let presBolsa = await PresentacionProducto.findOne({ id_producto: prodBolsa.id_producto });
  if (!presBolsa && mpBolsa600 && mpBolsaPaca) {
    const nextPresId = await getNextId(PresentacionProducto, 'id_presentacion');
    presBolsa = await PresentacionProducto.create({
      id_presentacion: nextPresId,
      id_producto: prodBolsa.id_producto,
      nombre: 'Paca de 18 unidades',
      unidades_por_paca: 18,
      precio_paca: 12000,
      materiales_por_unidad: [
        { id_materia_prima: mpBolsa600.id_materia_prima, cantidad: 1, unidad_medida: 'unidades' }
      ],
      materiales_por_paca: [
        { id_materia_prima: mpBolsaPaca.id_materia_prima, cantidad: 1, unidad_medida: 'unidades' }
      ],
      descripcion: 'Paca de 18 bolsas de 600ml en bolsa exterior de empaque'
    });
    console.log(`✔ Creada presentación: ${presBolsa.nombre} para ${prodBolsa.nombre}`);
  }

  console.log('\n✨ Inicialización completada exitosamente.');
  await mongoose.disconnect();
}

sembrar().catch(err => {
  console.error('Error al sembrar:', err);
  process.exit(1);
});

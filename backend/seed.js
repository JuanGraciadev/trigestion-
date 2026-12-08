/**
 * Seed Script — PATri-Gestion
 * Crea roles base y un usuario administrador inicial en MongoDB local.
 * Uso: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Rol = require('./modelos/rol');
const Usuario = require('./modelos/usuario');
const Cliente = require('./modelos/cliente');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/PATri-Gestion';

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Conectado a MongoDB');

  // --- Roles ---
  const roles = [
    { id_rol: 1, nombre: 'Administrador' },
    { id_rol: 2, nombre: 'Trabajador' },
    { id_rol: 3, nombre: 'Cliente' },
  ];

  for (const r of roles) {
    const existe = await Rol.findOne({ id_rol: r.id_rol });
    if (!existe) {
      await Rol.create(r);
      console.log(`  ➕ Rol creado: ${r.nombre}`);
    } else {
      console.log(`  ✔ Rol ya existe: ${r.nombre}`);
    }
  }

  // --- Usuario Administrador ---
  const adminEmail = 'admin@trigestion.com';
  const adminPass = 'admin1234';

  let admin = await Usuario.findOne({ correo_electronico: adminEmail });
  if (!admin) {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(adminPass, salt);
    admin = await Usuario.create({
      id_usuario: 1,
      nombres: 'Administrador',
      correo_electronico: adminEmail,
      contraseña: hash,
      id_rol: 1,
      estado: true,
      direccion: 'Oficina Principal',
      documento_numero: '000000001',
      telefono: '3000000001',
    });
    console.log(`  ➕ Admin creado: ${adminEmail} / ${adminPass}`);
  } else {
    console.log(`  ✔ Admin ya existe: ${adminEmail}`);
  }

  // --- Usuario Trabajador de prueba ---
  const trabEmail = 'trabajador@trigestion.com';
  const trabPass = 'trab1234';
  let trab = await Usuario.findOne({ correo_electronico: trabEmail });
  if (!trab) {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(trabPass, salt);
    trab = await Usuario.create({
      id_usuario: 2,
      nombres: 'Trabajador Demo',
      correo_electronico: trabEmail,
      contraseña: hash,
      id_rol: 2,
      estado: true,
      direccion: 'Planta de Producción',
      documento_numero: '000000002',
      telefono: '3000000002',
    });
    console.log(`  ➕ Trabajador creado: ${trabEmail} / ${trabPass}`);
  } else {
    console.log(`  ✔ Trabajador ya existe: ${trabEmail}`);
  }

  // --- Usuario Cliente de prueba ---
  const clienteEmail = 'cliente@trigestion.com';
  const clientePass = 'cli1234';
  let cliente = await Usuario.findOne({ correo_electronico: clienteEmail });
  if (!cliente) {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(clientePass, salt);
    const nuevoUsuario = await Usuario.create({
      id_usuario: 3,
      nombres: 'Cliente Demo',
      correo_electronico: clienteEmail,
      contraseña: hash,
      id_rol: 3,
      estado: true,
      direccion: 'Calle 123',
      documento_numero: '12345678',
      telefono: '3001234567',
    });
    await Cliente.create({ id_cliente: 1, id_usuario: nuevoUsuario.id_usuario });
    console.log(`  ➕ Cliente creado: ${clienteEmail} / ${clientePass}`);
  } else {
    console.log(`  ✔ Cliente ya existe: ${clienteEmail}`);
  }

  console.log('\n🎉 Seed completado exitosamente.');
  console.log('\n📋 Credenciales de acceso:');
  console.log('  Admin:      admin@trigestion.com     /  admin1234');
  console.log('  Trabajador: trabajador@trigestion.com / trab1234');
  console.log('  Cliente:    cliente@trigestion.com   / cli1234');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('❌ Error en seed:', err);
  process.exit(1);
});

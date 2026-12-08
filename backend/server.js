const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos subidos (imágenes de categorías y productos)
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));
app.use('/img', express.static(path.join(__dirname, 'public', 'uploads')));

// Conexión a la base de datos MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://jjgc710_db_user:nrI1yaFfHztaYMuZ@cluster0.8fdbvx1.mongodb.net/PTrigestión?appName=Cluster0';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('Conectado exitosamente a MongoDB'))
  .catch(err => console.error('Error al conectar a MongoDB:', err.message));

// -----------------------------------------------------------------------------
// RUTAS DE LA APLICACIÓN (TRI-GESTIÓN)
// -----------------------------------------------------------------------------
app.use('/api/auth', require('./rutas/auth'));
app.use('/api/usuarios', require('./rutas/usuario'));
app.use('/api/categorias', require('./rutas/categoria'));
app.use('/api/productos', require('./rutas/producto'));
app.use('/api/lotes', require('./rutas/lote'));
app.use('/api/inventario-mp', require('./rutas/inventarioMateriaPrima'));
app.use('/api/materias-primas', require('./rutas/materiaPrima'));
app.use('/api/presentaciones', require('./rutas/presentacionProducto'));
app.use('/api/movimientos-inventario', require('./rutas/movimientoInventario'));
app.use('/api/produccion', require('./rutas/produccion'));
app.use('/api/inventario-productos', require('./rutas/inventarioProductos'));
app.use('/api/devoluciones', require('./rutas/devolucion'));
app.use('/api/ventas', require('./rutas/venta'));
app.use('/api/reportes', require('./rutas/reporte'));
app.use('/api/ia', require('./rutas/ia'));
app.use('/api/solicitudes-devolucion', require('./rutas/solicitudDevolucion'));

// Endpoint informativo del estado del API
app.get('/api', (req, res) => {
  res.json({
    ok: true,
    sistema: 'PATri-Gestion Backend API',
    version: '1.0.0',
    endpoints: {
        auth: '/api/auth',
        usuarios: '/api/usuarios',
        categorias: '/api/categorias',
        productos: '/api/productos',
        lotes: '/api/lotes',
        inventarioMateriaPrima: '/api/inventario-mp',
        produccion: '/api/produccion',
        inventarioProductos: '/api/inventario-productos',
        devoluciones: '/api/devoluciones',
        ventas: '/api/ventas',
        reportes: '/api/reportes'
    }
  });
});

// Manejador de errores no capturados
app.use((err, req, res, next) => {
  console.error('Error interno en el servidor:', err);
  res.status(500).json({
    ok: false,
    message: err.message || 'Error interno del servidor.'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});

module.exports = app;









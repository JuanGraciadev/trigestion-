const mongoose = require('mongoose');

/**
 * Solicitudes de devolución iniciadas por el cliente.
 * Estado: 'pendiente' | 'procesada' | 'rechazada'
 */
const solicitudDevolucionSchema = new mongoose.Schema(
  {
    id_solicitud: { type: Number, required: true, unique: true },
    id_usuario:   { type: Number, required: true },   // cliente que solicita
    id_producto:  { type: Number, required: true },
    id_venta:     { type: Number, required: true },
    cantidad:     { type: Number, required: true },
    notas:        { type: String, default: '' },
    estado:       { type: String, default: 'pendiente', enum: ['pendiente', 'procesada', 'rechazada'] },
    leida:        { type: Boolean, default: false },   // notificación vista por admin/trabajador
  },
  { collection: 'solicitudes_devolucion', timestamps: true }
);

module.exports = mongoose.model('SolicitudDevolucion', solicitudDevolucionSchema);

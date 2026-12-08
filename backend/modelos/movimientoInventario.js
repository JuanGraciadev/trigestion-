const mongoose = require("mongoose");

const movimientoInventarioSchema = new mongoose.Schema(
  {
    id_movimiento: {
      type: Number,
      required: true,
      unique: true
    },
    tipo_recurso: {
      type: String,
      enum: ["MATERIA_PRIMA", "PRODUCTO_TERMINADO"],
      required: true,
      index: true
    },
    id_recurso: {
      type: Number,
      required: true,
      index: true
    },
    nombre_recurso: {
      type: String,
      required: true
    },
    tipo_movimiento: {
      type: String,
      enum: ["ENTRADA", "SALIDA", "AJUSTE"],
      required: true
    },
    cantidad: {
      type: Number,
      required: true
    },
    stock_anterior: {
      type: Number,
      default: 0
    },
    stock_nuevo: {
      type: Number,
      default: 0
    },
    origen: {
      type: String,
      enum: [
        "PRODUCCION",
        "VENTA",
        "ENTRADA_MANUAL",
        "SALIDA_MANUAL",
        "AJUSTE",
        "DEVOLUCION",
        "INICIAL"
      ],
      required: true
    },
    referencia_id: {
      type: Number,
      default: null
    },
    descripcion: {
      type: String,
      default: ""
    },
    id_usuario: {
      type: Number,
      default: 1
    },
    fecha: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    collection: "movimientos_inventario",
    timestamps: true
  }
);

module.exports = mongoose.model(
  "MovimientoInventario",
  movimientoInventarioSchema
);

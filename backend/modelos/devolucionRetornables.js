const mongoose = require("mongoose");

const devolucionRetornablesSchema = new mongoose.Schema(
  {
    id_retornables: {
      type: Number,
      required: true,
      unique: true
    },

    cantidad: {
      type: Number,
      required: true
    },

    id_producto: {
      type: Number,
      required: true
    },

    id_usuario: {
      type: Number,
      required: true
    },

    fecha: {
      type: Date,
      required: true
    },

    // ── Trazabilidad: lote y detalle original del envase ──
    id_detalles: {
      type: Number
    },

    id_lote: {
      type: Number
    },

    estado_envase: {
      type: String,
      enum: ['bueno', 'danado'],
      default: 'bueno'
    }
  },
  {
    collection: "devoluciones_retornables",
    timestamps: true
  }
);

module.exports = mongoose.model(
  "DevolucionRetornable",
  devolucionRetornablesSchema
);
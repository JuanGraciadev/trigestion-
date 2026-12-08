const mongoose = require("mongoose");

const detalleSchema = new mongoose.Schema(
  {
    id_detalles: {
      type: Number,
      required: true,
      unique: true
    },

    unidades: {
      type: Number,
      required: true
    },

    tipo_envase: {
      type: String,
      maxlength: 50
    },

    capacidad: {
      type: String,
      maxlength: 50
    },

    proveedor: {
      type: String,
      maxlength: 100
    },

    id_lote: {
      type: Number,
      required: true
    }
  },
  {
    collection: "detalles",
    timestamps: true
  }
);

module.exports = mongoose.model("Detalle", detalleSchema);
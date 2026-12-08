const mongoose = require("mongoose");

const inventarioMateriaPrimaSchema = new mongoose.Schema(
  {
    id_inventario_materia: {
      type: Number,
      required: true,
      unique: true
    },

    ingreso: {
      type: Number,
      required: true
    },

    fecha: {
      type: Date,
      required: true
    },

    bodega: {
      type: String,
      maxlength: 100
    },

    id_detalles: {
      type: Number,
      required: true
    },

    id_retornables: {
      type: Number
    }
  },
  {
    collection: "inventario_materia_prima",
    timestamps: true
  }
);

module.exports = mongoose.model(
  "InventarioMateriaPrima",
  inventarioMateriaPrimaSchema
);
const mongoose = require("mongoose");

const materiaPrimaSchema = new mongoose.Schema(
  {
    id_materia_prima: {
      type: Number,
      required: true,
      unique: true
    },
    codigo: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50
    },
    nombre: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    unidad_medida: {
      type: String,
      default: "unidades",
      trim: true,
      maxlength: 50
    },
    stock: {
      type: Number,
      default: 0,
      min: 0
    },
    stock_minimo: {
      type: Number,
      default: 10,
      min: 0
    },
    costo_unitario: {
      type: Number,
      default: 0,
      min: 0
    },
    bodega: {
      type: String,
      default: "Bodega Principal",
      maxlength: 100
    },
    descripcion: {
      type: String,
      default: ""
    },
    estado: {
      type: Boolean,
      default: true
    }
  },
  {
    collection: "materias_primas",
    timestamps: true
  }
);

module.exports = mongoose.model("MateriaPrima", materiaPrimaSchema);

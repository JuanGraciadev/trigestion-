const mongoose = require("mongoose");

const materialInsumoSchema = new mongoose.Schema(
  {
    id_materia_prima: {
      type: Number,
      required: true
    },
    nombre: {
      type: String,
      default: ""
    },
    cantidad: {
      type: Number,
      required: true,
      min: 0.0001
    },
    unidad_medida: {
      type: String,
      default: "unidades"
    }
  },
  { _id: false }
);

const presentacionProductoSchema = new mongoose.Schema(
  {
    id_presentacion: {
      type: Number,
      required: true,
      unique: true
    },
    id_producto: {
      type: Number,
      required: true,
      index: true
    },
    nombre: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    unidades_por_paca: {
      type: Number,
      required: true,
      min: 1
    },
    precio_paca: {
      type: Number,
      default: 0,
      min: 0
    },
    // Insumos consumidos por cada unidad fabricada (ej: 1 botella, 1 tapa, 1 etiqueta)
    materiales_por_unidad: [materialInsumoSchema],
    // Insumos adicionales consumidos por cada paca empacada (ej: 1 bolsa exterior, plástico)
    materiales_por_paca: [materialInsumoSchema],
    activo: {
      type: Boolean,
      default: true
    }
  },
  {
    collection: "presentaciones_producto",
    timestamps: true
  }
);

module.exports = mongoose.model(
  "PresentacionProducto",
  presentacionProductoSchema
);

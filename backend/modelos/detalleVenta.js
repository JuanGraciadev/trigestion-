const mongoose = require("mongoose");

const detalleVentaSchema = new mongoose.Schema(
  {
    id_detalle_venta: {
      type: Number,
      required: true,
      unique: true
    },

    precio_unitario: {
      type: Number,
      required: true
    },

    descuento: {
      type: Number,
      default: 0
    },

    id_venta: {
      type: Number,
      required: true,
      index: true
    },

    // Total de unidades individuales vendidas (ej: 2 pacas x 15 = 30 unidades)
    cantidad: {
      type: Number,
      required: true
    },

    id_producto: {
      type: Number,
      required: true,
      index: true
    },

    // Modalidad comercial de la venta
    tipo_venta: {
      type: String,
      enum: ["UNIDAD", "PACA"],
      default: "UNIDAD"
    },

    id_presentacion: {
      type: Number,
      default: null
    },

    nombre_presentacion: {
      type: String,
      default: ""
    },

    cantidad_pacas: {
      type: Number,
      default: null
    },

    unidades_por_paca: {
      type: Number,
      default: 1
    }
  },
  {
    collection: "detalle_venta",
    timestamps: true
  }
);

module.exports = mongoose.model("DetalleVenta", detalleVentaSchema);
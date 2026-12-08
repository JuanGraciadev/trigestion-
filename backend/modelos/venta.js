const mongoose = require("mongoose");

const ventaSchema = new mongoose.Schema(
  {
    id_venta: {
      type: Number,
      required: true,
      unique: true
    },

    fecha: {
      type: Date,
      required: true
    },

    cantidad: {
      type: Number,
      required: true
    },

    precio: {
      type: Number,
      required: true
    },

    estado: {
      type: String,
      maxlength: 50
    },

    id_cliente: {
      type: Number,
      required: true
    },

    id_usuario: {
      type: Number,
      required: true
    },

    id_producto: {
      type: Number,
      required: true
    },

    total: {
      type: Number,
      required: true
    },

    notas: {
      type: String
    },

    metodo_pago: {
      type: String,
      maxlength: 50
    }
  },
  {
    collection: "ventas",
    timestamps: true
  }
);

module.exports = mongoose.model("Venta", ventaSchema);
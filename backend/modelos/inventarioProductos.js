const mongoose = require("mongoose");

const inventarioProductosSchema = new mongoose.Schema(
  {
    id_inventario: {
      type: Number,
      required: true,
      unique: true
    },

    fecha: {
      type: Date,
      required: true
    },

    bodega: {
      type: String,
      maxlength: 100
    },

    id_produccion: {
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

    cantidad: {
      type: Number,
      required: true
    }
  },
  {
    collection: "inventario_productos",
    timestamps: true
  }
);

module.exports = mongoose.model(
  "InventarioProducto",
  inventarioProductosSchema
);
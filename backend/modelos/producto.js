const mongoose = require("mongoose");

const productoSchema = new mongoose.Schema(
  {
    id_producto: {
      type: Number,
      required: true,
      unique: true
    },

    nombre: {
      type: String,
      required: true,
      maxlength: 100
    },

    precio: {
      type: Number,
      required: true
    },

    imagen: {
      type: String,
      maxlength: 255
    },

    id_usuario: {
      type: Number,
      required: true
    },

    id_categoria: {
      type: Number,
      required: true
    },

    estado: {
      type: Boolean,
      default: true
    },

    retornable: {
      type: Boolean,
      default: false
    },

    receta_base: [
      {
        id_materia_prima: { type: Number, required: true },
        cantidad: { type: Number, required: true, min: 0.0001 }
      }
    ]
  },
  {
    collection: "productos",
    timestamps: true
  }
);

module.exports = mongoose.model("Producto", productoSchema);
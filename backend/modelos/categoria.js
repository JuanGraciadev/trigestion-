const mongoose = require("mongoose");

const categoriaSchema = new mongoose.Schema(
  {
    id_categoria: {
      type: Number,
      required: true,
      unique: true
    },

    nombre: {
      type: String,
      required: true,
      maxlength: 100
    },

    descripcion: {
      type: String
    },

    imagen: {
      type: String,
      maxlength: 255
    },

    estado: {
      type: Boolean,
      default: true
    }
  },
  
  {
    collection: "categorias",
    timestamps: true
  }
);


module.exports = mongoose.model("Categoria", categoriaSchema);
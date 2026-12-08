const mongoose = require("mongoose");

const clienteSchema = new mongoose.Schema(
  {
    id_cliente: {
      type: Number,
      required: true,
      unique: true
    },

    id_usuario: {
      type: Number,
      required: true
    }
  },
  {
    collection: "clientes",
    timestamps: true
  }
);

module.exports = mongoose.model("Cliente", clienteSchema);
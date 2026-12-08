const mongoose = require("mongoose");

const loteSchema = new mongoose.Schema(
  {
    id_lote: {
      type: Number,
      required: true,
      unique: true
    },

    codigo_lote: {
      type: String,
      required: true,
      maxlength: 100
    },

    id_usuario: {
      type: Number,
      required: true
    }
  },
  {
    collection: "lotes",
    timestamps: true
  }
);

module.exports = mongoose.model("Lote", loteSchema);
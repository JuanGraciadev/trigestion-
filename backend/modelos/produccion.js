const mongoose = require("mongoose");

const materialConsumidoSchema = new mongoose.Schema(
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
      required: true
    },
    unidad_medida: {
      type: String,
      default: "unidades"
    }
  },
  { _id: false }
);

const produccionSchema = new mongoose.Schema(
  {
    id_produccion: {
      type: Number,
      required: true,
      unique: true
    },

    lote_produccion: {
      type: String,
      required: true,
      maxlength: 100
    },

    // Cantidad total de unidades fabricadas
    cantidad: {
      type: Number,
      required: true
    },

    modalidad: {
      type: String,
      enum: ["UNIDADES", "PACAS"],
      default: "UNIDADES"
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
    },

    unidades_fabricadas: {
      type: Number,
      default: null
    },

    materiales_consumidos: [materialConsumidoSchema],

    estado: {
      type: String,
      maxlength: 50,
      default: "En Producción"
    },

    descripcion: {
      type: String,
      default: ""
    },

    id_usuario: {
      type: Number,
      required: true
    },

    id_producto: {
      type: Number,
      required: true
    },

    // Compatibilidad con referencia previa
    id_inventario_materia: {
      type: Number,
      default: null
    }
  },
  {
    collection: "producciones",
    timestamps: true
  }
);

module.exports = mongoose.model("Produccion", produccionSchema);
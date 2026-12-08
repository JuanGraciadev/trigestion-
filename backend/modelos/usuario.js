const mongoose = require("mongoose");

const usuarioSchema = new mongoose.Schema(
    {
    id_usuario: {
        type: Number,
        required: true,
        unique: true
    },

    nombres: {
        type: String,
        required: true,
        maxlength: 100
    },

    direccion: {
        type: String,
        maxlength: 150
    },

    correo_electronico: {
        type: String,
        required: true,
        maxlength: 100,
        unique: true
    },

    documento_numero: {
        type: String,
        required: true,
        maxlength: 50
    },

    telefono: {
        type: String,
        maxlength: 50
    },

    contraseña: {
        type: String,
        required: true,
        maxlength: 255
    },

    id_rol: {
        type: Number,
        required: true
    },

    estado: {
        type: Boolean,
        default: true
    },

    remember_token: {
        type: String,
        maxlength: 100
    }
    },
    {
    collection: "usuarios",
    timestamps: true
    }
);

module.exports = mongoose.model("Usuario", usuarioSchema);
const mongoose = require("mongoose");

const rolSchema = new mongoose.Schema(
    {
    id_rol: {
        type: Number,
        required: true,
        unique: true
    },

    nombre: {
        type: String,
        required: true,
        maxlength: 100
    }
    },
    {
        collection: "roles",
        timestamps: true
    }
);

module.exports = mongoose.model("Rol", rolSchema);
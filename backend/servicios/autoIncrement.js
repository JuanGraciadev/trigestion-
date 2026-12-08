/**
 * Helper para obtener el siguiente ID autoincremental de un modelo Mongoose.
 * Dado que los modelos definen identificadores numéricos únicos (Number),
 * esta función busca el valor máximo actual y le suma 1.
 * 
 * @param {import('mongoose').Model} Model - Modelo Mongoose
 * @param {string} idField - Nombre del campo de ID numérico (ej. 'id_usuario')
 * @returns {Promise<number>} Siguiente número de ID disponible
 */
async function getNextId(Model, idField) {
  try {
    const doc = await Model.findOne({}, { [idField]: 1 })
      .sort({ [idField]: -1 })
      .lean();

    if (!doc || doc[idField] == null || isNaN(doc[idField])) {
      return 1;
    }

    return Number(doc[idField]) + 1;
  } catch (error) {
    console.error(`Error al calcular siguiente ${idField} para ${Model.modelName}:`, error);
    return 1;
  }
}

module.exports = {
  getNextId
};

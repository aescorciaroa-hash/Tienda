// Quita la contraseña de la respuesta
// Formato con el que los documentos salen en las respuestas JSON:
// el frontend trabaja con "id" (no "_id") y nunca debe recibir contraseñas.
module.exports = {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.password;
    return ret;
  }
};

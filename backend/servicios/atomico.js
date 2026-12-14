// Guarda todo junto o deshace los cambios
const mongoose = require('mongoose');

// transactionAsyncLocalStorage comparte la sesión entre todos los servicios de la operación.
module.exports = accion => mongoose.connection.transaction(accion);

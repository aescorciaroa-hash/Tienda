// Revisa las imágenes
// Valida imágenes que llegan como texto "data:image/...;base64,..."
// Devuelve un mensaje de error o null si está bien (vacío = sin imagen, también es válido).
exports.validarImagen = (valor, maxKB = 400) => {
  if (valor === undefined || valor === '') return null;
  if (typeof valor !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(valor)) {
    return 'La imagen debe ser PNG, JPG o WebP';
  }
  if (valor.length > maxKB * 1024) return 'La imagen es demasiado pesada';
  return null;
};

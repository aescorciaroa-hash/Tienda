// Ajusta el tamaño de las fotos
export const TIPOS_IMAGEN = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

/**
 * Reduce la imagen (lado mayor = max px) y la devuelve como texto "data:image/..." listo para guardar.
 * - transparente: true conserva la transparencia (PNG; si pesa mucho, WebP).
 * - transparente: false usa WebP con fondo blanco (fotos de productos, más livianas).
 */
export function prepararImagen(archivo: File, { max = 320, transparente = true } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!TIPOS_IMAGEN.includes(archivo.type)) return reject(new Error('Usa una imagen PNG, JPG, WebP o SVG'));
    if (archivo.size > 8 * 1024 * 1024) return reject(new Error('La imagen pesa más de 8 MB'));
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const ancho = img.naturalWidth || max;
      const alto = img.naturalHeight || max;
      const escala = Math.min(1, max / Math.max(ancho, alto));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(ancho * escala));
      canvas.height = Math.max(1, Math.round(alto * escala));
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('No se pudo procesar la imagen'));
      if (!transparente) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let datos = transparente ? canvas.toDataURL('image/png') : canvas.toDataURL('image/webp', 0.82);
      if (datos.length > 300 * 1024) datos = canvas.toDataURL('image/webp', 0.8);
      resolve(datos);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen')); };
    img.src = url;
  });
}

// Comprueba que el registro sea humano
// Verificación "no soy un robot" con Cloudflare Turnstile (gratis).
// Sin llaves propias se usan las llaves de PRUEBA oficiales de Cloudflare: el widget aparece y siempre aprueba.
// Para protección real, crea un sitio en https://dash.cloudflare.com → Turnstile y pon tus llaves en backend/.env

const PRUEBA_SITIO = '1x00000000000000000000AA';
const PRUEBA_SECRETO = '1x0000000000000000000000000000000AA';

exports.llaveSitio = () => process.env.TURNSTILE_SITE_KEY || PRUEBA_SITIO;
exports.enModoPrueba = () => !process.env.TURNSTILE_SECRET_KEY;

const error = (mensaje, status = 400) => Object.assign(new Error(mensaje), { status });

/** Confirma con Cloudflare que el token del widget es válido */
exports.verificarHumano = async (token, ip) => {
  if (!token || typeof token !== 'string' || token.length > 2048) {
    throw error('Completa la verificación "no soy un robot"');
  }
  const cuerpo = new URLSearchParams({
    secret: process.env.TURNSTILE_SECRET_KEY || PRUEBA_SECRETO,
    response: token,
  });
  if (ip) cuerpo.set('remoteip', ip);

  let resultado;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: cuerpo,
      signal: AbortSignal.timeout(8000),
    });
    resultado = await r.json();
  } catch {
    throw error('No se pudo comprobar la verificación. Intenta de nuevo.', 503);
  }
  if (!resultado?.success) {
    throw error('La verificación "no soy un robot" falló o expiró. Vuelve a intentarlo.');
  }
};

/**
 * Trampas invisibles contra robots:
 * - "sitioWeb": campo oculto que una persona nunca llena.
 * - "iniciadoEn": momento en que se abrió el formulario; nadie llena todo en menos de 3 segundos.
 */
exports.revisarTrampas = ({ sitioWeb, iniciadoEn }) => {
  if (sitioWeb) throw error('No se pudo completar el registro');
  const t = Number(iniciadoEn);
  if (!Number.isFinite(t) || Date.now() - t < 3000) {
    throw error('Revisa los datos y vuelve a intentarlo');
  }
};

const ORIGEN_DE_PRUEBA = 'http://codigo-a-voluntad.invalid';

/**
 * Valida el `?volver=` antes de usarlo (ruta de origen de Ingresar y de Sesión vencida, mapa del sitio regla 6).
 * Solo vale una ruta interna del sitio: empieza con «/», pero no con «//» ni con «/\» (el navegador los abre como
 * otro sitio), no tiene esquema (`https:`, `javascript:`) ni barras invertidas, espacios o caracteres de control
 * (el navegador saca los tabs y saltos de línea: «/\t/otro.example» terminaría siendo «//otro.example»). Así no hay
 * una redirección abierta después de ingresar.
 *
 *   destinoSeguro('/proyectos/7?x=1#perfiles')  // '/proyectos/7?x=1#perfiles'
 *   destinoSeguro('//sitio-malo.example')         // null
 *
 * @param {string | null | undefined} volver El valor crudo de la query.
 * @returns {string | null} La misma ruta si es interna; si no, null (y se ignora).
 */
export default function destinoSeguro(volver) {
  if (typeof volver !== 'string' || !volver.startsWith('/')) return null;
  if (volver.startsWith('//') || volver.startsWith('/\\')) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\s\u0000-\u001f\u007f\\]/.test(volver)) return null;
  try {
    if (new URL(volver, ORIGEN_DE_PRUEBA).origin !== ORIGEN_DE_PRUEBA) return null;
  } catch {
    return null;
  }
  return volver;
}

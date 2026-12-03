import { FRASES } from '../../lib/errores.js';

// La frase genérica del 404 termina en «volvé al inicio», y la portada ES el inicio: la persona no tiene a dónde
// volver. En la portada el 404 dice otros dos caminos que sí existen acá: el botón «Reintentar» del aviso y
// Explorar. Las demás frases no se tocan.
export const FRASE_NO_ENCONTRADO_EN_LA_PORTADA =
  'No encontramos lo que buscabas. Puede que ya no exista. Probá con «Reintentar» o explorá los proyectos.';

/** Frase del error de una consulta de la portada. */
export function fraseDeLaPortada(error) {
  return error?.frase === FRASES.NO_ENCONTRADO ? FRASE_NO_ENCONTRADO_EN_LA_PORTADA : error?.frase;
}

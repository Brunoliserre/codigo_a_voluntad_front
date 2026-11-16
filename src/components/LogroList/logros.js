// Cálculos de LogroList (aparte del componente para el refresco en caliente).
import { numero } from '../../lib/formato.js';

const ESPACIO_SIN_CORTE = '\u00A0';

/**
 * Los logros para mostrar, del más nuevo al más viejo en orden de carga (el que se acaba de cargar va arriba).
 * `logros` llega en el orden de carga, como lo devuelve la API; no se ordena por `fecha`, que es opcional y se
 * puede corregir. Acepta null o undefined como lista vacía.
 */
export const ordenarLogros = (logros) => [...(logros ?? [])].reverse();

/** El último logro cargado (el último del arreglo, como el backend), o undefined si no hay. */
export const ultimoLogro = (logros) => (logros ?? []).at(-1);

/** El avance del proyecto es el porcentaje del último logro cargado (orden de carga, no de fecha); 0 si no hay. */
export const avanceDeLogros = (logros) => ultimoLogro(logros)?.porcentajeConcrecion ?? 0;

/** «45 %» o «42,5 %», con espacio sin corte. */
export const textoPorcentaje = (valor) =>
  `${numero(valor, { decimales: Number.isInteger(Number(valor)) ? 0 : 1 })}${ESPACIO_SIN_CORTE}%`;

/** Lee «42,5» o «42.5» como número; null si no es un número. */
export const leerPorcentaje = (texto) => {
  const limpio = String(texto ?? '')
    .trim()
    .replace(',', '.');
  if (limpio === '' || !/^\d+(\.\d+)?$/.test(limpio)) return null;
  return Number(limpio);
};

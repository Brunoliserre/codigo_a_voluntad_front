// Cálculos de LogroList (aparte del componente para el refresco en caliente).
import { numero } from '../../lib/formato.js';

const ESPACIO_SIN_CORTE = '\u00A0';

/** Los logros del más viejo al más nuevo: el avance se lee subiendo. */
export const ordenarLogros = (logros = []) =>
  [...logros].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

/** El avance del proyecto es el porcentaje del último logro cargado (por fecha); 0 si no hay. */
export const avanceDeLogros = (logros = []) => {
  const ordenados = ordenarLogros(logros);
  return ordenados.length ? ordenados[ordenados.length - 1].porcentajeConcrecion : 0;
};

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

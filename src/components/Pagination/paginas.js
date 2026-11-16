/** Marca de «páginas omitidas» en la lista de casillas. Se muestra como «…». */
export const SALTO = '…';

/** Cuántas casillas de página como máximo, contando los saltos (lineamientos, sección 3). */
export const MAX_CASILLAS = 7;

/** Parámetro de la URL que lleva la página actual. */
export const PARAMETRO_PAGINA = 'pagina';

/**
 * Ajusta una página al rango válido: un entero entre 1 y `total`. Lo que no es un número cuenta como la 1.
 * Más allá de la última página se muestra la última, nunca una lista vacía (lineamientos, sección 4).
 *
 * @param {unknown} valor
 * @param {number} total Cantidad de páginas.
 * @returns {number}
 */
export function limitarPagina(valor, total) {
  const numero = Math.floor(Number(valor));
  if (!Number.isFinite(numero)) return 1;
  return Math.min(Math.max(numero, 1), Math.max(total, 1));
}

/**
 * Calcula las casillas de página a mostrar: siempre la primera y la última, la actual con una vecina a cada lado
 * y `SALTO` donde se omiten páginas. Nunca más de `maximo` casillas (por defecto 7).
 *
 * Ejemplos con 9 páginas:
 *   actual 1 → [1, 2, 3, 4, 5, '…', 9]
 *   actual 5 → [1, '…', 4, 5, 6, '…', 9]
 *   actual 9 → [1, '…', 5, 6, 7, 8, 9]
 *
 * La actual se limita al rango 1..total. Con 0 páginas devuelve una lista vacía. `maximo` tiene que ser impar y
 * de 5 o más; un valor menor se sube a 5 y uno par se baja al impar anterior.
 *
 * @param {number} actual Página actual (1 es la primera).
 * @param {number} total Cantidad de páginas.
 * @param {number} [maximo] Máximo de casillas.
 * @returns {Array<number | '…'>} Números de página y `SALTO`.
 */
export function calcularCasillas(actual, total, maximo = MAX_CASILLAS) {
  const paginas = Math.max(0, Math.floor(total) || 0);
  if (paginas === 0) return [];

  const casillas = Math.max(5, maximo - (maximo % 2 === 0 ? 1 : 0));
  const pagina = limitarPagina(actual, paginas);
  const rango = (desde, hasta) => Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

  if (paginas <= casillas) return rango(1, paginas);

  // Casillas con un solo salto: el bloque pegado a un extremo ocupa todo menos la otra punta y el salto.
  const bloque = casillas - 2;
  if (pagina <= bloque - 1) return [...rango(1, bloque), SALTO, paginas];
  if (pagina >= paginas - bloque + 2) return [1, SALTO, ...rango(paginas - bloque + 1, paginas)];

  // Con dos saltos: la actual y sus vecinas entre la primera y la última.
  const vecinas = Math.floor((casillas - 4) / 2);
  return [1, SALTO, ...rango(pagina - vecinas, pagina + vecinas), SALTO, paginas];
}

/**
 * Arma el enlace a una página que solo cambia `?pagina=` y conserva el resto de la query (filtros, búsqueda,
 * orden). Siempre escribe el parámetro, también en la página 1.
 *
 * @param {string} pathname Ruta actual, sin query.
 * @param {string} search Query actual, con o sin el «?» inicial.
 * @param {number} pagina Página destino.
 * @returns {string}
 */
export function enlaceAPagina(pathname, search, pagina) {
  const parametros = new URLSearchParams(search);
  parametros.set(PARAMETRO_PAGINA, String(pagina));
  return `${pathname}?${parametros.toString()}`;
}

/**
 * La página pedida en la URL (`?pagina=`), desde 1. Es la regla única para todas las pantallas paginadas: lo que
 * no es un número (falta, vacío, «abc») cuenta como la 1, un decimal se trunca («2.7» → 2) y un cero o un negativo
 * suben a la 1 (limitarPagina sin tope). Que la página exista lo resuelve usePaginaEnRango cuando llega el sobre.
 *
 * @param {URLSearchParams | { get(nombre: string): string | null }} parametros Los de useSearchParams.
 * @returns {number}
 */
export function leerPagina(parametros) {
  return limitarPagina(parametros?.get(PARAMETRO_PAGINA), Infinity);
}

/**
 * Qué tramo se ve, para «Mostrando 1 a 12 de 57 proyectos» (textoTramo de src/lib/formato.js): `{ desde, hasta,
 * total }` a partir del sobre paginado de la API (`{ resultados, pagina, limite, total }`). `desde` y `hasta` salen
 * de la página que devolvió la API y de cuántos resultados trae, no de la URL.
 *
 * Devuelve `null` cuando no hay nada que contar: sin sobre (todavía no llegó), con `total` 0 o con una página sin
 * resultados (más allá de la última, mientras usePaginaEnRango corrige la URL). Así nunca se lee «Mostrando 49 a
 * 48».
 *
 * @param {{ resultados: unknown[], pagina: number, limite: number, total: number } | null | undefined} sobre
 * @returns {{ desde: number, hasta: number, total: number } | null}
 */
export function tramoDe(sobre) {
  const cantidad = sobre?.resultados?.length ?? 0;
  if (!sobre || !sobre.total || cantidad === 0) return null;
  const desde = (sobre.pagina - 1) * sobre.limite + 1;
  return { desde, hasta: desde + cantidad - 1, total: sobre.total };
}

/**
 * La página a la que hay que corregir la URL, o `null` si la pedida existe. Es la regla de usePaginaEnRango, sin
 * React, para probarla sola.
 *
 * - Solo se mira un sobre que responde a la página de la URL (`sobre.pagina === pedida`). Mientras llega la nueva
 *   página la caché puede mostrar la anterior (`placeholderData`): esa no dice nada de la pedida y no se corrige.
 * - Fuera de rango es `pedida > max(totalPaginas, 1)`: con 0 resultados la única página válida es la 1.
 * - El destino es la última página (lineamientos 4: más allá de la última se muestra la última, nunca una lista
 *   vacía); con 0 o 1 páginas, la 1.
 *
 * @param {{ pagina: number, totalPaginas: number } | null | undefined} sobre
 * @param {number} pedida La de leerPagina.
 * @returns {number | null}
 */
export function paginaCorregida(sobre, pedida) {
  if (!sobre || sobre.pagina !== pedida) return null;
  const ultima = Math.max(Math.floor(Number(sobre.totalPaginas)) || 0, 1);
  return pedida > ultima ? ultima : null;
}

/**
 * Devuelve una copia de `parametros` que lleva a `pagina` y conserva el resto (filtros, búsqueda, orden). La página
 * 1 se escribe borrando el parámetro (la dirección sin `?pagina=` es la primera página); otra, con su número. La usa
 * usePaginaEnRango para corregir la URL; los enlaces de Pagination siguen con enlaceAPagina.
 *
 * @param {URLSearchParams} parametros
 * @param {number} pagina
 * @returns {URLSearchParams}
 */
export function conPagina(parametros, pagina) {
  const siguientes = new URLSearchParams(parametros);
  if (pagina > 1) siguientes.set(PARAMETRO_PAGINA, String(pagina));
  else siguientes.delete(PARAMETRO_PAGINA);
  return siguientes;
}

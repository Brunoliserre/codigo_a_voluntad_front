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

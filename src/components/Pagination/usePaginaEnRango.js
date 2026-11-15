import { useEffect } from 'react';
import { conPagina, leerPagina, paginaCorregida } from './paginas.js';

/**
 * Corrige una `?pagina=` que no existe (lineamientos 4: más allá de la última se muestra la última, nunca una
 * lista vacía) y dice si la pantalla tiene que seguir cargando mientras tanto. Es la única forma de hacerlo para
 * todas las pantallas paginadas (Explorar, Mis postulaciones, Mensajes): cuando llega el sobre de la página pedida y
 * esa página no existe, reescribe la URL con `replace` (no suma una entrada al historial: «atrás» lleva a donde
 * estaba la persona antes).
 *
 * - Con 3 páginas y `?pagina=9`: pasa a `?pagina=3`.
 * - Con 0 resultados (`totalPaginas: 0`) y `?pagina=5`: borra `?pagina=` (la primera página, la del vacío).
 * - El resto de la query (filtros, búsqueda, orden) se conserva.
 * - Solo corrige con un sobre cuya `pagina` es la de la URL: un `placeholderData` de otra página no dice nada de la
 *   pedida.
 * - Si la URL cambió de página antes de que se aplique la corrección, no la pisa.
 *
 * `corrigiendo` es la única condición de carga por la página que necesita la pantalla (además de `isPending`, la
 * primera carga): es `true` mientras la URL se está corrigiendo (`fueraDeRango`) y mientras lo que se ve es el
 * `placeholderData` de otra página que estaba fuera de rango (`isPlaceholderData`, `sobre.pagina` distinta de la
 * pedida y más allá de su propia última). Es el caso de `?pagina=9` → `?pagina=3`: mientras llega la 3 la caché
 * sigue mostrando el sobre de la 9 (sin resultados y con paginador), y no se tiene que ver.
 *
 * - El placeholder de otra página que sí existe (de la 1 a la 2 con el paginador) no es corregir: la pantalla sigue
 *   mostrando esa lista con `aria-busy` (`isPlaceholderData`) y no la desmonta, así el foco que Pagination lleva
 *   al título de la lista no se pierde.
 * - Con el sobre real de la página pedida es `false` aunque traiga `resultados: []`: la pantalla dibuja lo que
 *   corresponde (el vacío) y nunca queda cargando para siempre.
 *
 * @example
 *   const busqueda = useSearchParams();
 *   const consulta = usePostulacionesPropias({ pagina: leerPagina(busqueda[0]) });
 *   const { corrigiendo } = usePaginaEnRango(consulta, busqueda);
 *   const cargando = consulta.isPending || corrigiendo;
 *
 * @param {{ data?: { pagina: number, totalPaginas: number } | null, isPlaceholderData?: boolean } | null | undefined}
 *   consulta El resultado de la consulta paginada (useQuery): se leen `data` (el sobre) e `isPlaceholderData`.
 * @param {[URLSearchParams, Function]} busqueda Lo que devuelve useSearchParams.
 * @returns {{ pagina: number, fueraDeRango: boolean, corrigiendo: boolean }} La página pedida, si la URL se está
 *   corrigiendo y si la pantalla tiene que mostrar que carga.
 */
export default function usePaginaEnRango(consulta, [parametros, setParametros]) {
  const sobre = consulta?.data;
  const pagina = leerPagina(parametros);
  const destino = paginaCorregida(sobre, pagina);

  useEffect(() => {
    if (destino === null) return;
    setParametros(
      (actuales) => (leerPagina(actuales) === pagina ? conPagina(actuales, destino) : actuales),
      { replace: true }
    );
  }, [destino, pagina, setParametros]);

  const fueraDeRango = destino !== null;
  // El placeholder de una página que no existía (la 9 de 3) mientras llega la corregida
  const placeholderFueraDeRango =
    Boolean(consulta?.isPlaceholderData) &&
    Boolean(sobre) &&
    sobre.pagina !== pagina &&
    paginaCorregida(sobre, sobre.pagina) !== null;
  return { pagina, fueraDeRango, corrigiendo: fueraDeRango || placeholderFueraDeRango };
}

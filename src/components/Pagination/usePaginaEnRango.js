import { useEffect } from 'react';
import { conPagina, leerPagina, paginaCorregida } from './paginas.js';

/**
 * Corrige una `?pagina=` que no existe (lineamientos 4: más allá de la última se muestra la última, nunca una
 * lista vacía). Es la única forma de hacerlo para todas las pantallas paginadas (Explorar, Mis postulaciones,
 * Mensajes): cuando llega el sobre de la página pedida y esa página no existe, reescribe la URL con `replace`
 * (no suma una entrada al historial: «atrás» lleva a donde estaba la persona antes).
 *
 * - Con 3 páginas y `?pagina=9`: pasa a `?pagina=3`.
 * - Con 0 resultados (`totalPaginas: 0`) y `?pagina=5`: borra `?pagina=` (la primera página, la del vacío).
 * - El resto de la query (filtros, búsqueda, orden) se conserva.
 * - Solo mira un sobre cuya `pagina` es la de la URL: mientras se muestra la página anterior como
 *   `placeholderData`, no hace nada. No hace falta pasarle `isPlaceholderData`.
 * - Si la URL cambió de página antes de que se aplique la corrección, no la pisa.
 *
 * La pantalla lee la página con leerPagina para el pedido y le pasa a este hook el sobre que llegó y la tupla de
 * useSearchParams. Mientras `fueraDeRango` es `true` la URL se está corrigiendo: la pantalla puede seguir con su
 * estado de cargando en vez de dibujar el vacío o la lista sin resultados.
 *
 * @example
 *   const busqueda = useSearchParams();
 *   const consulta = usePostulacionesPropias({ pagina: leerPagina(busqueda[0]) });
 *   const { fueraDeRango } = usePaginaEnRango(consulta.data, busqueda);
 *
 * @param {{ pagina: number, totalPaginas: number } | null | undefined} sobre El sobre paginado de la API.
 * @param {[URLSearchParams, Function]} busqueda Lo que devuelve useSearchParams.
 * @returns {{ pagina: number, fueraDeRango: boolean }} La página pedida y si se está corrigiendo.
 */
export default function usePaginaEnRango(sobre, [parametros, setParametros]) {
  const pagina = leerPagina(parametros);
  const destino = paginaCorregida(sobre, pagina);

  useEffect(() => {
    if (destino === null) return;
    setParametros(
      (actuales) => (leerPagina(actuales) === pagina ? conPagina(actuales, destino) : actuales),
      { replace: true }
    );
  }, [destino, pagina, setParametros]);

  return { pagina, fueraDeRango: destino !== null };
}

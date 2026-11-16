import { leerPagina } from '../../components/Pagination/paginas.js';
import { EstadoProyecto, ORDENES_DE_PROYECTOS } from '../../lib/enums.js';
import { conCambios } from '../explorar/filtrosDeExplorar.js';

export { conCambios };

/**
 * Filtros de Mis proyectos en la URL (ficha bruno-mis-proyectos.md): recargar o compartir la dirección conserva el
 * estado, el orden y la página. La URL es la única fuente de verdad, como en Explorar (filtrosDeExplorar.js).
 *
 *   /mis-proyectos?estado=FINALIZADO&orden=avance&pagina=2
 *
 * - `estado`: un valor de EstadoProyecto. Uno desconocido se ignora (el backend respondería 400).
 * - `orden`: uno de ORDENES_DE_PROYECTOS; solo se escribe si no es el del backend (`recientes`). Uno desconocido
 *   cuenta como `recientes`.
 * - `pagina`: desde 1, con la regla común de leerPagina. Cambiar un filtro la borra; una más allá de la última
 *   la corrige usePaginaEnRango.
 */

export const LIMITE = 10;

export const P = Object.freeze({
  ESTADO: 'estado',
  ORDEN: 'orden',
  PAGINA: 'pagina',
});

const ORDENES_VALIDOS = Object.values(ORDENES_DE_PROYECTOS);
const ESTADOS_VALIDOS = Object.values(EstadoProyecto);

/** Lee los filtros de la URL. Lo inválido se descarta, nunca llega al backend. */
export function leerFiltros(parametros) {
  const estado = parametros.get(P.ESTADO);
  const orden = parametros.get(P.ORDEN);
  return {
    estado: ESTADOS_VALIDOS.includes(estado) ? estado : null,
    orden: ORDENES_VALIDOS.includes(orden) ? orden : ORDENES_DE_PROYECTOS.RECIENTES,
    pagina: leerPagina(parametros),
  };
}

/** Si hay algún filtro (el orden no cuenta: no deja nada afuera). */
export const hayFiltros = (filtros) => Boolean(filtros.estado);

/** Los filtros tal como los espera useProyectosDelColectivo (src/api/proyectos.js). */
export function filtrosParaLaApi(filtros) {
  return {
    estado: filtros.estado ?? undefined,
    orden: filtros.orden === ORDENES_DE_PROYECTOS.RECIENTES ? undefined : filtros.orden,
    pagina: filtros.pagina,
    limite: LIMITE,
  };
}

/** Quita el filtro de estado; conserva el orden. */
export const sinFiltros = (parametros) => conCambios(parametros, { [P.ESTADO]: null });

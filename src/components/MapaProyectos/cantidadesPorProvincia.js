import { keepPreviousData, useQueries } from '@tanstack/react-query';
import { claves } from '../../api/claves.js';
import { consultaDeProyectos, pedirProyectos } from '../../api/proyectos.js';

/**
 * Cuántos proyectos hay en cada provincia con los filtros de Explorar (N-403). Cada cantidad es el `total` de
 * GET /proyectos?provincia=<id>&limite=1 con los demás filtros activos: sale de la API, el front no la calcula.
 *
 * ?provincia= trae los proyectos de colectivos de esa provincia MÁS los de alcance nacional (X-05): un proyecto
 * nacional cuenta en todas las provincias. Por eso las cantidades no se suman entre sí.
 *
 * La clave es la de useTotalDeProyectos (src/api/proyectos.js): `claves.proyectos.listado(consulta)` con la consulta
 * ya normalizada. Sin orden ni página, que no cambian el total.
 */

/** La consulta exacta que se pide para una provincia. La usan el hook y la vista de estados de /catalogo. */
export const consultaDeCantidad = (filtros, provinciaId) =>
  consultaDeProyectos({
    ...filtros,
    provincia: provinciaId,
    orden: undefined,
    pagina: undefined,
    limite: 1,
  });

/**
 * @param {object} filtros los de useProyectos (filtrosParaLaApi de Explorar); `provincia`, `orden`, `pagina` y
 *   `limite` se ignoran.
 * @param {{ id: string }[] | undefined} provincias las de useProvincias. Sin provincias no se pide nada.
 * @param {{ habilitado?: boolean }} [opciones] `habilitado: false` para esperar (por ejemplo, al catálogo de
 *   habilidades). Sin él no se pasa `enabled`: en /catalogo la caché de la muestra decide.
 * @returns {import('@tanstack/react-query').UseQueryResult<number>[]} una consulta por provincia, en el mismo orden.
 */
export function useCantidadesPorProvincia(filtros, provincias, { habilitado = true } = {}) {
  return useQueries({
    queries: (provincias ?? []).map((provincia) => {
      const consulta = consultaDeCantidad(filtros, provincia.id);
      return {
        queryKey: claves.proyectos.listado(consulta),
        queryFn: ({ signal }) => pedirProyectos(consulta, signal),
        select: (sobre) => sobre.total,
        placeholderData: keepPreviousData,
        ...(habilitado ? {} : { enabled: false }),
      };
    }),
  });
}

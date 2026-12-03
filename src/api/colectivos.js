import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { claves } from './claves.js';
import { api } from './cliente.js';

/**
 * Colectivos (N-200). Los proyectos de un colectivo están en src/api/proyectos.js (useProyectosDelColectivo).
 *
 *   useColectivo(id)             GET /colectivos/:id     `{ id, nombre, descripcion, tipoColectivo, ubicacion,
 *                                                         alcanceNacional }`; `ubicacion` es null si es de alcance
 *                                                         nacional
 *   useActualizarColectivo(id)   PATCH /colectivos/:id   Mi organización: manda solo lo que cambió
 */

/** Los datos públicos de un colectivo. Sin `id` queda deshabilitado. */
export function useColectivo(id, opciones = {}) {
  return useQuery({
    queryKey: claves.colectivos.detalle(id),
    queryFn: async ({ signal }) =>
      (await api.get(`/colectivos/${encodeURIComponent(id)}`, { signal })).data,
    enabled: Boolean(id),
    ...opciones,
  });
}

/**
 * Guarda los cambios de Mi organización. `mutate(cambios)` manda el cuerpo de PATCH /colectivos/:id tal cual: solo lo
 * que cambió (`nombre`, `descripcion`, `tipoColectivo`, `localidadId`; `localidadId: null` lo pasa a alcance nacional)
 * y al menos un campo. Devuelve el colectivo ya cambiado (200). Después, tenga éxito o no, invalida el colectivo y
 * todo lo de proyectos, que traen embebidos su nombre y su ubicación (Explorar, Mis proyectos). No se reintenta nunca.
 *
 * Responde 400 si un dato no pasa la validación o la localidad no existe, 403 si el id no es el de la sesión y 503 si
 * cambia la localidad y no hay datos de Geo.
 */
export function useActualizarColectivo(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cambios) =>
      (await api.patch(`/colectivos/${encodeURIComponent(id)}`, cambios)).data,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: claves.colectivos.todo() }),
        queryClient.invalidateQueries({ queryKey: claves.proyectos.todo() }),
      ]),
  });
}

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EstadoColaboracion } from '../lib/enums.js';
import { claves } from './claves.js';
import { api } from './cliente.js';
import {
  armarConsulta,
  errorSinSesion,
  PAGINACION_Y_ORDEN,
  pedirTodasLasPaginas,
  useColaboradoraId,
} from './consulta.js';

/**
 * Postulaciones de la persona colaboradora con sesión (N-200). El id sale de la sesión (useSesion): sin
 * `colaboradoraId` la lista queda deshabilitada y las mutaciones rechazan con NO_AUTENTICADO sin pedir nada.
 *
 *   usePostulacionesPropias({ pagina, limite, orden })   GET   /colaboradoras/:id/postulaciones (paginado)
 *   usePostular()          mutate({ proyectoId, perfilId, anonima })
 *                                                      POST  /proyectos/:proyectoId/postulaciones
 *   useRetirarPostulacion() mutate({ postulacionId, proyectoId })
 *                                                      PATCH /colaboradoras/:id/postulaciones/:postulacionId
 *                                                            { estado: 'CANCELADA' }: retira una PENDIENTE
 *   useDarseDeBaja()       mutate({ postulacionId, proyectoId, motivo })
 *                                                      el mismo PATCH con { estado: 'FINALIZADA', motivo? }: deja
 *                                                      una ACEPTADA y alcanza a todo el proyecto (libera el cupo)
 *
 *   useColaboracionesPropias()  todas las de la persona (todas las páginas), para Mis colaboraciones
 *
 * Del colectivo dueño de un proyecto (Postulaciones recibidas y Equipo y contactos):
 *
 *   usePostulacionesDelProyecto(proyectoId)   GET   /proyectos/:id/postulaciones, todas las páginas
 *   useResolverPostulacion(proyectoId)        mutate({ postulacionId, estado, motivo? })
 *                                             PATCH /proyectos/:id/postulaciones/:postulacionId: ACEPTADA, RECHAZADA o
 *                                             FINALIZADA (desasociar, con motivo opcional)
 *
 * Contrato (backend origin/main 39b0251, src/schemas/colaboracion.schema.js):
 * - Postular: el body es solo `{ perfilId, anonima }` (`anonima` por defecto false). Quién se postula sale de la
 *   sesión y el proyecto, de la URL. La postulación nace PENDIENTE y no ocupa cupo hasta que el colectivo la acepta.
 * - Lista: solo paginación y orden; no filtra por estado.
 *
 * Después de cada mutación, con éxito o con error (un 409 dice que lo que se veía ya cambió), se invalidan las
 * postulaciones de la persona, el detalle del proyecto y los listados de proyectos (cupo y «acepta
 * postulaciones»). La mutación termina cuando esas consultas ya se volvieron a pedir: los contadores salen del
 * mismo dato que la lista (U6) y no quedan desactualizados.
 *
 * @example
 *   const postular = usePostular();
 *   postular.mutate({ proyectoId, perfilId, anonima }, { onSuccess: () => mostrarAviso('…') });
 *   postular.isPending; postular.error?.frase;
 */

const consultaDePostulaciones = (filtros) => armarConsulta(filtros, PAGINACION_Y_ORDEN);

export function usePostulacionesPropias(filtros = {}, opciones = {}) {
  const colaboradoraId = useColaboradoraId();
  const consulta = consultaDePostulaciones(filtros);
  return useQuery({
    queryKey: claves.postulaciones.listado(colaboradoraId, consulta),
    queryFn: async ({ signal }) =>
      (
        await api.get(`/colaboradoras/${encodeURIComponent(colaboradoraId)}/postulaciones`, {
          params: consulta,
          signal,
        })
      ).data,
    enabled: Boolean(colaboradoraId),
    placeholderData: keepPreviousData,
    ...opciones,
  });
}

/**
 * Lo que queda desactualizado después de postular o de retirarse. El proyecto sale de las variables o, si no
 * vino, de la respuesta (`colaboracion.proyecto.id`); sin ninguno de los dos, se invalidan todos los detalles.
 */
function invalidarTrasPostulacion(queryClient, colaboradoraId, proyectoId) {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: claves.postulaciones.deColaboradora(colaboradoraId),
    }),
    queryClient.invalidateQueries({
      queryKey: proyectoId ? claves.proyectos.detalle(proyectoId) : claves.proyectos.detalles(),
    }),
    queryClient.invalidateQueries({ queryKey: claves.proyectos.listados() }),
  ]);
}

function useMutacionDePostulacion(pedir) {
  const queryClient = useQueryClient();
  const colaboradoraId = useColaboradoraId();
  return useMutation({
    mutationFn: async (variables) => {
      if (!colaboradoraId) throw errorSinSesion();
      return (await pedir(colaboradoraId, variables)).data;
    },
    onSettled: (colaboracion, error, variables) => {
      if (!colaboradoraId) return undefined;
      const proyectoId = variables?.proyectoId ?? colaboracion?.proyecto?.id;
      return invalidarTrasPostulacion(queryClient, colaboradoraId, proyectoId);
    },
  });
}

/** `mutate({ proyectoId, perfilId, anonima = false })`. Devuelve la colaboración creada (PENDIENTE). */
export const usePostular = () =>
  useMutacionDePostulacion((_colaboradoraId, { proyectoId, perfilId, anonima = false }) =>
    api.post(`/proyectos/${encodeURIComponent(proyectoId)}/postulaciones`, { perfilId, anonima })
  );

/** `mutate({ postulacionId, proyectoId? })`: retira una postulación PENDIENTE (queda CANCELADA). */
export const useRetirarPostulacion = () =>
  useMutacionDePostulacion((colaboradoraId, { postulacionId }) =>
    api.patch(
      `/colaboradoras/${encodeURIComponent(colaboradoraId)}/postulaciones/${encodeURIComponent(postulacionId)}`,
      {
        estado: EstadoColaboracion.CANCELADA,
      }
    )
  );

/** `mutate({ postulacionId, proyectoId?, motivo? })`: deja una colaboración ACEPTADA (queda FINALIZADA). */
export const useDarseDeBaja = () =>
  useMutacionDePostulacion((colaboradoraId, { postulacionId, motivo }) =>
    api.patch(
      `/colaboradoras/${encodeURIComponent(colaboradoraId)}/postulaciones/${encodeURIComponent(postulacionId)}`,
      {
        estado: EstadoColaboracion.FINALIZADA,
        ...(motivo?.trim() ? { motivo: motivo.trim() } : {}),
      }
    )
  );

/**
 * Todas las postulaciones de la persona, sin paginar (todas las páginas, de la más vieja a la más nueva). Mis
 * colaboraciones se queda con las ACEPTADA y FINALIZADA. Se invalida junto con el resto de las postulaciones de la
 * persona (darse de baja, retirar, postular).
 */
export function useColaboracionesPropias(opciones = {}) {
  const colaboradoraId = useColaboradoraId();
  return useQuery({
    queryKey: claves.postulaciones.todasDeColaboradora(colaboradoraId),
    queryFn: ({ signal }) =>
      pedirTodasLasPaginas(
        api,
        `/colaboradoras/${encodeURIComponent(colaboradoraId)}/postulaciones`,
        { signal }
      ),
    enabled: Boolean(colaboradoraId),
    ...opciones,
  });
}

/**
 * Las postulaciones que recibió un proyecto, todas las páginas, por orden de llegada. Solo el colectivo dueño: otro
 * recibe 403. Postulaciones recibidas y Equipo y contactos agrupan, cuentan y numeran sobre esta misma lista (U6).
 */
export function usePostulacionesDelProyecto(proyectoId, opciones = {}) {
  return useQuery({
    queryKey: claves.postulaciones.delProyecto(proyectoId),
    queryFn: ({ signal }) =>
      pedirTodasLasPaginas(api, `/proyectos/${encodeURIComponent(proyectoId)}/postulaciones`, {
        signal,
      }),
    enabled: Boolean(proyectoId),
    ...opciones,
  });
}

/**
 * El colectivo dueño resuelve una postulación: `mutate({ postulacionId, estado, motivo? })` con `estado` ACEPTADA,
 * RECHAZADA o FINALIZADA (desasociar; el motivo opcional lo lee la persona). Devuelve la colaboración ya cambiada.
 * Después, tenga éxito o no (un 409 dice que lo que se veía ya cambió), invalida la lista del proyecto, el proyecto
 * (cupos, pendientes, equipo), los listados de proyectos y el contacto de las personas (aceptar lo da, desasociar lo
 * quita). La mutación termina cuando eso ya se volvió a pedir. No se reintenta nunca.
 */
export function useResolverPostulacion(proyectoId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ postulacionId, estado, motivo }) =>
      (
        await api.patch(
          `/proyectos/${encodeURIComponent(proyectoId)}/postulaciones/${encodeURIComponent(postulacionId)}`,
          { estado, ...(motivo?.trim() ? { motivo: motivo.trim() } : {}) }
        )
      ).data,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: claves.postulaciones.delProyecto(proyectoId) }),
        queryClient.invalidateQueries({ queryKey: claves.proyectos.todo() }),
        queryClient.invalidateQueries({ queryKey: claves.colaboradoras.contactos() }),
      ]),
  });
}

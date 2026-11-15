import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { claves } from './claves.js';
import { api } from './cliente.js';
import {
  armarConsulta,
  errorSinSesion,
  PAGINACION_Y_ORDEN,
  useColaboradoraId,
} from './consulta.js';

/**
 * Mensajes internos de la persona colaboradora con sesión (N-200). El id sale de la sesión (useSesion): sin
 * `colaboradoraId` las consultas quedan deshabilitadas y la mutación rechaza con NO_AUTENTICADO sin pedir nada.
 *
 *   useMensajes({ leido, pagina, limite, orden })  GET   /colaboradoras/:id/mensajes  el sobre paginado
 *                                                         (`leido` true|false filtra; el `total` ya sale filtrado)
 *   useMensajesNoLeidos()                          GET   …/mensajes?leido=false&limite=1  `data` es el total
 *                                                         (el contador del encabezado y de la bandeja)
 *   useMarcarLeido()   mutate({ mensajeId, leido = true })
 *                                                  PATCH /colaboradoras/:id/mensajes/:mensajeId  { leido }
 *
 * OJO con `leido: false`: el hook lo acepta porque N-207 (D29, «Marcar como no leído») lo va a sumar, pero el
 * backend de hoy (origin/main 39b0251, `marcarLeidoSchema`) solo acepta `true` y responde 400 DATOS_INVALIDOS con
 * false. Los mocks ya lo aceptan. Hasta que N-207 llegue, ninguna pantalla ofrece «Marcar como no leído» contra la
 * API real.
 *
 * Después de marcar (con éxito o con error) se invalidan la lista y el contador de no leídos de la persona: la
 * mutación termina cuando ya se volvieron a pedir, así el contador baja junto con la lista (U6).
 *
 * @example
 *   const { data: noLeidos = 0 } = useMensajesNoLeidos();
 *   const marcar = useMarcarLeido();
 *   marcar.mutate({ mensajeId: mensaje.id });
 */

const FILTROS_DE_MENSAJES = Object.freeze(['leido', ...PAGINACION_Y_ORDEN]);

const pedirMensajes = async (colaboradoraId, consulta, signal) =>
  (
    await api.get(`/colaboradoras/${encodeURIComponent(colaboradoraId)}/mensajes`, {
      params: consulta,
      signal,
    })
  ).data;

export function useMensajes(filtros = {}, opciones = {}) {
  const colaboradoraId = useColaboradoraId();
  const consulta = armarConsulta(filtros, FILTROS_DE_MENSAJES);
  return useQuery({
    queryKey: claves.mensajes.listado(colaboradoraId, consulta),
    queryFn: ({ signal }) => pedirMensajes(colaboradoraId, consulta, signal),
    enabled: Boolean(colaboradoraId),
    placeholderData: keepPreviousData,
    ...opciones,
  });
}

export function useMensajesNoLeidos(opciones = {}) {
  const colaboradoraId = useColaboradoraId();
  return useQuery({
    queryKey: claves.mensajes.noLeidos(colaboradoraId),
    queryFn: ({ signal }) =>
      pedirMensajes(
        colaboradoraId,
        armarConsulta({ leido: false, limite: 1 }, FILTROS_DE_MENSAJES),
        signal
      ),
    select: (sobre) => sobre.total,
    enabled: Boolean(colaboradoraId),
    ...opciones,
  });
}

/** `mutate({ mensajeId, leido = true })`. Devuelve el mensaje actualizado. */
export function useMarcarLeido() {
  const queryClient = useQueryClient();
  const colaboradoraId = useColaboradoraId();
  return useMutation({
    mutationFn: async ({ mensajeId, leido = true }) => {
      if (!colaboradoraId) throw errorSinSesion();
      return (
        await api.patch(
          `/colaboradoras/${encodeURIComponent(colaboradoraId)}/mensajes/${encodeURIComponent(mensajeId)}`,
          { leido }
        )
      ).data;
    },
    onSettled: () =>
      colaboradoraId
        ? queryClient.invalidateQueries({
            queryKey: claves.mensajes.deColaboradora(colaboradoraId),
          })
        : undefined,
  });
}

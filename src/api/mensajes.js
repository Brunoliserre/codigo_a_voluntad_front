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
 *   useMensajesNoLeidos()                          GET   /colaboradoras/:id/mensajes/no-leidos  `data` es el total
 *                                                         (X-11; el contador de la navegación y de la bandeja)
 *   useMarcarLeido()   mutate({ mensajeId, leido = true })
 *                                                  PATCH /colaboradoras/:id/mensajes/:mensajeId  { leido }
 *
 * Contrato del backend (origin/dev a9b1756, con los PR #58 de N-207 y #59 de X-11 mergeados):
 * - GET …/mensajes/no-leidos responde 200 `{ total }` (entero ≥ 0, el mismo número que el `total` de
 *   …/mensajes?leido=false). Solo la colaboradora misma: 401 sin sesión, 403 otra persona o un colectivo; 400 si
 *   se manda cualquier parámetro de query; 404 si la colaboradora de la sesión ya no existe.
 * - PATCH …/mensajes/:mensajeId con `{ leido: true }` o `{ leido: false }` (N-207, «Marcar como no leído»):
 *   200 con el mensaje; repetir el mismo valor también es 200. 400 si falta `leido`, no es booleano o hay otros
 *   campos, o el mensajeId está mal formado; 401, 403 como arriba; 404 si no existe o es de otra bandeja.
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

/**
 * Cuántos mensajes sin leer tiene la persona con sesión (X-11). Solo pide si la sesión es de una persona
 * colaboradora: un colectivo o la administración no tienen bandeja. `opciones.enabled` se suma a esa condición, no
 * la reemplaza.
 *
 * Se vuelve a pedir al volver a la pestaña (`refetchOnWindowFocus: true`; el resto de la app no lo hace,
 * queryClient.js, salvo la lista de la bandeja, que lo pide para quedar a la par del contador): así un mensaje que llegó mientras tanto suma en la navegación sin sondear (decisión
 * 87). Como siempre, solo si el dato ya venció (`staleTime`, 30 s en la app).
 */
export function useMensajesNoLeidos({ enabled = true, ...opciones } = {}) {
  const colaboradoraId = useColaboradoraId();
  return useQuery({
    queryKey: claves.mensajes.noLeidos(colaboradoraId),
    queryFn: async ({ signal }) =>
      (
        await api.get(`/colaboradoras/${encodeURIComponent(colaboradoraId)}/mensajes/no-leidos`, {
          signal,
        })
      ).data,
    select: (conteo) => conteo.total,
    refetchOnWindowFocus: true,
    enabled: Boolean(colaboradoraId) && enabled,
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

/**
 * Un colectivo le escribe a una persona (Enviar mensaje, ficha bruno-enviar-mensaje.md). A diferencia de los hooks de
 * arriba, `colaboradoraId` es el de la DESTINATARIA, no el de la sesión: el remitente sale de la cookie.
 *
 *   const enviar = useEnviarMensaje(persona.id);
 *   await enviar.mutateAsync({ proyectoId, perfilId, contenido });   // POST /colaboradoras/:id/mensajes → 201
 *
 * `perfilId` es opcional: sin perfil no se manda la clave. No se reintenta nunca (queryClient.js): si se corta la
 * conexión no se sabe si el mensaje llegó, y reintentar solo podría duplicarlo.
 *
 * Errores (ErrorDeApi, con `frase` ya traducida): 403 SIN_PERMISO (el proyecto es de otro colectivo), 404 (la persona
 * no existe), 409 PROYECTO_FINALIZADO, 422 REFERENCIA_INEXISTENTE, MENSAJERIA_NO_ACEPTADA o SIN_MEDIOS_DE_CONTACTO,
 * 400 DATOS_INVALIDOS.
 */
export function useEnviarMensaje(colaboradoraId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ proyectoId, perfilId, contenido }) =>
      (
        await api.post(`/colaboradoras/${encodeURIComponent(colaboradoraId)}/mensajes`, {
          proyectoId,
          ...(perfilId ? { perfilId } : {}),
          contenido,
        })
      ).data,
    // La bandeja de la destinataria cambió (solo importa si esta pestaña la tenía en caché)
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: claves.mensajes.deColaboradora(colaboradoraId) }),
  });
}

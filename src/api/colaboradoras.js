import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { claves } from './claves.js';
import { api } from './cliente.js';
import { armarConsulta, PAGINACION_Y_ORDEN } from './consulta.js';

/**
 * Colaboradoras (N-200). Ninguna pantalla pide /colaboradoras por fuera de estos hooks.
 *
 *   useColaboradoras(filtros)   GET /colaboradoras            el sobre { resultados, pagina, limite, total, totalPaginas }
 *   useColaboradora(id)         GET /colaboradoras/:id        el perfil público de una persona
 *   useContactoDeColaboradora(id)  GET /colaboradoras/:id/contacto  los valores de sus medios (Mi perfil; contacto
 *                               restringido para el colectivo)
 *   useActualizarColaboradora(id)  PATCH /colaboradoras/:id     Mi perfil: manda solo lo que cambió
 *
 * Filtros de useColaboradoras (todos opcionales; los vacíos no se mandan):
 *   q                    texto en el nickname, el nombre, el apellido o la presentación (hasta 100 caracteres)
 *   habilidades          lista de CÓDIGOS de habilidad (no ids); va como array JSON. Trae a las personas con
 *                        ALGUNA de esas habilidades, no con todas (`$in` en colaboradora.repository.js del backend)
 *   aceptaMensajes       true: solo las que aceptan mensajes internos; false: solo las que no. Va como 'true' o 'false'
 *                        (otro valor es 400 «Debe ser true o false», buscarColaboradorasQuerySchema del backend); sin él
 *                        (undefined o null) no se filtra
 *   pagina, limite       desde 1; limite hasta 50 (el backend usa 10 si no se manda)
 *
 * El perfil público (useColaboradora y cada persona del listado) trae los medios de contacto solo con su tipo, nunca
 * con el valor: el contacto es GET /colaboradoras/:id/contacto (contacto restringido, N-114).
 *
 * Al cambiar de página o de filtro se sigue mostrando el sobre anterior hasta que llega el nuevo
 * (`isPlaceholderData` es true mientras tanto), como en useProyectos.
 *
 * Las postulaciones y los mensajes de la persona con sesión están en src/api/postulaciones.js y src/api/mensajes.js.
 */

const FILTROS_DE_COLABORADORAS = Object.freeze([
  'q',
  'habilidades',
  'aceptaMensajes',
  ...PAGINACION_Y_ORDEN,
]);

export const consultaDeColaboradoras = (filtros) =>
  armarConsulta(filtros, FILTROS_DE_COLABORADORAS);

/** @param {object} [filtros] ver el encabezado. @param {object} [opciones] opciones extra de useQuery. */
export function useColaboradoras(filtros = {}, opciones = {}) {
  const consulta = consultaDeColaboradoras(filtros);
  return useQuery({
    queryKey: claves.colaboradoras.listado(consulta),
    queryFn: async ({ signal }) =>
      (await api.get('/colaboradoras', { params: consulta, signal })).data,
    placeholderData: keepPreviousData,
    ...opciones,
  });
}

/** El perfil público de una persona. Sin `id` queda deshabilitado. */
export function useColaboradora(id, opciones = {}) {
  return useQuery({
    queryKey: claves.colaboradoras.detalle(id),
    queryFn: async ({ signal }) =>
      (await api.get(`/colaboradoras/${encodeURIComponent(id)}`, { signal })).data,
    enabled: Boolean(id),
    ...opciones,
  });
}

/**
 * Los medios de contacto con su valor: `{ colaboradoraId, nombreVisible, medioPreferido, mediosDeContacto: [{ tipo,
 * valor }] }`. Los ve la propia persona y el colectivo con el que colabora; cualquier otro recibe 403. Sin `id` queda
 * deshabilitado.
 */
export function useContactoDeColaboradora(id, opciones = {}) {
  return useQuery({
    queryKey: claves.colaboradoras.contacto(id),
    queryFn: async ({ signal }) =>
      (await api.get(`/colaboradoras/${encodeURIComponent(id)}/contacto`, { signal })).data,
    enabled: Boolean(id),
    ...opciones,
  });
}

/**
 * Guarda los cambios de Mi perfil. `mutate(cambios)` manda el cuerpo de PATCH /colaboradoras/:id tal cual: solo lo que
 * cambió (un texto en `null` se borra; las listas van enteras) y al menos un campo. Devuelve el perfil público ya
 * cambiado (200). Después, tenga éxito o no, invalida todo lo de colaboradoras (el perfil, su contacto y los listados
 * de Buscar personas), así se ve lo que quedó. No se reintenta nunca (queryClient.js).
 *
 * Responde 400 si un dato no pasa la validación o una habilidad no existe, 403 si el id no es el de la sesión y 422 por
 * las reglas entre campos (sin alias ni nombre y apellido, avisos externos sin mensajes internos o sin medios, medio
 * preferido que no está cargado), cada una con su código.
 */
export function useActualizarColaboradora(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cambios) =>
      (await api.patch(`/colaboradoras/${encodeURIComponent(id)}`, cambios)).data,
    onSettled: () => queryClient.invalidateQueries({ queryKey: claves.colaboradoras.todo() }),
  });
}

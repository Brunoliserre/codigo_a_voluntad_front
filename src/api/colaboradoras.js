import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from './claves.js';
import { api } from './cliente.js';
import { armarConsulta, PAGINACION_Y_ORDEN } from './consulta.js';

/**
 * Colaboradoras (N-200). Ninguna pantalla pide /colaboradoras por fuera de estos hooks.
 *
 *   useTotalDeColaboradoras()   GET /colaboradoras?limite=1   `data` es el `total`: «personas registradas para colaborar»
 *   useColaboradoras(filtros)   GET /colaboradoras            el sobre { resultados, pagina, limite, total, totalPaginas }
 *   useColaboradora(id)         GET /colaboradoras/:id        el perfil público de una persona
 *
 * Filtros de useColaboradoras (todos opcionales; los vacíos no se mandan):
 *   q                    texto en el nickname, el nombre, el apellido o la presentación (hasta 100 caracteres)
 *   habilidades          lista de CÓDIGOS de habilidad (no ids); va como array JSON. Trae a las personas con
 *                        ALGUNA de esas habilidades, no con todas (`$in` en colaboradora.repository.js del backend)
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

const FILTROS_DE_COLABORADORAS = Object.freeze(['q', 'habilidades', ...PAGINACION_Y_ORDEN]);

export const consultaDeColaboradoras = (filtros) =>
  armarConsulta(filtros, FILTROS_DE_COLABORADORAS);

export function useTotalDeColaboradoras(opciones = {}) {
  return useQuery({
    queryKey: claves.colaboradoras.total(),
    queryFn: async ({ signal }) =>
      (await api.get('/colaboradoras', { params: { limite: 1 }, signal })).data,
    select: (sobre) => sobre.total,
    ...opciones,
  });
}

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

import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { claves } from './claves.js';
import { api } from './cliente.js';
import { armarConsulta, PAGINACION_Y_ORDEN } from './consulta.js';

/**
 * Proyectos (N-200). Ninguna pantalla pide /proyectos por fuera de estos hooks.
 *
 *   useProyectos(filtros)        GET /proyectos           el sobre { resultados, pagina, limite, total, totalPaginas }
 *   useCantidadesPorProvincia(filtros, provincias)  GET /proyectos?provincia=…&limite=1 por provincia (mapa, N-403)
 *   useProyecto(id)              GET /proyectos/:id       el proyecto, con perfiles, logros y colaboraciones
 *   useProyectosDelColectivo(id, filtros)  GET /colectivos/:id/proyectos   el sobre de sus proyectos (Mis proyectos)
 *   useCrearProyecto()           POST /proyectos          publica un proyecto con sus perfiles (alta, colectivo con sesión)
 *   useActualizarProyecto(id)    PATCH /proyectos/:id     cambia el título, la descripción o los enlaces (edición)
 *   useAgregarPerfil(id)         POST /proyectos/:id/perfiles               suma un perfil (Perfiles y búsquedas)
 *   useActualizarPerfil(id)      PATCH /proyectos/:id/perfiles/:perfilId    cambia un perfil o su cupo
 *   useQuitarPerfil(id)          DELETE /proyectos/:id/perfiles/:perfilId   quita un perfil que nadie usó
 *   useAgregarLogro(id)          POST /proyectos/:id/logros                 carga un logro (Avance y logros)
 *   useActualizarLogro(id)       PATCH /proyectos/:id/logros/:logroId       corrige un logro
 *   useQuitarLogro(id)           DELETE /proyectos/:id/logros/:logroId      borra un logro
 *
 * Filtros de useProyectos (todos opcionales; los vacíos no se mandan):
 *   q                    texto en el título o la descripción (hasta 100 caracteres)
 *   habilidades          lista de CÓDIGOS de habilidad (no ids): ['desarrollo_web_react']; va como array JSON
 *   estado               EstadoProyecto (src/lib/enums.js)
 *   aceptaPostulaciones  true: activos con la convocatoria abierta y en fecha; false: el resto
 *   provincia            id de Geo de la provincia, como texto ('14'); incluye los colectivos de alcance nacional
 *   orden                ORDENES_DE_PROYECTOS (lib/enums.js): recientes (el defecto del backend), antiguos, titulo,
 *                        avance y cierre
 *   pagina, limite       desde 1; limite hasta 50 (el backend usa 10 si no se manda)
 *
 * El sobre llega tal cual: «Mostrando 1 a 12 de 57 proyectos» sale de `pagina`, `limite` y `total`, y las cifras
 * del mismo `total`. Al cambiar de página o de filtro se sigue mostrando el sobre anterior hasta que llega el nuevo
 * (`isPlaceholderData` es true mientras tanto), así la lista no salta a «Cargando…».
 *
 * Los errores son `ErrorDeApi` (src/api/cliente.js): la pantalla muestra `error.frase`.
 *
 * @example
 *   const { data, isPending, isError, error, refetch } = useProyectos({ q, habilidades, pagina, limite: 12 });
 *   if (isError) return <Aviso>{error.frase}</Aviso>;
 *   data?.resultados.map(…); data?.total;
 *
 * Postular o retirarse cambia el cupo: esos hooks (src/api/postulaciones.js) invalidan los listados y el detalle.
 */

const FILTROS_DE_PROYECTOS = Object.freeze([
  'q',
  'habilidades',
  'estado',
  'aceptaPostulaciones',
  'provincia',
  ...PAGINACION_Y_ORDEN,
]);

export const consultaDeProyectos = (filtros) => armarConsulta(filtros, FILTROS_DE_PROYECTOS);

export async function pedirProyectos(consulta, signal) {
  const { data } = await api.get('/proyectos', { params: consulta, signal });
  return data;
}

/** @param {object} [filtros] ver el encabezado. @param {object} [opciones] opciones extra de useQuery. */
export function useProyectos(filtros = {}, opciones = {}) {
  const consulta = consultaDeProyectos(filtros);
  return useQuery({
    queryKey: claves.proyectos.listado(consulta),
    queryFn: ({ signal }) => pedirProyectos(consulta, signal),
    placeholderData: keepPreviousData,
    ...opciones,
  });
}

/**
 * Cuántos proyectos hay en cada provincia con los filtros de Explorar (N-403). Cada cantidad es el `total` de
 * GET /proyectos?provincia=<id>&limite=1 con los demás filtros activos: sale de la API, el front no la calcula.
 *
 * ?provincia= trae los proyectos de colectivos de esa provincia MÁS los de alcance nacional (X-05): un proyecto
 * nacional cuenta en todas las provincias. Por eso las cantidades no se suman entre sí.
 *
 * La clave es `claves.proyectos.listado(consulta)` con la consulta de consultaDeCantidad ya normalizada: la misma
 * familia que useProyectos, sin orden ni página (no cambian el total) y con `limite: 1`.
 *
 * Al cambiar un filtro cambian las 24 claves, y `keepPreviousData` no alcanza: dentro de useQueries cada clave nueva
 * es un observador nuevo, sin datos previos, y las 24 quedarían en `pending` (el mapa volvería al esqueleto y Leaflet
 * se rearmaría). Por eso cada provincia guarda su último sobre y lo usa de `placeholderData` mientras llega el nuevo:
 * `isPlaceholderData` es true en esas consultas y la vista sigue montada con las cantidades anteriores.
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
  // El último total real de cada provincia (por id), como sobre: `select` también se aplica al placeholder
  const ultimos = useRef(new Map());
  const cantidades = useQueries({
    queries: (provincias ?? []).map((provincia) => {
      const consulta = consultaDeCantidad(filtros, provincia.id);
      return {
        queryKey: claves.proyectos.listado(consulta),
        queryFn: ({ signal }) => pedirProyectos(consulta, signal),
        select: totalDelSobre,
        placeholderData: () => ultimos.current.get(provincia.id),
        ...(habilitado ? {} : { enabled: false }),
      };
    }),
  });
  // Después de cada dibujo: lo que llegó de verdad (no el placeholder) queda para el próximo cambio de filtros
  useEffect(() => {
    (provincias ?? []).forEach((provincia, i) => {
      const cantidad = cantidades[i];
      if (cantidad?.isSuccess && !cantidad.isPlaceholderData) {
        ultimos.current.set(provincia.id, { total: cantidad.data });
      }
    });
  });
  return cantidades;
}

const totalDelSobre = (sobre) => sobre.total;

/**
 * Los proyectos de un colectivo, con los mismos filtros, orden y paginación que useProyectos. Si lo pide el propio
 * colectivo (el de la sesión), cada proyecto trae además `pendientes`: cuántas postulaciones PENDIENTE espera. Para
 * cualquier otro la clave no existe. Sin `colectivoId` (sin sesión o con otro rol) queda deshabilitado.
 */
export function useProyectosDelColectivo(colectivoId, filtros = {}, opciones = {}) {
  const consulta = consultaDeProyectos(filtros);
  return useQuery({
    queryKey: claves.proyectos.deColectivo(colectivoId, consulta),
    queryFn: async ({ signal }) =>
      (
        await api.get(`/colectivos/${encodeURIComponent(colectivoId)}/proyectos`, {
          params: consulta,
          signal,
        })
      ).data,
    placeholderData: keepPreviousData,
    enabled: Boolean(colectivoId),
    ...opciones,
  });
}

/**
 * Publica un proyecto. `mutate(datos)` manda el cuerpo de POST /proyectos tal cual (src/pages/mis-proyectos/alta/
 * esquemaDeAlta.js lo arma desde el formulario) y devuelve el proyecto creado (201). El colectivo dueño sale de la
 * sesión: no se manda. Después, tenga éxito o no, invalida todo lo de proyectos (listados, los del colectivo y los
 * detalles), así Mis proyectos ya lo trae, y el pedido termina cuando esas listas se volvieron a pedir. Si se
 * corta la conexión al enviar no se sabe si se guardó: por eso no se reintenta nunca (queryClient.js) y se
 * invalida igual, para que la lista diga la verdad.
 */
export function useCrearProyecto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (datos) => (await api.post('/proyectos', datos)).data,
    onSettled: () => queryClient.invalidateQueries({ queryKey: claves.proyectos.todo() }),
  });
}

/**
 * Guarda los cambios de un proyecto. `mutate(cambios)` manda el cuerpo de PATCH /proyectos/:id tal cual: solo lo que
 * cambió (`titulo`, `descripcion`, `enlaceSistema` y `enlaceCodigoFuente`; un enlace en `null` se borra) y al menos un
 * campo. Devuelve el proyecto ya cambiado (200). Después, tenga éxito o no, invalida todo lo de proyectos, así el
 * detalle, Mis proyectos y Explorar muestran lo que quedó. No se reintenta nunca (queryClient.js).
 *
 * Responde 409 si el proyecto ya está finalizado (PROYECTO_FINALIZADO) o si otro pedido lo cambió mientras tanto
 * (PROYECTO_MODIFICADO), 403 si es de otro colectivo y 404 si ya no existe.
 */
export function useActualizarProyecto(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cambios) =>
      (await api.patch(`/proyectos/${encodeURIComponent(id)}`, cambios)).data,
    onSettled: () => queryClient.invalidateQueries({ queryKey: claves.proyectos.todo() }),
  });
}

/**
 * Los cambios de los perfiles y de los logros de un proyecto comparten lo mismo: después de cada uno, tenga éxito o no,
 * se invalida todo lo de proyectos (el detalle trae los perfiles, el cupo ocupado, los logros y el avance; Mis proyectos y
 * Explorar muestran cupos y avance) y el pedido termina cuando eso ya se volvió a pedir. Ninguno se reintenta
 * (queryClient.js): si se corta la conexión al enviar no se sabe si se guardó.
 */
function useMutacionDelProyecto(pedir) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (variables) => (await pedir(variables)).data,
    onSettled: () => queryClient.invalidateQueries({ queryKey: claves.proyectos.todo() }),
  });
}

const rutaDePerfiles = (proyectoId) => `/proyectos/${encodeURIComponent(proyectoId)}/perfiles`;

/**
 * `mutate(perfil)`: suma un perfil al proyecto con el cuerpo del alta (`descripcion`, `compromiso`, `modalidades`,
 * `habilidadesRequeridasIds`, `habilidadesOpcionalesIds` y `cupo` si lo hay). Devuelve el perfil creado (201).
 * Responde 409 si el proyecto está finalizado (PROYECTO_FINALIZADO).
 */
export const useAgregarPerfil = (proyectoId) =>
  useMutacionDelProyecto((perfil) => api.post(rutaDePerfiles(proyectoId), perfil));

/**
 * `mutate({ perfilId, cambios })`: cambia un perfil con solo lo que cambió (`cupo: null` quita el límite). Devuelve el
 * perfil ya cambiado (200). Responde 409 si el cupo es menor que las personas aceptadas (CUPO_MENOR_QUE_ACEPTADAS) o si
 * el proyecto está finalizado, y 404 si el perfil ya no existe.
 */
export const useActualizarPerfil = (proyectoId) =>
  useMutacionDelProyecto(({ perfilId, cambios }) =>
    api.patch(`${rutaDePerfiles(proyectoId)}/${encodeURIComponent(perfilId)}`, cambios)
  );

/**
 * `mutate(perfilId)`: quita un perfil (204). Responde 409 si tiene colaboraciones, sea cual sea su estado
 * (PERFIL_CON_COLABORACIONES), o si el proyecto está finalizado.
 */
export const useQuitarPerfil = (proyectoId) =>
  useMutacionDelProyecto((perfilId) =>
    api.delete(`${rutaDePerfiles(proyectoId)}/${encodeURIComponent(perfilId)}`)
  );

const rutaDeLogros = (proyectoId) => `/proyectos/${encodeURIComponent(proyectoId)}/logros`;

/**
 * `mutate(logro)`: carga un logro con `{ descripcion, porcentajeConcrecion (0 a 100), fecha? }`; la fecha va como
 * fecha y hora ISO con zona, y sin ella se toma la de hoy. Devuelve el logro creado (201). El avance del proyecto pasa
 * a ser el porcentaje del último logro cargado.
 */
export const useAgregarLogro = (proyectoId) =>
  useMutacionDelProyecto((logro) => api.post(rutaDeLogros(proyectoId), logro));

/**
 * `mutate({ logroId, cambios })`: corrige un logro con solo lo que cambió. Devuelve el logro ya cambiado (200). Responde
 * 404 si el logro ya no existe.
 */
export const useActualizarLogro = (proyectoId) =>
  useMutacionDelProyecto(({ logroId, cambios }) =>
    api.patch(`${rutaDeLogros(proyectoId)}/${encodeURIComponent(logroId)}`, cambios)
  );

/** `mutate(logroId)`: borra un logro (204). El avance pasa a ser el del logro anterior, o 0 si era el único. */
export const useQuitarLogro = (proyectoId) =>
  useMutacionDelProyecto((logroId) =>
    api.delete(`${rutaDeLogros(proyectoId)}/${encodeURIComponent(logroId)}`)
  );

/** Detalle. Sin `id` (todavía no se leyó de la ruta) queda deshabilitado. */
export function useProyecto(id, opciones = {}) {
  return useQuery({
    queryKey: claves.proyectos.detalle(id),
    queryFn: async ({ signal }) =>
      (await api.get(`/proyectos/${encodeURIComponent(id)}`, { signal })).data,
    enabled: Boolean(id),
    ...opciones,
  });
}

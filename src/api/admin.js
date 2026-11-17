import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { claves } from './claves.js';
import { api } from './cliente.js';
import { armarConsulta, PAGINACION_Y_ORDEN } from './consulta.js';

/**
 * Administración (N-404, decisión 62). Lo que la pantalla de /admin necesita y no estaba en otro módulo. Los listados
 * de personas y de habilidades son los de siempre: useColaboradoras (colaboradoras.js) y useHabilidades
 * (catalogos.js).
 *
 *   useColectivos(filtros)   GET /colectivos     el sobre { resultados, pagina, limite, total, totalPaginas }; cada
 *                                                colectivo es `{ id, nombre, descripcion, tipoColectivo, ubicacion,
 *                                                alcanceNacional }`. Público
 *   useCrearHabilidad()      POST /habilidades   `mutate({ titulo, descripcion })`; solo con rol ADMIN
 *   useActualizarHabilidad() PATCH /habilidades/:id  `mutate({ id, titulo })`: solo el nombre; solo con rol ADMIN
 *
 * Filtros de useColectivos (todos opcionales; los vacíos no se mandan), los de `buscarColectivosQuerySchema` del
 * backend (src/schemas/colectivo.schema.js):
 *   q              texto en el nombre (hasta 100 caracteres)
 *   pagina, limite desde 1; limite hasta 50 (el backend usa 10 si no se manda)
 *   orden          'recientes' (por defecto) o 'antiguos': el orden de alta
 *
 * Al cambiar de página se sigue mostrando el sobre anterior hasta que llega el nuevo (`isPlaceholderData`), como en
 * useColaboradoras.
 */

const FILTROS_DE_COLECTIVOS = Object.freeze(['q', ...PAGINACION_Y_ORDEN]);

export const consultaDeColectivos = (filtros) => armarConsulta(filtros, FILTROS_DE_COLECTIVOS);

/** @param {object} [filtros] ver el encabezado. @param {object} [opciones] opciones extra de useQuery. */
export function useColectivos(filtros = {}, opciones = {}) {
  const consulta = consultaDeColectivos(filtros);
  return useQuery({
    queryKey: claves.colectivos.listado(consulta),
    queryFn: async ({ signal }) =>
      (await api.get('/colectivos', { params: consulta, signal })).data,
    placeholderData: keepPreviousData,
    ...opciones,
  });
}

/**
 * Da de alta una habilidad. `mutate({ titulo, descripcion })` manda los dos textos (el backend los recorta y no acepta
 * otros campos) y devuelve la habilidad creada `{ id, titulo, codigo, descripcion }` (201). El código lo arma el
 * backend con el título en minúsculas y los espacios como guion bajo.
 *
 * Al crearla invalida la lista de habilidades (claves.catalogos.habilidades()): el listado de /admin, los chips de
 * Explorar y de Buscar personas y los formularios que eligen habilidades la ven sin recargar. No se reintenta nunca
 * (queryClient.js).
 *
 * Responde 400 DATOS_INVALIDOS si falta un texto, 403 si la sesión no es de administración y 409 HABILIDAD_DUPLICADA
 * si el título, en minúsculas y con los espacios como guion bajo, ya es el código o el título de otra habilidad
 * (`validarTituloLibre` en src/services/habilidad.service.js del backend). El título va hasta 100 caracteres.
 */
export function useCrearHabilidad() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ titulo, descripcion }) =>
      (await api.post('/habilidades', { titulo, descripcion })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: claves.catalogos.habilidades() }),
  });
}

/**
 * Cambia el nombre (el título) de una habilidad: `mutate({ id, titulo })` manda solo `{ titulo }` (el schema del
 * backend, `actualizarHabilidadSchema`, es estricto y no acepta otros campos) y devuelve la habilidad
 * `{ id, titulo, codigo, descripcion }` (200). El código y lo que abarca no cambian: el código es el de los filtros
 * (`?habilidades=`) y de las URLs.
 *
 * Responde 400 DATOS_INVALIDOS si el título falta, queda vacío o pasa de 100 caracteres (o si el id no es un UUID),
 * 401 sin sesión, 403 si la sesión no es de administración, 404 NO_ENCONTRADO si la habilidad no existe y 409
 * HABILIDAD_DUPLICADA si el título normalizado ya es el código o el título de OTRA habilidad (el suyo propio, con
 * otras mayúsculas o espacios, sí se acepta).
 *
 * El título viaja dentro de muchas respuestas: el catálogo de habilidades (chips, formularios, este listado) y los
 * DTO de proyectos (los perfiles), de personas (perfil, Buscar personas) y de postulaciones (`colaboracionDTO`). Al
 * guardarse pone la habilidad devuelta en la lista de la caché (el listado de /admin se reordena sin esperar la red)
 * y marca vencidas todas esas consultas; espera solo a que vuelva la lista de habilidades. No se reintenta nunca
 * (queryClient.js). Si no hubo respuesta (`sinRespuesta`), el cambio pudo haberse guardado: marca vencida la lista
 * de habilidades, sin esperarla, para que muestre el nombre como quedó.
 */
export function useActualizarHabilidad() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, titulo }) => (await api.patch(`/habilidades/${id}`, { titulo })).data,
    onSuccess: (actualizada) => {
      queryClient.setQueryData(claves.catalogos.habilidades(), (lista) =>
        Array.isArray(lista)
          ? lista.map((habilidad) => (habilidad.id === actualizada.id ? actualizada : habilidad))
          : lista
      );
      for (const queryKey of [
        claves.proyectos.todo(),
        claves.colaboradoras.todo(),
        claves.postulaciones.todo(),
      ]) {
        queryClient.invalidateQueries({ queryKey });
      }
      return queryClient.invalidateQueries({ queryKey: claves.catalogos.habilidades() });
    },
    onError: (error) => {
      if (error?.sinRespuesta) {
        queryClient.invalidateQueries({ queryKey: claves.catalogos.habilidades() });
      }
    },
  });
}

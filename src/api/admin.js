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
 * si ya hay una con el mismo código (el mismo título sin contar mayúsculas ni la cantidad de espacios).
 */
export function useCrearHabilidad() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ titulo, descripcion }) =>
      (await api.post('/habilidades', { titulo, descripcion })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: claves.catalogos.habilidades() }),
  });
}

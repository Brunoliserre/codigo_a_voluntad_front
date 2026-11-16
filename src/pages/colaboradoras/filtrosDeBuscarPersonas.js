import { leerPagina } from '../../components/Pagination/paginas.js';
import { EstadoProyecto } from '../../lib/enums.js';

/**
 * Filtros de Buscar personas en la URL (ficha bruno-buscar-colaboradoras.md, N-115). Mismo criterio que Explorar
 * (src/pages/explorar/filtrosDeExplorar.js): la URL es la única fuente de verdad; recargar, compartir la dirección
 * o volver con «atrás» conserva la búsqueda, las habilidades y la página.
 *
 *   /colaboradoras?q=react&habilidad=desarrollo_web_con_react&habilidad=accesibilidad_web&pagina=2
 *
 * - `q`: el texto tal como se escribió (hasta 100 caracteres, el máximo del backend); el hook lo recorta al pedir.
 * - `habilidad`: un parámetro por código (no ids), como dice la ficha. El front arma la lista JSON para la API
 *   (`habilidades`, en src/api/consulta.js). Un código que no está en el catálogo de habilidades no cuenta como
 *   filtro ni viaja a la API: ver depurarFiltros.
 * - `pagina`: desde 1, con la regla común de leerPagina. Cambiar un filtro la borra (página 1). Una página más
 *   allá de la última la corrige usePaginaEnRango.
 *
 * No hay orden: el backend lista por fecha de alta, lo más viejo primero, y no acepta `?orden=` en este listado
 * (X-02 abierto). Tampoco hay ubicación de la persona en la API, así que no hay filtro por provincia.
 */

export const LIMITE = 10;

/**
 * Los proyectos activos del colectivo con sesión (GET /colectivos/:id/proyectos?estado=ACTIVO&limite=50): Buscar
 * personas solo necesita saber si hay alguno, y Enviar mensaje los lista para elegir desde cuál escribir. Con la
 * misma consulta, las dos pantallas comparten la caché.
 */
export const FILTROS_PROYECTOS_ACTIVOS = Object.freeze({
  estado: EstadoProyecto.ACTIVO,
  limite: 50,
});
export const MAX_BUSQUEDA = 100;

export const P = Object.freeze({
  Q: 'q',
  HABILIDAD: 'habilidad',
  PAGINA: 'pagina',
});

/** Lee los filtros de la URL. Lo inválido se descarta, nunca llega al backend. */
export function leerFiltros(parametros) {
  return {
    q: (parametros.get(P.Q) ?? '').slice(0, MAX_BUSQUEDA),
    habilidades: [...new Set(parametros.getAll(P.HABILIDAD).filter(Boolean))],
    pagina: leerPagina(parametros),
  };
}

/**
 * Los filtros que de verdad filtran: las habilidades quedan solo con los códigos del catálogo. Sin catálogo
 * (todavía no llegó o falló) no queda ninguna, igual que en Explorar: un código que no se puede comprobar no se
 * manda ni cuenta como filtro.
 *
 * @param {ReturnType<typeof leerFiltros>} filtros
 * @param {string[] | undefined} codigosConocidos los `codigo` de useHabilidades
 */
export function depurarFiltros(filtros, codigosConocidos) {
  const conocidos = new Set(codigosConocidos ?? []);
  return { ...filtros, habilidades: filtros.habilidades.filter((codigo) => conocidos.has(codigo)) };
}

/**
 * Si la lista tiene que esperar al catálogo de habilidades antes de pedirse: la URL trae habilidades y el catálogo
 * todavía no llegó. Si falló, no se espera (las habilidades se descartan y el aviso ofrece reintentar).
 */
export const esperaElCatalogo = (filtros, habilidades) =>
  filtros.habilidades.length > 0 && habilidades.isPending;

/** Si hay búsqueda o algún filtro. Va con los filtros ya depurados. */
export const hayFiltros = (filtros) => filtros.q.trim() !== '' || filtros.habilidades.length > 0;

/** Los filtros tal como los espera useColaboradoras (src/api/colaboradoras.js), depurados. */
export function filtrosParaLaApi(filtros, codigosConocidos) {
  const { habilidades } = depurarFiltros(filtros, codigosConocidos);
  return { q: filtros.q, habilidades, pagina: filtros.pagina, limite: LIMITE };
}

/**
 * Devuelve una copia de `parametros` con `cambios` aplicados. Un valor vacío (null, '', []) borra el parámetro.
 * Salvo que se cambie la página, la página vuelve a la 1 (se borra).
 */
export function conCambios(parametros, cambios) {
  const siguientes = new URLSearchParams(parametros);
  for (const [clave, valor] of Object.entries(cambios)) {
    siguientes.delete(clave);
    if (Array.isArray(valor)) valor.forEach((v) => siguientes.append(clave, v));
    else if (valor !== null && valor !== undefined && valor !== '') {
      siguientes.set(clave, String(valor));
    }
  }
  if (!(P.PAGINA in cambios)) siguientes.delete(P.PAGINA);
  return siguientes;
}

/** Quita la búsqueda y las habilidades (y vuelve a la página 1). */
export const sinFiltros = (parametros) =>
  conCambios(parametros, { [P.Q]: null, [P.HABILIDAD]: null });

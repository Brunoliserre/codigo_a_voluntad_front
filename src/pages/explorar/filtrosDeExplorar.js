import { leerPagina } from '../../components/Pagination/paginas.js';
import { EstadoProyecto, ORDENES } from '../../lib/enums.js';

/**
 * Filtros de Explorar en la URL (N-202, decisión 7 y U9): recargar o compartir la dirección conserva la búsqueda,
 * los filtros, el orden y la página. La URL es la única fuente de verdad: la pantalla la lee en cada dibujo y cada
 * cambio la reescribe (sin «Aplicar»).
 *
 *   /proyectos?q=huerta&habilidades=diseno_ux_ui&habilidades=testing_automatizado&estado=ACTIVO
 *             &aceptaPostulaciones=true&provincia=14&orden=antiguos&pagina=2&vista=lista
 *
 * - `q`: el texto tal como se escribió (hasta 100 caracteres, el máximo del backend); el hook lo recorta al pedir.
 * - `habilidades`: un parámetro por código (no ids), en el orden de las opciones. Un código que no está en el
 *   catálogo de habilidades (un enlace viejo, un error de tipeo) no cuenta como filtro ni viaja a la API: ver
 *   depurarFiltros.
 * - `estado`: un valor de EstadoProyecto. Uno desconocido se ignora (el backend respondería 400).
 * - `aceptaPostulaciones`: solo `true` (la casilla «Solo los que reciben postulaciones»). Otro valor se ignora.
 * - `provincia`: id de Geo de dos cifras ('14'). Otro formato se ignora.
 * - `orden`: solo se escribe si no es el del backend (`recientes`).
 * - `vista`: `lista` o `mapa` (N-403, decisiones 65 y 74). Sin el parámetro, o con otro valor, vale la vista por
 *   defecto del ancho (vistaPorDefecto): la Lista en el celular y el Mapa desde 48em, el mismo quiebre de
 *   useEscritorio. Elegir una vista con el botón la escribe siempre explícita (conVista), así que un enlace
 *   compartido abre en la vista elegida en cualquier pantalla. No es un filtro: no cuenta en hayFiltros,
 *   «Limpiar filtros» la conserva y no viaja a la API.
 * - `pagina`: desde 1, con la regla común de leerPagina (src/components/Pagination/paginas.js): lo que no es un
 *   número cuenta como la 1 y un decimal se trunca. Cambiar un filtro la borra (página 1). Una página más allá de
 *   la última la corrige usePaginaEnRango. Solo cuenta en la lista: en el mapa no viaja a la API y queda en la URL
 *   para volver a esa página al pasar a la lista (conVista). Un enlace `?pagina=2` sin `vista` abre en la vista por
 *   defecto del ancho.
 */

export const LIMITE = 12;
export const MAX_BUSQUEDA = 100;

export const P = Object.freeze({
  Q: 'q',
  HABILIDADES: 'habilidades',
  ESTADO: 'estado',
  ACEPTA: 'aceptaPostulaciones',
  PROVINCIA: 'provincia',
  ORDEN: 'orden',
  PAGINA: 'pagina',
  VISTA: 'vista',
});

/** Formas de ver los resultados (N-403). */
export const VISTAS = Object.freeze({ LISTA: 'lista', MAPA: 'mapa' });

/**
 * La vista con la que abre Explorar cuando la URL no trae `vista` (decisión 74): la Lista en el celular (a 375 px
 * el mapa queda debajo de la lista de 24 provincias, unas tres pantallas abajo) y el Mapa desde 48em.
 *
 * @param {boolean} escritorio Lo que devuelve useEscritorio (`true` desde 48em).
 */
export const vistaPorDefecto = (escritorio) => (escritorio ? VISTAS.MAPA : VISTAS.LISTA);

const VISTAS_VALIDAS = Object.values(VISTAS);

const ORDENES_VALIDOS = Object.values(ORDENES);
const ESTADOS_VALIDOS = Object.values(EstadoProyecto);
const ID_DE_PROVINCIA = /^\d{2}$/;

/**
 * Lee los filtros de la URL. Lo inválido se descarta, nunca llega al backend.
 *
 * @param {URLSearchParams} parametros
 * @param {{ escritorio?: boolean }} [opciones] `escritorio` (useEscritorio) decide la vista cuando la URL no la
 *   trae. Sin él vale `false`, como useEscritorio sin matchMedia: la vista del celular.
 */
export function leerFiltros(parametros, { escritorio = false } = {}) {
  const vista = parametros.get(P.VISTA);
  const estado = parametros.get(P.ESTADO);
  const provincia = parametros.get(P.PROVINCIA);
  const orden = parametros.get(P.ORDEN);
  const habilidades = [...new Set(parametros.getAll(P.HABILIDADES).filter(Boolean))];
  return {
    q: (parametros.get(P.Q) ?? '').slice(0, MAX_BUSQUEDA),
    habilidades,
    estado: ESTADOS_VALIDOS.includes(estado) ? estado : null,
    aceptaPostulaciones: parametros.get(P.ACEPTA) === 'true',
    provincia: provincia && ID_DE_PROVINCIA.test(provincia) ? provincia : null,
    orden: ORDENES_VALIDOS.includes(orden) ? orden : ORDENES.RECIENTES,
    pagina: leerPagina(parametros),
    vista: VISTAS_VALIDAS.includes(vista) ? vista : vistaPorDefecto(escritorio),
  };
}

/**
 * Los filtros que de verdad filtran: las habilidades quedan solo con los códigos del catálogo (`codigosConocidos`,
 * los `codigo` de useHabilidades). Sin catálogo (todavía no llegó o falló) no queda ninguna: un código que no se
 * puede comprobar no se manda ni cuenta como filtro, porque el chip no lo mostraría y «Limpiar filtros» aparecería
 * sin nada a la vista que limpiar. Mientras el catálogo carga, la pantalla espera antes de pedir la lista (ver
 * esperaElCatalogo) para no descartar un código bueno.
 *
 * @param {ReturnType<typeof leerFiltros>} filtros
 * @param {string[] | undefined} codigosConocidos
 */
export function depurarFiltros(filtros, codigosConocidos) {
  const conocidos = new Set(codigosConocidos ?? []);
  return { ...filtros, habilidades: filtros.habilidades.filter((codigo) => conocidos.has(codigo)) };
}

/**
 * Si la lista tiene que esperar al catálogo de habilidades antes de pedirse: la URL trae habilidades y el catálogo
 * todavía no llegó. Si falló, no se espera (las habilidades se descartan y el aviso ofrece reintentar).
 *
 * @param {ReturnType<typeof leerFiltros>} filtros Los leídos de la URL, sin depurar.
 * @param {{ isPending: boolean }} habilidades La consulta de useHabilidades.
 */
export const esperaElCatalogo = (filtros, habilidades) =>
  filtros.habilidades.length > 0 && habilidades.isPending;

/** Si hay algún filtro o búsqueda (el orden no cuenta: no deja nada afuera). Va con los filtros ya depurados. */
export const hayFiltros = (filtros) =>
  filtros.q.trim() !== '' ||
  filtros.habilidades.length > 0 ||
  Boolean(filtros.estado) ||
  filtros.aceptaPostulaciones ||
  Boolean(filtros.provincia);

/**
 * Los filtros tal como los espera useProyectos (src/api/proyectos.js), depurados contra el catálogo de habilidades
 * (depurarFiltros): un código desconocido nunca llega a la API.
 *
 * En la vista Mapa no se dibuja ninguna tarjeta: el pedido de Explorar sigue (un 401, 403 o 404 de /proyectos con
 * esos filtros reemplaza la pantalla, como en la lista), pero solo con el total (`limite: 1`, sin orden ni página).
 * Con una provincia en el filtro es la misma consulta que la cantidad de esa provincia en el mapa: un pedido menos.
 */
export function filtrosParaLaApi(filtros, codigosConocidos) {
  const { habilidades } = depurarFiltros(filtros, codigosConocidos);
  const comunes = {
    q: filtros.q,
    habilidades,
    estado: filtros.estado ?? undefined,
    aceptaPostulaciones: filtros.aceptaPostulaciones || undefined,
    provincia: filtros.provincia ?? undefined,
  };
  if (filtros.vista === VISTAS.MAPA) return { ...comunes, limite: 1 };
  return {
    ...comunes,
    orden: filtros.orden === ORDENES.RECIENTES ? undefined : filtros.orden,
    pagina: filtros.pagina,
    limite: LIMITE,
  };
}

/**
 * Devuelve una copia de `parametros` con `cambios` aplicados. Un valor vacío (null, '', false, []) borra el
 * parámetro. Salvo que se cambie la página, la página vuelve a la 1 (se borra).
 */
export function conCambios(parametros, cambios) {
  const siguientes = new URLSearchParams(parametros);
  for (const [clave, valor] of Object.entries(cambios)) {
    siguientes.delete(clave);
    if (Array.isArray(valor)) valor.forEach((v) => siguientes.append(clave, v));
    else if (valor === true) siguientes.set(clave, 'true');
    else if (valor !== null && valor !== undefined && valor !== false && valor !== '') {
      siguientes.set(clave, String(valor));
    }
  }
  if (!(P.PAGINA in cambios)) siguientes.delete(P.PAGINA);
  return siguientes;
}

/**
 * Cambia la forma de ver los resultados. Conserva la página (volver del mapa a la lista deja donde se estaba) y los
 * filtros. La vista se escribe siempre, aunque coincida con la del ancho (decisión 74): la URL dice lo que se eligió
 * y un enlace copiado en la computadora con el mapa abre el mapa también en el celular.
 */
export const conVista = (parametros, vista) =>
  conCambios(parametros, {
    [P.VISTA]: vista === VISTAS.LISTA ? VISTAS.LISTA : VISTAS.MAPA,
    [P.PAGINA]: parametros.get(P.PAGINA),
  });

/**
 * La ruta de Explorar filtrada por una provincia, en la vista Lista y en la página 1, con los demás filtros y el
 * orden de `parametros`: el destino de cada provincia del mapa y de su lista equivalente. Escribe `vista=lista`:
 * sin el parámetro, desde 48em la pantalla abriría otra vez en el mapa.
 */
export const rutaDeLaProvincia = (pathname, parametros, provinciaId) => {
  const busqueda = conCambios(parametros, {
    [P.PROVINCIA]: provinciaId,
    [P.VISTA]: VISTAS.LISTA,
  }).toString();
  return busqueda ? `${pathname}?${busqueda}` : pathname;
};

/** Quita la búsqueda y todos los filtros; conserva el orden y la vista. */
export const sinFiltros = (parametros) =>
  conCambios(parametros, {
    [P.Q]: null,
    [P.HABILIDADES]: null,
    [P.ESTADO]: null,
    [P.ACEPTA]: null,
    [P.PROVINCIA]: null,
  });

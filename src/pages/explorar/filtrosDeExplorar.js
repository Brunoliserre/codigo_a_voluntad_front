import { EstadoProyecto, ORDENES } from '../../lib/enums.js';

/**
 * Filtros de Explorar en la URL (N-202, decisión 7 y U9): recargar o compartir la dirección conserva la búsqueda,
 * los filtros, el orden y la página. La URL es la única fuente de verdad: la pantalla la lee en cada dibujo y cada
 * cambio la reescribe (sin «Aplicar»).
 *
 *   /proyectos?q=huerta&habilidades=diseno_ux_ui&habilidades=testing_automatizado&estado=ACTIVO
 *             &aceptaPostulaciones=true&provincia=14&orden=antiguos&pagina=2
 *
 * - `q`: el texto tal como se escribió (hasta 100 caracteres, el máximo del backend); el hook lo recorta al pedir.
 * - `habilidades`: un parámetro por código (no ids), en el orden de las opciones.
 * - `estado`: un valor de EstadoProyecto. Uno desconocido se ignora (el backend respondería 400).
 * - `aceptaPostulaciones`: solo `true` (la casilla «Solo los que reciben postulaciones»). Otro valor se ignora.
 * - `provincia`: id de Geo de dos cifras ('14'). Otro formato se ignora.
 * - `orden`: solo se escribe si no es el del backend (`recientes`).
 * - `pagina`: desde 1. Lo que no es un entero mayor que 0 cuenta como la 1. Cambiar un filtro la borra (página 1).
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
});

const ORDENES_VALIDOS = Object.values(ORDENES);
const ESTADOS_VALIDOS = Object.values(EstadoProyecto);
const ID_DE_PROVINCIA = /^\d{2}$/;

const entero = (texto) => {
  const numero = Number(texto);
  return Number.isInteger(numero) && numero >= 1 ? numero : 1;
};

/** Lee los filtros de la URL. Lo inválido se descarta, nunca llega al backend. */
export function leerFiltros(parametros) {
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
    pagina: entero(parametros.get(P.PAGINA)),
  };
}

/** Si hay algún filtro o búsqueda (el orden no cuenta: no deja nada afuera). */
export const hayFiltros = (filtros) =>
  filtros.q.trim() !== '' ||
  filtros.habilidades.length > 0 ||
  Boolean(filtros.estado) ||
  filtros.aceptaPostulaciones ||
  Boolean(filtros.provincia);

/**
 * Los filtros tal como los espera useProyectos (src/api/proyectos.js). `codigosConocidos`, si ya llegaron las
 * habilidades, deja afuera los códigos que no existen (un enlace viejo): no filtrarían nada visible en el chip.
 */
export function filtrosParaLaApi(filtros, codigosConocidos) {
  const habilidades = codigosConocidos
    ? filtros.habilidades.filter((codigo) => codigosConocidos.includes(codigo))
    : filtros.habilidades;
  return {
    q: filtros.q,
    habilidades,
    estado: filtros.estado ?? undefined,
    aceptaPostulaciones: filtros.aceptaPostulaciones || undefined,
    provincia: filtros.provincia ?? undefined,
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

/** Quita la búsqueda y todos los filtros; conserva el orden. */
export const sinFiltros = (parametros) =>
  conCambios(parametros, {
    [P.Q]: null,
    [P.HABILIDADES]: null,
    [P.ESTADO]: null,
    [P.ACEPTA]: null,
    [P.PROVINCIA]: null,
  });

/** «Mostrando 1 a 12 de 57 proyectos»: los números del tramo a partir del sobre paginado. */
export function tramoDe(sobre) {
  if (!sobre || sobre.total === 0) return null;
  const desde = (sobre.pagina - 1) * sobre.limite + 1;
  return { desde, hasta: desde + sobre.resultados.length - 1, total: sobre.total };
}

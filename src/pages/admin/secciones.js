/**
 * Las secciones de Administración (N-404, decisión 62) y cómo se leen de la URL. Una sola ruta, /admin, con la
 * sección en `?seccion=` y la página del listado en `?pagina=` (Pagination). Cambiar de sección vuelve a la página 1:
 * el enlace de cada sección no lleva `?pagina=`.
 *
 *   /admin                              Colectivos, página 1
 *   /admin?seccion=personas&pagina=2    Personas registradas para colaborar, página 2
 *   /admin?seccion=habilidades          Habilidades (lista completa: la API no la pagina) y alta
 *
 * Un valor de `?seccion=` que no existe muestra la primera sección: es un enlace viejo o mal copiado y la persona
 * sigue teniendo todo a mano en la navegación de secciones.
 */

export const PARAMETRO_SECCION = 'seccion';

export const Seccion = Object.freeze({
  COLECTIVOS: 'colectivos',
  PERSONAS: 'personas',
  HABILIDADES: 'habilidades',
});

/** En el orden de la navegación. `texto` es el de la pestaña; `titulo`, el <h2> de la sección. */
export const SECCIONES = Object.freeze([
  { id: Seccion.COLECTIVOS, texto: 'Colectivos', titulo: 'Colectivos' },
  { id: Seccion.PERSONAS, texto: 'Personas', titulo: 'Personas registradas para colaborar' },
  { id: Seccion.HABILIDADES, texto: 'Habilidades', titulo: 'Habilidades' },
]);

/** Cuántos por página en los dos listados paginados (el backend usa 10 si no se manda). */
export const LIMITE = 10;

/** @param {URLSearchParams} parametros @returns {string} el id de la sección que se ve. */
export function leerSeccion(parametros) {
  const pedida = parametros?.get(PARAMETRO_SECCION);
  return SECCIONES.some((seccion) => seccion.id === pedida) ? pedida : Seccion.COLECTIVOS;
}

/** `/admin?seccion=personas`: la dirección de una sección, sin `?pagina=`. */
export const rutaDeSeccion = (pathname, id) => `${pathname}?${PARAMETRO_SECCION}=${id}`;

const SIN_DATOS = Object.freeze([]);

/**
 * Una consulta de TanStack Query con la forma que esperan los pasos del registro en su contexto (la de `useLista` del
 * registro): `{ datos, cargando, error, reintentar }`. Así Mi perfil y Mi organización usan los hooks de src/api
 * (N-200) y dibujan los mismos pasos sin cambiarlos.
 *
 * `cargando` es `isLoading` y no `isPending`: una consulta deshabilitada (las localidades sin provincia) no está
 * cargando.
 */
export const listaDeConsulta = (consulta) => ({
  datos: consulta.data ?? SIN_DATOS,
  cargando: consulta.isLoading,
  error: consulta.error,
  reintentar: () => consulta.refetch(),
});

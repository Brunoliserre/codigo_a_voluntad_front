import { useQuery } from '@tanstack/react-query';
import { claves } from './claves.js';
import { api } from './cliente.js';

/**
 * Listas de referencia (N-200): las opciones de los filtros de Explorar. Son públicas y cambian poco, así que
 * quedan frescas 10 minutos.
 *
 *   useHabilidades()   GET /habilidades   [{ id, titulo, codigo, descripcion }]: los chips filtran por `codigo`
 *   useProvincias()    GET /provincias    [{ id, nombre }]: `id` es el que va en ?provincia= de useProyectos
 *   useLocalidades(id) GET /provincias/:id/localidades   [{ id, nombre }]: sin `id` queda deshabilitado
 *
 * Las tres devuelven una lista simple, sin sobre paginado.
 */
const DIEZ_MINUTOS = 10 * 60 * 1000;

export function useHabilidades(opciones = {}) {
  return useQuery({
    queryKey: claves.catalogos.habilidades(),
    queryFn: async ({ signal }) => (await api.get('/habilidades', { signal })).data,
    staleTime: DIEZ_MINUTOS,
    ...opciones,
  });
}

export function useProvincias(opciones = {}) {
  return useQuery({
    queryKey: claves.catalogos.provincias(),
    queryFn: async ({ signal }) => (await api.get('/provincias', { signal })).data,
    staleTime: DIEZ_MINUTOS,
    ...opciones,
  });
}

/** Las localidades de una provincia (la ubicación del colectivo). Sin `provinciaId` no pide nada. */
export function useLocalidades(provinciaId, opciones = {}) {
  return useQuery({
    queryKey: claves.catalogos.localidades(provinciaId),
    queryFn: async ({ signal }) =>
      (await api.get(`/provincias/${encodeURIComponent(provinciaId)}/localidades`, { signal }))
        .data,
    enabled: Boolean(provinciaId),
    staleTime: DIEZ_MINUTOS,
    ...opciones,
  });
}

import { useQuery } from '@tanstack/react-query';
import { claves } from './claves.js';
import { api } from './cliente.js';

/**
 * Cifras de la plataforma (N-402). Ninguna pantalla pide /cifras por fuera de este hook.
 *
 *   useCifras()   GET /cifras   `data` es `{ proyectosActivos, colectivos, colaboradoras, colaboraciones }`
 *
 * Es una ruta pública (sin sesión) y sin parámetros. Son solo conteos, al día de hoy:
 *   proyectosActivos   proyectos en estado ACTIVO
 *   colectivos         colectivos registrados
 *   colaboradoras      personas registradas para colaborar (en la interfaz nunca se dice «colaboradoras», D22)
 *   colaboraciones     colaboraciones aceptadas y finalizadas; no cuenta las postulaciones pendientes, rechazadas
 *                      ni canceladas
 *
 * Una plataforma sin datos responde todo en 0, y un 0 es un dato real. Un error llega como `ErrorDeApi`
 * (src/api/cliente.js).
 *
 * @param {object} [opciones] opciones extra de useQuery.
 */
export function useCifras(opciones = {}) {
  return useQuery({
    queryKey: claves.cifras.todo(),
    queryFn: async ({ signal }) => (await api.get('/cifras', { signal })).data,
    ...opciones,
  });
}

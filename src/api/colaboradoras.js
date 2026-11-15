import { useQuery } from '@tanstack/react-query';
import { claves } from './claves.js';
import { api } from './cliente.js';

/**
 * Colaboradoras (N-200). Hoy solo la cifra pública de la landing (D23).
 *
 *   useTotalDeColaboradoras()   GET /colaboradoras?limite=1   `data` es el `total`: «personas registradas para colaborar»
 *
 * Las postulaciones y los mensajes de la persona con sesión están en src/api/postulaciones.js y src/api/mensajes.js.
 */
export function useTotalDeColaboradoras(opciones = {}) {
  return useQuery({
    queryKey: claves.colaboradoras.total(),
    queryFn: async ({ signal }) =>
      (await api.get('/colaboradoras', { params: { limite: 1 }, signal })).data,
    select: (sobre) => sobre.total,
    ...opciones,
  });
}

import { QueryClient } from '@tanstack/react-query';

/**
 * QueryClient de la app (N-200): la caché de TanStack Query que comparten todos los hooks de src/api. Va en
 * src/App.jsx con <ProveedorDeConsultas>. /catalogo y los tests usan uno propio (ver ProveedorDeConsultas.jsx y
 * src/test/conQuery.jsx), así una vista o un test no ve la caché de otro.
 *
 * Valores por defecto:
 * - Reintentos: solo cuando no hubo respuesta (`error.sinRespuesta`, la red) y una sola vez. Un 4xx o un 5xx no se
 *   reintenta: la respuesta es la que es y la pantalla ofrece «Volver a intentar» si corresponde. Las mutaciones
 *   no se reintentan nunca (un POST que se cortó puede haberse guardado: FRASES.CORTE_AL_ENVIAR).
 * - `staleTime` corto (30 s): navegar entre pantallas no repite pedidos a cada paso, y después de un cambio
 *   propio los hooks de mutación invalidan lo que corresponde, así que los contadores no esperan a que venza.
 * - Sin recargar al volver a la pestaña: evita parpadeos en formularios largos; los datos se refrescan al montar.
 *   Las excepciones son el contador de no leídos (useMensajesNoLeidos, src/api/mensajes.js) y la lista de la bandeja
 *   (Inbox.jsx), que sí se vuelven a pedir.
 *
 * El 401 (llevar a /sesion-vencida?volver=…) y el vaciado de la caché al cerrar la sesión (`queryClient.clear()`,
 * para que la próxima persona no vea datos de la anterior) los hace SesionProvider (src/sesion/SesionProvider.jsx):
 * estos hooks no. Los errores de cada pantalla los dibuja ErrorDePantalla (src/pages/errores/).
 */

export const STALE_TIME = 30_000;

/** Reintenta una vez si fue la red; nunca si el backend respondió. */
export const reintentarSoloLaRed = (fallos, error) => error?.sinRespuesta === true && fallos < 1;

/** @param {import('@tanstack/react-query').QueryClientConfig} [config] */
export function crearQueryClient(config = {}) {
  return new QueryClient({
    ...config,
    defaultOptions: {
      ...config.defaultOptions,
      queries: {
        staleTime: STALE_TIME,
        retry: reintentarSoloLaRed,
        refetchOnWindowFocus: false,
        ...config.defaultOptions?.queries,
      },
      mutations: { retry: false, ...config.defaultOptions?.mutations },
    },
  });
}

/**
 * Para los tests y las vistas de /catalogo: sin reintentos (un error de red se ve enseguida, sin esperar el
 * segundo intento) y sin `staleTime`, así cada montaje pide de nuevo a MSW.
 */
export function crearQueryClientDePrueba() {
  return crearQueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: Infinity } },
  });
}

/** El de la app. Solo lo importa src/App.jsx (y X-09/X-10 para el 401 y el `clear()` al salir). */
export const queryClient = crearQueryClient();

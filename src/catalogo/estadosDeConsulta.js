import { aErrorDeApi } from '../api/cliente.js';
import { crearQueryClient } from '../api/queryClient.js';
import { ERRORES } from '../mocks/dominio.js';

/**
 * Estados de una consulta de TanStack Query para las muestras de /catalogo, SIN RED. Los usa la función `preparar` de
 * <MuestraDePantalla> (MuestraDePantalla.jsx), que recibe la caché propia de esa variante.
 *
 *   preparar={(client) => {
 *     ponerDatos(client, claves.proyectos.detalle(id), proyecto);
 *     ponerError(client, claves.catalogos.habilidades(), errorDeMuestra.red());
 *     ponerCargando(client, claves.proyectos.listado(consulta));
 *   }}
 *
 * Por qué sin red: /catalogo dibuja todas las variantes de una entrada a la vez y hay un solo worker de MSW. Un
 * `worker.use(...)` de una variante cambiaría la respuesta de las demás. Con la caché precargada, cada variante
 * queda en su estado sin importar el orden en que se abren. La pantalla usa igual su hook real: la clave tiene que
 * ser la misma que arma el hook (src/api/claves.js).
 */

/**
 * La caché de una muestra: sin reintentos, sin vencimiento y sin volver a pedir al montar lo que ya está (ni lo que
 * quedó en error). Lo que no se precargó sale a la red (en /catalogo responde MSW), salvo con `red: false`: ahí las
 * consultas no salen nunca (`enabled: false` por defecto; un hook que pasa su propio `enabled` lo pisa).
 * @param {{ red?: boolean }} [opciones]
 */
export function clienteDeMuestra({ red = true } = {}) {
  return crearQueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        retryOnMount: false,
        staleTime: Infinity,
        gcTime: Infinity,
        ...(red ? {} : { enabled: false }),
      },
    },
  });
}

/** La respuesta ya llegó: `datos` con la forma del contrato (por ejemplo, un DTO de src/mocks/serializadores.js). */
export function ponerDatos(client, clave, datos) {
  client.setQueryData(clave, datos);
}

/**
 * La consulta falló con `error` (un ErrorDeApi, por ejemplo de `errorDeMuestra`), como la deja el interceptor de
 * src/api/cliente.js. Queda en error desde el primer dibujo, sin un paso por «cargando».
 */
export function ponerError(client, clave, error) {
  const consulta = client.getQueryCache().build(client, { queryKey: clave });
  consulta.setState({
    status: 'error',
    fetchStatus: 'idle',
    error,
    errorUpdateCount: 1,
    errorUpdatedAt: Date.now(),
    fetchFailureCount: 1,
    fetchFailureReason: error,
  });
}

/** La respuesta no llega nunca: la pantalla queda en «cargando» (el esqueleto aparece pasados 300 ms). */
export function ponerCargando(client, clave) {
  client.prefetchQuery({ queryKey: clave, queryFn: () => new Promise(() => {}) });
}

// Los ErrorDeApi salen de aErrorDeApi, la misma función que usa el interceptor de src/api/cliente.js con la
// respuesta de axios: así la frase, el estado y el código son los que vería la pantalla con la API real.
const respuestaConCodigo = (codigo) => {
  if (!ERRORES[codigo]) throw new Error(`errorDeMuestra: no existe el código de error "${codigo}"`);
  return {
    response: {
      status: ERRORES[codigo].status,
      data: {
        status: ERRORES[codigo].status >= 500 ? 'error' : 'fail',
        codigo,
        message: ERRORES[codigo].message,
      },
    },
  };
};

/**
 * Errores de la API armados como los deja src/api/cliente.js (instancias reales de ErrorDeApi), para `ponerError`,
 * para el `error` de una vista que lo recibe por props o para el rechazo de una acción simulada.
 */
export const errorDeMuestra = Object.freeze({
  /** Sin respuesta al leer: la red (FRASES.RED). */
  red: () => aErrorDeApi({ config: { method: 'get' } }),
  /** Sin respuesta al enviar: no se sabe si se guardó (FRASES.CORTE_AL_ENVIAR). */
  corteAlEnviar: () => aErrorDeApi({ config: { method: 'post' } }),
  /** Cualquier código del contrato, con su estado HTTP: `conCodigo('CUPO_COMPLETO')` es un 409. */
  conCodigo: (codigo) => aErrorDeApi(respuestaConCodigo(codigo)),
  /** Un error con estado y sin `codigo` (un proxy, un servicio que cae): la frase sale del estado. */
  conEstado: (status) => {
    if (!Number.isInteger(status) || status < 400 || status > 599) {
      throw new Error(`errorDeMuestra: el estado "${status}" no es un error HTTP (400 a 599)`);
    }
    return aErrorDeApi({ response: { status, data: { status: 'fail', message: 'Error' } } });
  },
  /** 401 NO_AUTENTICADO. */
  sinSesion: () => errorDeMuestra.conCodigo('NO_AUTENTICADO'),
  /** 403 SIN_PERMISO. */
  sinPermiso: () => errorDeMuestra.conCodigo('SIN_PERMISO'),
  /** 404 NO_ENCONTRADO. */
  noEncontrado: () => errorDeMuestra.conCodigo('NO_ENCONTRADO'),
  /** 500 ERROR_INTERNO. */
  delServidor: () => errorDeMuestra.conCodigo('ERROR_INTERNO'),
});

import { claves } from '../../api/claves.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { consultaDeProyectos } from '../../api/proyectos.js';
import { crearQueryClient } from '../../api/queryClient.js';
import { CodigoDeError, FRASES, FRASES_POR_CODIGO } from '../../lib/errores.js';
import { db } from '../../mocks/estado.js';
import { filtrarProyectos } from '../../mocks/handlers/proyectos.js';
import { ordenar, paginar } from '../../mocks/respuestas.js';
import { habilidadDTO, provinciaDTO, proyectoDTO } from '../../mocks/serializadores.js';
import { LIMITE, filtrosParaLaApi, leerFiltros } from './filtrosDeExplorar.js';

/**
 * Estados de Explorar para la vista de /catalogo, SIN RED: cada variante arma su propia caché de TanStack Query con
 * la respuesta ya puesta (o el error, o una carga que no termina) en la misma clave que pide la pantalla.
 *
 * Por qué así y no con `worker.use(...)` (src/mocks/browser.js): en /catalogo todas las variantes de una entrada se
 * dibujan a la vez en la misma página y el worker es uno solo, así que un `worker.use(escenarios.vacio(...))` le
 * cambiaría la respuesta a todas. Con una caché precargada por variante cada una muestra su estado, no importa el
 * orden en que se abran ni lo que haga otra entrada con el worker.
 *
 * Los datos salen de los fixtures pasados por los mismos serializadores y filtros que usan los handlers de MSW, así
 * que tienen la forma exacta del contrato. Si en una variante se cambia un filtro, esa consulta nueva no está
 * precargada y la pide al worker de MSW, que responde con los fixtures: la variante sigue siendo usable.
 */

/** Caché de una variante: sin reintentos, sin vencimiento y sin volver a pedir al montar lo que ya está. */
export const clienteSinRed = () =>
  crearQueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        retryOnMount: false,
        staleTime: Infinity,
        gcTime: Infinity,
      },
    },
  });

const habilidades = () => db.habilidades.map(habilidadDTO);
const provincias = () => db.provincias.map(provinciaDTO);
const codigos = () => habilidades().map((h) => h.codigo);

/** La clave exacta que pide la pantalla para esa URL (la misma cuenta que hace ExploreProjects). */
export function claveDeLaLista(url) {
  const filtros = leerFiltros(new URL(url, 'http://catalogo').searchParams);
  return claves.proyectos.listado(consultaDeProyectos(filtrosParaLaApi(filtros, codigos())));
}

/** Los proyectos de los fixtures que responderían a esa URL, filtrados y ordenados como el handler de MSW. */
function proyectosDe(url) {
  const filtros = leerFiltros(new URL(url, 'http://catalogo').searchParams);
  const consulta = {
    q: filtros.q.trim() || undefined,
    habilidades: filtros.habilidades.length > 0 ? filtros.habilidades : undefined,
    estado: filtros.estado ?? undefined,
    aceptaPostulaciones: filtros.aceptaPostulaciones || undefined,
    provincia: filtros.provincia ?? undefined,
  };
  return ordenar(filtrarProyectos(db.proyectos, consulta), filtros.orden).map(proyectoDTO);
}

/** `cantidad` proyectos para ver el paginador: copias de los fixtures con id y título propios. */
export function muchosProyectos(cantidad) {
  const base = db.proyectos.map(proyectoDTO);
  return Array.from({ length: cantidad }, (_, i) => ({
    ...base[i % base.length],
    id: `${base[i % base.length].id}-copia-${i + 1}`,
    titulo: `${base[i % base.length].titulo} (${i + 1})`,
  }));
}

const sobreDe = (url, lista) => {
  const { pagina } = leerFiltros(new URL(url, 'http://catalogo').searchParams);
  return paginar(lista, { pagina, limite: LIMITE });
};

/** Pone en `client` un error como el que deja el interceptor de src/api/cliente.js. */
function ponerError(client, clave, error) {
  const consulta = client.getQueryCache().build(client, { queryKey: clave });
  consulta.setState({
    status: 'error',
    fetchStatus: 'idle',
    error,
    errorUpdateCount: 1,
    errorUpdatedAt: Date.now(),
  });
}

const conCodigo = (status, codigo) =>
  new ErrorDeApi({
    status,
    codigo,
    frase: FRASES_POR_CODIGO[codigo],
    sinRespuesta: false,
    cuerpo: null,
  });

export const errores = Object.freeze({
  red: () =>
    new ErrorDeApi({
      status: null,
      codigo: null,
      frase: FRASES.RED,
      sinRespuesta: true,
      cuerpo: null,
    }),
  sinPermiso: () => conCodigo(403, CodigoDeError.SIN_PERMISO),
  noEncontrado: () => conCodigo(404, CodigoDeError.NO_ENCONTRADO),
});

/**
 * Arma la función `preparar` de una variante (VistaAislada). Opciones:
 * - `lista`: los proyectos de la respuesta (por defecto, los de los fixtures que corresponden a la URL).
 * - `paginas`: otras URL de la misma lista que también se precargan (la que la pantalla pide al corregir la página).
 * - `listaCargando` o `listaConError`: en lugar de la lista.
 * - `opcionesConError`: las habilidades fallan (los chips de habilidades no se dibujan).
 */
export function precargar(
  url,
  { lista, paginas = [], listaCargando, listaConError, opcionesConError } = {}
) {
  return (client) => {
    if (opcionesConError) ponerError(client, claves.catalogos.habilidades(), errores.red());
    else client.setQueryData(claves.catalogos.habilidades(), habilidades());
    client.setQueryData(claves.catalogos.provincias(), provincias());

    if (listaCargando) {
      // Una carga que no termina: la pantalla queda en el esqueleto
      client.prefetchQuery({ queryKey: claveDeLaLista(url), queryFn: () => new Promise(() => {}) });
      return;
    }
    if (listaConError) {
      ponerError(client, claveDeLaLista(url), listaConError);
      return;
    }
    const proyectos = lista ?? proyectosDe(url);
    for (const otra of [url, ...paginas]) {
      client.setQueryData(claveDeLaLista(otra), sobreDe(otra, proyectos));
    }
  };
}

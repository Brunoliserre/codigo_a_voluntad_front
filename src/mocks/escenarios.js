import { HttpResponse, delay, http } from 'msw';
import { ERRORES } from './dominio.js';
import { paginaVacia, respuestaDeError } from './respuestas.js';

/**
 * Escenarios para un endpoint dado: vacío, cargando, error de red, 401, 403 y 404 (más un 500 y un código de error
 * cualquiera). Cada función devuelve UN handler de MSW que se antepone a los de base con `server.use(...)` (Vitest)
 * o `worker.use(...)` (/catalogo), así no se duplica ningún fixture: el escenario solo cambia la respuesta de ese
 * endpoint. Entre un test y el siguiente `server.resetHandlers()` los saca solo; en /catalogo, `worker.resetHandlers()`.
 *
 * Todos reciben la ruta completa, con el prefijo `/api` y con los parámetros como en Express (`/api/proyectos/:id`),
 * y un objeto de opciones con `metodo` (por defecto 'get'; también 'post', 'patch', 'put' o 'delete').
 *
 * @example Vitest: la pantalla de Explorar sin resultados, y después la misma con la red caída
 *   import { server } from '../mocks/server.js';
 *   import { escenarios } from '../mocks';
 *
 *   server.use(escenarios.vacio('/api/proyectos'));
 *   render(<Explorar />);
 *   expect(await screen.findByText('Todavía no hay proyectos')).toBeInTheDocument();
 *
 *   server.use(escenarios.errorDeRed('/api/proyectos'));
 *
 * @example Una acción de escritura que falla con su código (el listado sigue respondiendo con los fixtures)
 *   server.use(escenarios.conCodigo('/api/proyectos/:id/postulaciones', 'CUPO_COMPLETO', { metodo: 'post' }));
 *
 * @example Vista de /catalogo (el worker ya está activo; ver browser.js)
 *   import { worker } from '../mocks/browser.js';
 *   worker.use(escenarios.cargando('/api/proyectos'));
 */

/** @typedef {{ metodo?: 'get'|'post'|'patch'|'put'|'delete' }} OpcionesDeEscenario */

const METODOS = ['get', 'post', 'patch', 'put', 'delete'];

function armar(ruta, { metodo = 'get' } = {}, resolver) {
  if (!METODOS.includes(metodo)) {
    throw new Error(`Escenario: método "${metodo}" no soportado (usá ${METODOS.join(', ')})`);
  }
  return http[metodo](ruta, resolver);
}

// Los únicos endpoints que devuelven una lista simple en vez del sobre paginado (ver respuestas.js)
const ES_LISTA_SIMPLE = /\/(provincias|provincias\/[^/]+\/localidades|perfiles|logros)$/;

function enteroDeLaQuery(request, nombre, pordefecto) {
  const valor = Number(new URL(request.url).searchParams.get(nombre));
  return Number.isInteger(valor) && valor >= 1 ? valor : pordefecto;
}

export const escenarios = {
  /**
   * 200 sin resultados: el sobre paginado con `resultados: []`, `total: 0` y `totalPaginas: 0` (o `[]` en las
   * pocas listas simples: provincias, localidades, perfiles y logros). Se puede forzar con `forma`.
   * @param {string} ruta
   * @param {OpcionesDeEscenario & { forma?: 'pagina'|'lista' }} [opciones]
   */
  vacio(ruta, opciones = {}) {
    const forma = opciones.forma ?? (ES_LISTA_SIMPLE.test(ruta) ? 'lista' : 'pagina');
    return armar(ruta, opciones, ({ request }) =>
      forma === 'lista'
        ? HttpResponse.json([])
        : HttpResponse.json(
            paginaVacia(
              enteroDeLaQuery(request, 'pagina', 1),
              enteroDeLaQuery(request, 'limite', 10)
            )
          )
    );
  },

  /**
   * Cargando: la respuesta se demora. Sin `ms` no llega nunca (`delay('infinite')`), que es lo que hace falta para
   * mirar el estado de carga sin que cambie solo. Con `ms`, pasado ese tiempo responde el handler de base.
   * @param {string} ruta
   * @param {OpcionesDeEscenario & { ms?: number }} [opciones]
   */
  cargando(ruta, opciones = {}) {
    return armar(ruta, opciones, async () => {
      await delay(opciones.ms ?? 'infinite');
      // Sin devolver nada, MSW sigue con el próximo handler que coincida (el de base)
    });
  },

  /** Error de red: la petición falla sin respuesta (`fetch` rechaza con un TypeError). Es el estado «sin conexión». */
  errorDeRed(ruta, opciones = {}) {
    return armar(ruta, opciones, () => HttpResponse.error());
  },

  /** 401 NO_AUTENTICADO: la sesión venció o no existe (D9). */
  sinSesion(ruta, opciones = {}) {
    return escenarios.conCodigo(ruta, 'NO_AUTENTICADO', opciones);
  },

  /** 403 SIN_PERMISO: hay sesión, pero ese rol o esa persona no puede hacer esto. */
  sinPermiso(ruta, opciones = {}) {
    return escenarios.conCodigo(ruta, 'SIN_PERMISO', opciones);
  },

  /** 404 NO_ENCONTRADO: el recurso no existe. */
  noEncontrado(ruta, opciones = {}) {
    return escenarios.conCodigo(ruta, 'NO_ENCONTRADO', opciones);
  },

  /** 500 ERROR_INTERNO: el servidor falló. */
  errorDelServidor(ruta, opciones = {}) {
    return escenarios.conCodigo(ruta, 'ERROR_INTERNO', opciones);
  },

  /**
   * Cualquier error del contrato con su estado HTTP: `conCodigo('/api/proyectos/:id/postulaciones', 'CUPO_COMPLETO',
   * { metodo: 'post' })` responde 409 con `{ status, codigo: 'CUPO_COMPLETO', message, timestamp }`.
   * @param {string} ruta
   * @param {keyof typeof ERRORES} codigo uno de los códigos de ERRORES (dominio.js)
   * @param {OpcionesDeEscenario & { mensaje?: string }} [opciones]
   */
  conCodigo(ruta, codigo, opciones = {}) {
    if (!ERRORES[codigo]) throw new Error(`Escenario: no existe el código de error "${codigo}"`);
    return armar(ruta, opciones, () => respuestaDeError(codigo, opciones.mensaje));
  },
};

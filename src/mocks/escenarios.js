import { HttpResponse, delay, getResponse, http } from 'msw';
import { ERRORES } from './dominio.js';
import { handlers as handlersDeBase } from './handlers/index.js';
import { paginaVacia, paginar, respuestaDeError } from './respuestas.js';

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
 * @example Un listado con muchos resultados, para ver el paginador (57 proyectos: «Mostrando 13 a 24 de 57 proyectos»)
 *   server.use(escenarios.conCantidad('/api/proyectos', 57));
 *
 * @example Vista de /catalogo (el worker ya está activo; ver browser.js)
 *   import { worker } from '../mocks/browser.js';
 *   worker.use(escenarios.cargando('/api/proyectos'));
 */

/** @typedef {{ metodo?: 'get'|'post'|'patch'|'put'|'delete' }} OpcionesDeEscenario */

const METODOS = ['get', 'post', 'patch', 'put', 'delete'];
const MENSAJE_SIN_CODIGO = 'El pedido no se pudo completar';

function armar(ruta, { metodo = 'get' } = {}, resolver) {
  if (!METODOS.includes(metodo)) {
    throw new Error(`Escenario: método "${metodo}" no soportado (usá ${METODOS.join(', ')})`);
  }
  return http[metodo](ruta, resolver);
}

// Los endpoints que devuelven una lista simple (un array) en vez del sobre paginado (ver `paginar` en respuestas.js).
// En origin/main (39b0251, X-02) siguen siendo un array las provincias, sus localidades, las habilidades, las
// colaboraciones públicas y los perfiles y logros de un proyecto. Paginan proyectos, colectivos, colaboradoras, los
// proyectos de un colectivo, las postulaciones (de un proyecto y de una colaboradora) y los mensajes
const ES_LISTA_SIMPLE =
  /\/(provincias|provincias\/[^/]+\/localidades|habilidades|colaboraciones|perfiles|logros)$/;

function enteroDeLaQuery(request, nombre, pordefecto) {
  const valor = Number(new URL(request.url).searchParams.get(nombre));
  return Number.isInteger(valor) && valor >= 1 ? valor : pordefecto;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Id de la copia número `n` (desde 1): otro UUID válido que no choca con los de los fixtures (terminan en 0…0N). */
function idDeCopia(id, n) {
  if (typeof id !== 'string') return n;
  if (UUID.test(id)) return `${id.slice(0, 24)}c${String(n).padStart(11, '0')}`;
  return `${id}-copia-${n}`;
}

/**
 * `cantidad` elementos armados con copias de `modelos`, en orden y dando vueltas si hacen falta. Cada copia lleva un
 * id propio (otro UUID válido si el original lo era) y, si tiene `titulo`, el número de copia al final: «Turnos del
 * comedor (13)». Sirve también sin MSW, para precargar una caché en /catalogo (src/catalogo/estadosDeConsulta.js).
 * @template T
 * @param {T[]} modelos
 * @param {number} cantidad
 * @returns {T[]}
 */
export function enCantidad(modelos, cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 0) {
    throw new Error(`enCantidad: la cantidad "${cantidad}" no es un entero de 0 en adelante`);
  }
  if (cantidad > 0 && modelos.length === 0) {
    throw new Error('enCantidad: no hay ningún modelo para copiar');
  }
  return Array.from({ length: cantidad }, (_, i) => {
    const modelo = modelos[i % modelos.length];
    const copia = { ...modelo, id: idDeCopia(modelo.id, i + 1) };
    if (typeof modelo.titulo === 'string') copia.titulo = `${modelo.titulo} (${i + 1})`;
    return copia;
  });
}

// Las copias salen de lo que respondería el handler de base con la misma query: página 1 con el máximo que acepta
// la API (50, ver esquemas.js), así se respetan los filtros, el orden y la sesión simulada.
const LIMITE_MAXIMO = 50;

async function modelosDeBase(request) {
  const url = new URL(request.url);
  url.searchParams.set('pagina', '1');
  url.searchParams.set('limite', String(LIMITE_MAXIMO));
  const respuesta = await getResponse(
    handlersDeBase,
    new Request(url, { method: 'GET', headers: request.headers })
  );
  if (!respuesta) {
    throw new Error(`conCantidad: no hay un handler de base para GET ${url.pathname}`);
  }
  return respuesta;
}

export const escenarios = {
  /**
   * 200 sin resultados: el sobre paginado con `resultados: []`, `total: 0` y `totalPaginas: 0` (o `[]` en las
   * listas simples: provincias, localidades, habilidades, colaboraciones, perfiles y logros). Se puede forzar con
   * `forma`.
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

  /**
   * Un error con su estado HTTP pero SIN `codigo`: `{ status, message, timestamp }`. El backend de origin/main
   * (39b0251) siempre manda uno; sirve para probar que la pantalla no se rompe con una respuesta sin código (un
   * proxy, un servicio que cae) y muestra la frase del estado: `fraseDeError` cae al estado cuando no hay código
   * (con un 409, `FRASES.CONFLICTO_SIN_CODIGO` de src/lib/errores.js).
   * @example server.use(escenarios.conEstado('/api/proyectos/:id/logros', 409, { metodo: 'post' }));
   * @param {string} ruta
   * @param {number} estado el estado HTTP (400 a 599)
   * @param {OpcionesDeEscenario & { mensaje?: string }} [opciones]
   */
  conEstado(ruta, estado, opciones = {}) {
    if (!Number.isInteger(estado) || estado < 400 || estado > 599) {
      throw new Error(`Escenario: el estado "${estado}" no es un error HTTP (400 a 599)`);
    }
    return armar(ruta, opciones, () =>
      HttpResponse.json(
        {
          status: estado >= 500 ? 'error' : 'fail',
          message: opciones.mensaje ?? MENSAJE_SIN_CODIGO,
          timestamp: new Date().toISOString(),
        },
        { status: estado }
      )
    );
  },

  /**
   * 200 con `cantidad` resultados en el sobre paginado, para ver el paginador y el contador de tramo («Mostrando 13
   * a 24 de 57 proyectos»). Respeta `?pagina=` y `?limite=` del pedido (por defecto 1 y 10). Los elementos son
   * copias de lo que responde el handler de base con la misma query (ver `enCantidad`), así tienen la forma del
   * contrato; si con esa query la base no tiene ninguno, responde vacío. Con `crear(i)` se arma cada uno a mano. Si el handler de base responde un error (por ejemplo un 401
   * sin sesión simulada), ese error pasa tal cual.
   * @example server.use(escenarios.conCantidad('/api/colaboradoras/:id/mensajes', 14));
   * @param {string} ruta un endpoint con sobre paginado
   * @param {number} cantidad cuántos resultados hay en total
   * @param {OpcionesDeEscenario & { crear?: (indice: number) => object }} [opciones]
   */
  conCantidad(ruta, cantidad, opciones = {}) {
    if (!Number.isInteger(cantidad) || cantidad < 0) {
      throw new Error(`Escenario: la cantidad "${cantidad}" no es un entero de 0 en adelante`);
    }
    if (ES_LISTA_SIMPLE.test(ruta)) {
      throw new Error(
        `Escenario: ${ruta} no pagina (es una lista simple); conCantidad es para sobres`
      );
    }
    return armar(ruta, opciones, async ({ request }) => {
      const pagina = enteroDeLaQuery(request, 'pagina', 1);
      const limite = enteroDeLaQuery(request, 'limite', 10);
      let lista;
      if (opciones.crear) {
        lista = Array.from({ length: cantidad }, (_, i) => opciones.crear(i));
      } else {
        const base = await modelosDeBase(request);
        if (!base.ok) return base;
        const { resultados = [] } = await base.json();
        lista = enCantidad(resultados, resultados.length === 0 ? 0 : cantidad);
      }
      return HttpResponse.json(paginar(lista, { pagina, limite }));
    });
  },

  /**
   * 409 PROYECTO_MODIFICADO: otro pedido guardó el proyecto mientras este lo leía (en los perfiles, los logros y el
   * cierre del proyecto). La pantalla muestra `FRASES_POR_CODIGO.PROYECTO_MODIFICADO` (src/lib/errores.js).
   */
  proyectoModificado(ruta, opciones = {}) {
    return escenarios.conCodigo(ruta, 'PROYECTO_MODIFICADO', opciones);
  },
};

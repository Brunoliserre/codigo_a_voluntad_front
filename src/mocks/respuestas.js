import { HttpResponse, http } from 'msw';
import { z } from 'zod';
import { ERRORES } from './dominio.js';

/**
 * Piezas comunes de los handlers: la base de la URL, las respuestas de error con `codigo` y el paginado.
 *
 * URL BASE. Las rutas son relativas (`/api/...`), igual que las del cliente de API del front, que corre en el
 * mismo origen que la API. MSW las resuelve contra el origen de la página: en el navegador es el de Vite
 * (`/catalogo` en desarrollo), y en Vitest es el de jsdom (`http://localhost:3000`). En Vitest `fetch` es el de
 * Node, que sí acepta `fetch('/api/...')` porque MSW lo resuelve contra `location` (verificado en
 * respuestas.test.js). No hace falta ninguna variable de entorno.
 */
export const API = '/api';

export const ruta = (camino) => `${API}${camino}`;

const ahora = () => new Date().toISOString();

/**
 * Cuerpo de error del backend: `{ status, codigo, message, timestamp }`.
 * `codigo` es el código estable de X-03 (origin/feat/codigo-de-error, todavía sin mergear en origin/dev):
 * hoy el backend de `dev` responde sin `codigo`.
 */
export function respuestaDeError(codigo, message, extra = {}) {
  const { status, message: mensajePorDefecto } = ERRORES[codigo];
  return HttpResponse.json(
    {
      status: status >= 500 ? 'error' : 'fail',
      codigo, // X-03
      message: message ?? mensajePorDefecto,
      ...extra,
      timestamp: ahora(),
    },
    { status }
  );
}

/** Corta el handler con una respuesta de error (equivale al `throw` de los middlewares de Express 5). */
class Corte extends Error {
  constructor(respuesta) {
    super('Respuesta de error de los mocks');
    this.respuesta = respuesta;
  }
}

/** Corta el handler con el error `codigo` (una clave de ERRORES). */
export function fallar(codigo, message, extra) {
  throw new Corte(respuestaDeError(codigo, message, extra));
}

/** Envuelve un resolver para que `fallar()` y los guards respondan en vez de romper el handler. */
export const manejar = (resolver) => async (info) => {
  try {
    return await resolver(info);
  } catch (error) {
    if (error instanceof Corte) return error.respuesta;
    throw error;
  }
};

/** Atajos para armar handlers con el prefijo `/api` y el manejo de errores. */
export const get = (camino, resolver) => http.get(ruta(camino), manejar(resolver));
export const post = (camino, resolver) => http.post(ruta(camino), manejar(resolver));
export const patch = (camino, resolver) => http.patch(ruta(camino), manejar(resolver));
export const eliminar = (camino, resolver) => http.delete(ruta(camino), manejar(resolver));

export const json = (cuerpo, status = 200) => HttpResponse.json(cuerpo, { status });
export const sinContenido = () => new HttpResponse(null, { status: 204 });

const mensajeLocal = z.locales.es().localeError;

// Nombre del campo con error (igual que el error handler del backend: con strictObject un campo
// desconocido viene en issue.keys)
const campoDe = (issue) =>
  issue.code === 'unrecognized_keys'
    ? issue.keys.map((clave) => [...issue.path, clave].join('.')).join(', ')
    : issue.path.join('.');

/** Valida `datos` con un esquema de zod; si falla, responde 400 con el mismo formato que el backend. */
export function validar(esquema, datos) {
  const resultado = esquema.safeParse(datos, { error: mensajeLocal });
  if (resultado.success) return resultado.data;
  const [primero] = resultado.error.issues;
  const campo = campoDe(primero);
  return fallar(
    'DATOS_INVALIDOS',
    campo ? `Error en el campo '${campo}': ${primero.message}` : primero.message,
    {
      errores: resultado.error.issues.map((issue) => ({
        campo: campoDe(issue),
        mensaje: issue.message,
      })),
    }
  );
}

/** Cuerpo JSON del pedido. Sin cuerpo es `{}`; con un JSON mal formado responde 400 (JSON_INVALIDO). */
export async function leerJson(request) {
  const texto = await request.text();
  if (!texto) return {};
  try {
    return JSON.parse(texto);
  } catch {
    return fallar('JSON_INVALIDO');
  }
}

/** Valida la query (`?q=...&pagina=2`) con un esquema de zod. */
export function leerConsulta(request, esquema) {
  const { searchParams } = new URL(request.url);
  return validar(esquema, Object.fromEntries(searchParams));
}

const esquemaId = z.uuid({ error: 'Debe ser un id válido' });

/** Valida que un parámetro de ruta sea un id: uno mal formado responde 400, uno que no existe, 404. */
export function idDe(valor, nombre = 'id') {
  const resultado = esquemaId.safeParse(valor);
  if (resultado.success) return resultado.data;
  return fallar('DATOS_INVALIDOS', `Error en el campo '${nombre}': Debe ser un id válido`, {
    errores: [{ campo: nombre, mensaje: 'Debe ser un id válido' }],
  });
}

/** Busca por id en una tabla; si no está responde 404 (NO_ENCONTRADO). */
export function buscarPorId(tabla, id, nombre) {
  const encontrado = tabla.find((fila) => fila.id === id);
  if (!encontrado) fallar('NO_ENCONTRADO', `No existe ${nombre} con el id ${id}`);
  return encontrado;
}

/**
 * Sobre paginado único de todos los listados (X-02, todavía no existe en todo el backend de origin/dev):
 * `{ resultados, pagina, limite, total, totalPaginas }`. `totalPaginas` es 0 si no hay resultados.
 */
export function paginar(lista, { pagina, limite }) {
  const desde = (pagina - 1) * limite;
  return {
    resultados: lista.slice(desde, desde + limite),
    pagina,
    limite,
    total: lista.length,
    totalPaginas: Math.ceil(lista.length / limite),
  };
}

/** El sobre paginado de un listado vacío. */
export const paginaVacia = (pagina = 1, limite = 10) => paginar([], { pagina, limite });

/** Normaliza un texto para buscar sin importar mayúsculas ni tildes (lo que hace el repository del backend). */
export const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

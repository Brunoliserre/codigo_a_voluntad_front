import { HttpResponse, http } from 'msw';
import { z } from 'zod';
import { ERRORES, ORDENES } from './dominio.js';
import { db } from './estado.js';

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
 * `codigo` es el código estable de X-03 (src/errors/codigos.js, en origin/main 39b0251 del backend): todos los
 * errores lo traen.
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
 * Busca por id algo que el pedido nombra en el cuerpo (no en la URL): si no está responde 422
 * (REFERENCIA_INEXISTENTE), igual que `comoReferencia` del backend. Ver `buscarPorId` para los ids de la URL.
 */
export function buscarReferencia(tabla, id, nombre) {
  const encontrado = tabla.find((fila) => fila.id === id);
  if (!encontrado) fallar('REFERENCIA_INEXISTENTE', `No existe ${nombre} con el id ${id}`);
  return encontrado;
}

/**
 * Las habilidades que llegan en un pedido tienen que existir todas (`habilidadService.obtenerPorIds` del
 * backend): si falta alguna responde 400 DATOS_INVALIDOS, sin `errores[]`, porque en el backend sale de un
 * AppError y no de la validación del esquema. Sirve para altas y ediciones de perfiles, de colaboradoras y el registro.
 */
export function exigirHabilidades(ids) {
  const inexistentes = [...new Set(ids)].filter((id) => !db.habilidades.some((h) => h.id === id));
  if (inexistentes.length > 0) {
    fallar('DATOS_INVALIDOS', `No existen las siguientes habilidades: ${inexistentes.join(', ')}`);
  }
}

/**
 * Sobre paginado de los listados que paginan en origin/main (39b0251): proyectos, los proyectos de un colectivo,
 * colectivos, colaboradoras, las postulaciones de un proyecto y de una colaboradora, y los mensajes de una
 * colaboradora. `{ resultados, pagina, limite, total, totalPaginas }`; `totalPaginas` es 0 si no hay resultados.
 * Siguen siendo un array sin paginar GET /habilidades, /colaboraciones, /proyectos/:id/perfiles y /logros, y las
 * provincias y sus localidades (ver ES_LISTA_SIMPLE en escenarios.js). Se pagina la lista ya filtrada y ordenada
 * (`ordenar`): `total` es el de la lista filtrada, no el de la tabla.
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

/**
 * Ordena como `?orden=` del backend (sentidoDe de src/repositories/paginacion.js): `recientes` (el defecto) es lo
 * último dado de alta primero y `antiguos`, el orden de alta, que es el de las tablas de los fixtures (`push`
 * agrega al final; los ids son UUID al azar y no sirven para ordenar). No modifica la lista.
 */
export function ordenar(lista, orden = ORDENES.RECIENTES) {
  return orden === ORDENES.ANTIGUOS ? [...lista] : [...lista].reverse();
}

/**
 * Lo mismo para los mensajes, que el backend ordena por fecha y desempata por el orden de alta: `recientes` es la
 * fecha más nueva primero. No modifica la lista.
 */
export function ordenarPorFecha(lista, orden = ORDENES.RECIENTES) {
  const deAlta = lista
    .map((fila, posicion) => ({ fila, posicion }))
    .sort((a, b) => a.fila.fecha.localeCompare(b.fila.fecha) || a.posicion - b.posicion)
    .map(({ fila }) => fila);
  return orden === ORDENES.ANTIGUOS ? deAlta : deAlta.reverse();
}

/** El sobre paginado de un listado vacío. */
export const paginaVacia = (pagina = 1, limite = 10) => paginar([], { pagina, limite });

// Las letras con tilde de `VARIANTES` de src/repositories/texto.js del backend: solo vocales y ñ. Cualquier otro
// signo (una «ç», por ejemplo) no se iguala con su letra base, ni allá ni acá
const LETRA_BASE = {
  á: 'a',
  à: 'a',
  ä: 'a',
  â: 'a',
  é: 'e',
  è: 'e',
  ë: 'e',
  ê: 'e',
  í: 'i',
  ì: 'i',
  ï: 'i',
  î: 'i',
  ó: 'o',
  ò: 'o',
  ö: 'o',
  ô: 'o',
  ú: 'u',
  ù: 'u',
  ü: 'u',
  û: 'u',
  ñ: 'n',
};

/** Normaliza un texto para buscar sin importar mayúsculas ni las tildes de las vocales y la ñ (`contieneTexto` del backend). */
export const normalizar = (texto) =>
  String(texto ?? '')
    .toLowerCase()
    .replace(/[áàäâéèëêíìïîóòöôúùüûñ]/g, (letra) => LETRA_BASE[letra]);

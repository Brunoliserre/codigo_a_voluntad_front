import * as fixtures from './fixtures/index.js';

/**
 * Estado mutable de los mocks: una copia de los fixtures sobre la que escriben los handlers de POST, PATCH y
 * DELETE (así, aceptar una postulación y volver a pedir el listado muestra el cambio), y la sesión simulada.
 *
 * Los fixtures no se tocan nunca. `reiniciarEstado()` vuelve a copiarlos y borra la sesión: lo llaman
 * `server.resetHandlers()` (ver server.js, entre un test y el siguiente) y `reiniciarMocks()` (index.js).
 */

const TABLAS = [
  'provincias',
  'localidadesPorProvincia',
  'habilidades',
  'colectivos',
  'proyectos',
  'colaboradoras',
  'colaboraciones',
  'mensajes',
  'usuarios',
];

/** Las tablas. El objeto es siempre el mismo: `reiniciarEstado()` reemplaza su contenido, no el objeto. */
export const db = {};

/** Sesión simulada: el id del usuario con sesión, o null si la persona navega sin iniciar sesión. */
export const sesion = { usuarioId: null };

/** Contraseñas de las cuentas creadas con POST /api/auth/registro (las de los fixtures usan CLAVE_DE_PRUEBA). */
export const claves = new Map();

export function reiniciarEstado() {
  for (const tabla of TABLAS) db[tabla] = structuredClone(fixtures[tabla]);
  sesion.usuarioId = null;
  claves.clear();
}

reiniciarEstado();

/** Id nuevo para lo que crean los handlers (UUID, como el backend). */
export const nuevoId = () => globalThis.crypto.randomUUID();

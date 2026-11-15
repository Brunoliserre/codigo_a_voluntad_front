import { USUARIO_POR_CLAVE } from './fixtures/index.js';
import { db, sesion } from './estado.js';
import { buscarPorId, fallar, idDe } from './respuestas.js';

/**
 * Sesión simulada. El backend guarda el JWT en una cookie httpOnly y el front se entera de quién es con
 * GET /api/auth/yo. En los mocks no hay cookie: la sesión es una variable del módulo (el usuario actual).
 *
 * Por defecto NO hay sesión (la persona navega como visitante), así que todo endpoint privado responde 401
 * hasta que un test o una vista de /catalogo llame a `entrarComo(...)`. La sesión se borra sola entre un test
 * y el siguiente (`server.resetHandlers()`) y con `reiniciarMocks()`.
 *
 * @example
 *   import { entrarComo, salir } from '../mocks';
 *   entrarComo('colaboradora'); // Ana (COLABORADORA)
 *   entrarComo('colectivo'); // Comedor Alegre (COLECTIVO)
 *   entrarComo('admin');
 *   entrarComo({ rol: 'COLABORADORA', colaboradoraId: ID.colaboradora.camila }); // a medida
 *   salir(); // 401 de nuevo en los privados
 */

/** @typedef {'admin'|'colectivo'|'otroColectivo'|'colaboradora'|'otraColaboradora'} ClaveDeUsuario */

/**
 * Inicia la sesión simulada.
 * @param {ClaveDeUsuario | string | { id?: string, rol?: string, colectivoId?: string, colaboradoraId?: string }} quien
 *   Una clave de USUARIO_POR_CLAVE, el id de un usuario de los fixtures o un usuario a medida (se agrega a la
 *   tabla de usuarios con los campos que falten en null).
 * @returns {object} el usuario con sesión (con la forma de GET /api/auth/yo)
 */
export function entrarComo(quien) {
  if (typeof quien === 'string') {
    const id = USUARIO_POR_CLAVE[quien] ?? quien;
    const usuario = db.usuarios.find((u) => u.id === id);
    if (!usuario) throw new Error(`entrarComo: no hay un usuario "${quien}" en los fixtures`);
    sesion.usuarioId = usuario.id;
    return usuario;
  }
  const usuario = {
    id: quien.id ?? globalThis.crypto.randomUUID(),
    email: quien.email ?? 'usuario.a.medida@mail.com',
    rol: quien.rol,
    colectivoId: quien.colectivoId ?? null,
    colaboradoraId: quien.colaboradoraId ?? null,
  };
  db.usuarios = [...db.usuarios.filter((u) => u.id !== usuario.id), usuario];
  sesion.usuarioId = usuario.id;
  return usuario;
}

/** Cierra la sesión simulada: los endpoints privados vuelven a responder 401. */
export function salir() {
  sesion.usuarioId = null;
}

/** El usuario con sesión, o null (la forma de GET /api/auth/yo). */
export const usuarioActual = () => db.usuarios.find((u) => u.id === sesion.usuarioId) ?? null;

// --- Guards: hacen lo mismo que src/middlewares/autorizacion.js del backend y responden con fallar() ---

/** Cualquier usuario con sesión; sin sesión, 401 (NO_AUTENTICADO). */
export function exigirSesion() {
  const usuario = usuarioActual();
  if (!usuario) fallar('NO_AUTENTICADO');
  return usuario;
}

/** Sesión con alguno de los roles; con otro rol, 403 (SIN_PERMISO). */
export function exigirRol(...roles) {
  const usuario = exigirSesion();
  if (!roles.includes(usuario.rol)) fallar('SIN_PERMISO');
  return usuario;
}

/** La colaboradora de la URL (`/colaboradoras/:id/...`) es la que tiene la sesión. */
export function exigirColaboradora(id) {
  const usuario = exigirSesion();
  if (usuario.colaboradoraId !== id) fallar('SIN_PERMISO');
  return usuario;
}

/** El colectivo de la URL (`/colectivos/:id`) es el que tiene la sesión. */
export function exigirColectivo(id) {
  const usuario = exigirSesion();
  if (usuario.colectivoId !== id) fallar('SIN_PERMISO');
  return usuario;
}

/**
 * El proyecto de la URL es del colectivo con sesión. Mismo orden que el backend (`esDuenoDelProyecto`): 401, 400
 * si el id está mal formado, 404 y recién después 403. Recibe el id tal cual vino en la URL: la sesión se exige
 * antes de validarlo, así que sin sesión un id mal formado responde 401 y no 400.
 * @param {string} idCrudo el `:id` de la ruta, sin validar
 * @returns {{ usuario: object, proyecto: object }}
 */
export function exigirDuenoDelProyecto(idCrudo) {
  const usuario = exigirSesion();
  const proyecto = buscarPorId(db.proyectos, idDe(idCrudo), 'el proyecto');
  if (proyecto.colectivoId !== usuario.colectivoId) fallar('SIN_PERMISO');
  return { usuario, proyecto };
}

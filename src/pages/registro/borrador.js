/**
 * Borrador del registro en sessionStorage (ficha de login y registro): se guarda en cada cambio y se repone al volver
 * o al recargar, así un «atrás» o un F5 no pierden lo escrito. La contraseña NO se guarda (propuesta de la ficha):
 * al recargar hay que escribirla de nuevo. Se borra al crear la cuenta.
 *
 * sessionStorage puede no estar disponible (modo privado, iframes): si falla, el registro sigue igual, sin borrador.
 *
 * Mi perfil y Mi organización usan el mismo borrador con otro `ambito` (`mi-cuenta:<id>`): lo escrito vuelve después
 * de una sesión vencida (D9).
 */

const clave = (rol, ambito) => `codigo-a-voluntad:${ambito}:${rol}`;

export function leerBorrador(rol, ambito = 'registro') {
  try {
    const guardado = globalThis.sessionStorage?.getItem(clave(rol, ambito));
    return guardado ? JSON.parse(guardado) : {};
  } catch {
    return {};
  }
}

export function guardarBorrador(rol, valores, ambito = 'registro') {
  try {
    // eslint-disable-next-line no-unused-vars
    const { password, ...sinClave } = valores;
    globalThis.sessionStorage?.setItem(clave(rol, ambito), JSON.stringify(sinClave));
  } catch {
    // Sin almacenamiento no hay borrador: no es un error para la persona
  }
}

export function borrarBorrador(rol, ambito = 'registro') {
  try {
    globalThis.sessionStorage?.removeItem(clave(rol, ambito));
  } catch {
    // Igual que arriba
  }
}

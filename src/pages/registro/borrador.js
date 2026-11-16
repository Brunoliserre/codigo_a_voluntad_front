/**
 * Borrador del registro en sessionStorage (ficha de login y registro): se guarda en cada cambio y se repone al volver
 * o al recargar, así un «atrás» o un F5 no pierden lo escrito. La contraseña NO se guarda (propuesta de la ficha):
 * al recargar hay que escribirla de nuevo. Se borra al crear la cuenta.
 *
 * sessionStorage puede no estar disponible (modo privado, iframes): si falla, el registro sigue igual, sin borrador.
 */

const clave = (rol) => `codigo-a-voluntad:registro:${rol}`;

export function leerBorrador(rol) {
  try {
    const guardado = globalThis.sessionStorage?.getItem(clave(rol));
    return guardado ? JSON.parse(guardado) : {};
  } catch {
    return {};
  }
}

export function guardarBorrador(rol, valores) {
  try {
    // eslint-disable-next-line no-unused-vars
    const { password, ...sinClave } = valores;
    globalThis.sessionStorage?.setItem(clave(rol), JSON.stringify(sinClave));
  } catch {
    // Sin almacenamiento no hay borrador: no es un error para la persona
  }
}

export function borrarBorrador(rol) {
  try {
    globalThis.sessionStorage?.removeItem(clave(rol));
  } catch {
    // Igual que arriba
  }
}

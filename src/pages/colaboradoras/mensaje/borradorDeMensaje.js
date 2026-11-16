/**
 * El borrador del mensaje (D9, ficha bruno-enviar-mensaje.md): lo escrito queda en sessionStorage mientras se escribe,
 * así sobrevive a una sesión vencida (login y vuelta a esta pantalla) o a salir y volver. Vive solo en esa pestaña y
 * se borra al enviar o al descartar. Hay uno por colectivo y por destinataria. Mismo criterio que el borrador del alta
 * (src/pages/mis-proyectos/alta/borrador.js): todo con try/catch, porque sessionStorage puede no estar.
 */

export const claveDeBorrador = (colectivoId, colaboradoraId) =>
  `borrador-mensaje:${colectivoId ?? 'sin-colectivo'}:${colaboradoraId}`;

const texto = (valor) => (typeof valor === 'string' ? valor : '');

/** El borrador guardado ({ proyectoId, perfilId, contenido }), o null si no hay o no se puede leer. */
export function leerBorrador(clave) {
  try {
    const guardado = JSON.parse(window.sessionStorage.getItem(clave) ?? 'null');
    if (!guardado || typeof guardado !== 'object') return null;
    return {
      proyectoId: texto(guardado.proyectoId),
      perfilId: texto(guardado.perfilId),
      contenido: texto(guardado.contenido),
    };
  } catch {
    return null;
  }
}

export function guardarBorrador(clave, { proyectoId, perfilId, contenido }) {
  try {
    // Sin nada escrito no hace falta guardar: el próximo ingreso arranca limpio
    if (!contenido) window.sessionStorage.removeItem(clave);
    else window.sessionStorage.setItem(clave, JSON.stringify({ proyectoId, perfilId, contenido }));
  } catch {
    // Sin sessionStorage no hay borrador, y la pantalla sigue funcionando
  }
}

export function borrarBorrador(clave) {
  try {
    window.sessionStorage.removeItem(clave);
  } catch {
    // Ídem
  }
}

import { CodigoDeError, FRASES } from '../../../lib/errores.js';

/**
 * El aviso que se muestra cuando falla el envío (ficha bruno-enviar-mensaje.md, «Estados»). Cada aviso es
 * `{ titulo, detalle?, accion? }`, como los de la edición de proyecto (avisosDeEdicion.js); `detalle` es una lista de
 * párrafos y `accion` dice qué botones lleva:
 *
 * - `'reintentar'` «Reintentar»: vuelve a enviar lo mismo. Para un error del servidor, que no depende de lo escrito.
 * - `'corte'`      «Enviar de nuevo» y «Volver al perfil»: no llegó respuesta y no se sabe si el mensaje llegó.
 *
 * Sin respuesta: el cliente (src/api/cliente.js) no distingue «sin conexión» de «se cortó después de mandar», y en un
 * envío las dos pueden haber dejado el mensaje guardado. Por eso las dos van con el aviso del corte, que no afirma
 * nada (lineamientos 4), y no con el de la red, que invitaría a reintentar sin avisar que puede llegar dos veces.
 *
 * Los errores con campos (400 con `errores[]`) no llegan acá: los marca la pantalla junto a cada campo.
 *
 * @param {import('../../../api/cliente.js').ErrorDeApi} error
 * @param {string} nombre el nombre visible de la destinataria
 */
export function avisoDeEnvio(error, nombre) {
  if (error?.sinRespuesta) {
    return {
      titulo: 'No sabemos si el mensaje llegó.',
      detalle: [
        'Todavía no hay una lista de mensajes enviados para comprobarlo: si lo volvés a enviar, puede recibirlo dos veces.',
      ],
      accion: 'corte',
    };
  }
  if (error?.status === 403) {
    return { titulo: FRASES.SIN_PERMISO, detalle: ['Elegí uno de tus proyectos.'] };
  }
  if (error?.codigo === CodigoDeError.SIN_MEDIOS_DE_CONTACTO) {
    // La frase de FRASES_POR_CODIGO le habla a quien edita su perfil, no a quien escribe
    return {
      titulo: `No pudimos enviar el mensaje por un problema en el perfil de ${nombre}. El mensaje no se envió.`,
    };
  }
  if (error?.status >= 500) {
    return {
      titulo: 'No pudimos enviar el mensaje',
      detalle: [error.frase ?? FRASES.INESPERADO, 'Lo que escribiste sigue acá.'],
      accion: 'reintentar',
    };
  }
  // 404, 409, 422 y el resto: la frase del código (o la genérica del estado, si viene sin código)
  return { titulo: error?.frase ?? FRASES.INESPERADO };
}

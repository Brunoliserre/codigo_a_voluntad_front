import { FRASES, FRASES_POR_CODIGO } from '../../lib/errores.js';
import { campoDelError } from '../registro/pedido.js';
import { AVISO_SIN_UBICACION_AL_EDITAR, DATO_RECHAZADO } from '../registro/textos.js';

/**
 * Qué hacer con un error al guardar Mi perfil o Mi organización (fichas, sección 5). Devuelve una de estas formas:
 *
 * - `{ tipo: 'campo', campo, mensaje }`  el error va junto a un campo: un 400 que nombra uno (`DATO_RECHAZADO`, igual
 *                                         que en el registro) o, en el colectivo, Geo sin datos (503) en la ubicación.
 * - `{ tipo: 'aviso', titulo, detalle?, accion? }`  un Banner arriba del formulario. `accion` dice qué botones lleva:
 *   `'reintentar'` «Reintentar» (vuelve a guardar lo mismo) y `'corte'` «Guardar cambios» y «Volver a cargar…».
 * - `{ tipo: 'nada' }`  un 401: lo resuelve la sesión (src/sesion/SesionProvider.jsx), que lleva a /sesion-vencida;
 *                       lo escrito queda en el borrador (D9).
 *
 * @param {import('../../api/cliente.js').ErrorDeApi} error
 * @param {'colaboradora' | 'colectivo'} base El prefijo con que el registro nombra los campos del perfil.
 */
export function avisoDelError(error, base) {
  if (error?.status === 401) return { tipo: 'nada' };
  if (error?.sinRespuesta) return avisoDeCorte();
  if (error?.status === 400) {
    const campo = campoDelError(error.cuerpo, base);
    if (campo) return { tipo: 'campo', campo, mensaje: DATO_RECHAZADO };
  }
  if (base === 'colectivo' && error?.status === 503) {
    return { tipo: 'campo', campo: 'localidadId', mensaje: AVISO_SIN_UBICACION_AL_EDITAR };
  }
  if (error?.status === 403) return { tipo: 'aviso', titulo: FRASES.SIN_PERMISO };
  if (error?.status === 422) return avisoDeReglas(error.codigo);
  return avisoDeServidor(error?.frase ?? FRASES.INESPERADO);
}

/**
 * Un 422 que se escapó (el front valida lo mismo antes de enviar): la frase de su código o, sin código, la general de
 * la ficha (propuesta).
 */
export const avisoDeReglas = (codigo) => ({
  tipo: 'aviso',
  titulo:
    FRASES_POR_CODIGO[codigo] ??
    'No pudimos guardar los cambios. Revisá el alias o el nombre, los medios de contacto y las preferencias de avisos.',
});

/** Sin respuesta al guardar: no se sabe si se guardó, así que no se afirma nada (lineamientos 4). */
export const avisoDeCorte = () => ({
  tipo: 'aviso',
  titulo: FRASES.CORTE_AL_ENVIAR,
  detalle: ['Tus cambios siguen acá.'],
  accion: 'corte',
});

/** Un error del servidor: no se guardó, lo escrito sigue y se puede volver a intentar. */
export const avisoDeServidor = (frase) => ({
  tipo: 'aviso',
  titulo: 'No pudimos guardar los cambios',
  detalle: [frase, 'Tus cambios siguen acá.'],
  accion: 'reintentar',
});

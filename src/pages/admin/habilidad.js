import { z } from 'zod';
import { CodigoDeError, FRASES } from '../../lib/errores.js';
import { avisoDeCorte, avisoSimple } from '../mis-proyectos/edicion/avisosDeEdicion.js';

/**
 * El alta de una habilidad (N-404): validación, mensajes y qué hacer con cada error de POST /habilidades. Funciones
 * puras, sin React.
 *
 * Las reglas son las del backend (`crearHabilidadSchema`, src/schemas/habilidad.schema.js): título y descripción
 * obligatorios, se recortan y no pueden quedar vacíos; no tienen largo máximo. El código no se manda: lo arma el
 * backend con el título en minúsculas y los espacios como guion bajo, y si ya existe responde 409.
 */

export const MENSAJES = Object.freeze({
  titulo: 'Escribí el nombre de la habilidad. Por ejemplo, «Testing con Cypress».',
  descripcion: 'Escribí qué abarca la habilidad, en una o dos oraciones.',
  duplicada:
    'Ya hay una habilidad con ese nombre. Buscala en el listado de abajo o usá otro nombre.',
});

/** Los campos del formulario, con el mismo nombre que en la API. */
export const CAMPOS = Object.freeze(['titulo', 'descripcion']);

export const VALORES_INICIALES = Object.freeze({ titulo: '', descripcion: '' });

export const esquemaDeHabilidad = z.object({
  titulo: z.string().trim().min(1, MENSAJES.titulo),
  descripcion: z.string().trim().min(1, MENSAJES.descripcion),
});

/** El cuerpo de POST /habilidades: los dos textos recortados, nada más (el schema del backend es estricto). */
export const aHabilidadNueva = ({ titulo, descripcion }) => ({
  titulo: titulo.trim(),
  descripcion: descripcion.trim(),
});

/** Un error del servidor sin campos (un 5xx): no se guardó, lo escrito sigue y se puede volver a intentar. */
export const avisoDeServidorDeHabilidad = (frase) => ({
  titulo: 'No pudimos agregar la habilidad.',
  detalle: [frase, 'Lo que escribiste sigue acá.'],
  accion: 'reintentar',
});

/**
 * Qué pasó al dar de alta y cómo se cuenta. Los avisos son `{ titulo, detalle?, accion? }`, como los de la edición
 * de un proyecto (avisosDeEdicion.js).
 *
 *   { tipo: 'campos', campos: [{ campo: 'titulo', mensaje }] }   409 HABILIDAD_DUPLICADA, o 400 con `errores[]`
 *   { tipo: 'aviso', aviso }                                      todo lo demás
 */
export function clasificarErrorDeHabilidad(error) {
  if (error?.sinRespuesta) return { tipo: 'aviso', aviso: avisoDeCorte() };
  const frase = error?.frase ?? FRASES.INESPERADO;

  if (error?.status === 409) {
    return { tipo: 'campos', campos: [{ campo: 'titulo', mensaje: MENSAJES.duplicada }] };
  }
  if (error?.status === 401 || error?.status === 403) {
    return { tipo: 'aviso', aviso: avisoSimple(frase) };
  }
  if (error?.status === 400 && error?.codigo === CodigoDeError.DATOS_INVALIDOS) {
    const errores = Array.isArray(error.cuerpo?.errores) ? error.cuerpo.errores : [];
    const campos = [];
    for (const { campo } of errores) {
      const delFormulario = String(campo).split('.')[0];
      if (CAMPOS.includes(delFormulario) && !campos.some((c) => c.campo === delFormulario)) {
        campos.push({ campo: delFormulario, mensaje: MENSAJES[delFormulario] });
      }
    }
    return campos.length > 0
      ? { tipo: 'campos', campos }
      : { tipo: 'aviso', aviso: avisoSimple(frase) };
  }
  return { tipo: 'aviso', aviso: avisoDeServidorDeHabilidad(frase) };
}

/** Las habilidades en orden alfabético por título, para encontrarlas a ojo. No cambia la lista recibida. */
export const ordenarHabilidades = (habilidades = []) =>
  [...habilidades].sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));

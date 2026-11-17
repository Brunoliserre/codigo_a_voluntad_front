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

/** Qué salida lleva un aviso (lineamientos 5.2: todo error dice cómo seguir). FormularioDeHabilidad dibuja cada una. */
export const AccionDeAviso = Object.freeze({
  /** «Reintentar»: vuelve a mandar lo mismo. */
  REINTENTAR: 'reintentar',
  /** «Ingresar de nuevo»: a /ingresar con la vuelta a la sección de habilidades. */
  INGRESAR: 'ingresar',
  /** «Ir al inicio». */
  INICIO: 'inicio',
});

/** Un error del servidor sin campos (un 5xx): no se guardó, lo escrito sigue y se puede volver a intentar. */
export const avisoDeServidorDeHabilidad = (frase) => ({
  titulo: 'No pudimos agregar la habilidad',
  detalle: [frase, 'Lo que escribiste sigue acá.'],
  accion: AccionDeAviso.REINTENTAR,
});

/**
 * Sin respuesta al enviar: no se sabe si se guardó (lineamientos 4), pero lo escrito sigue y se puede volver a mandar.
 * Si la habilidad ya se había guardado, el reintento termina en el 409 y el error va junto al nombre.
 */
export const avisoDeCorteDeHabilidad = () => ({
  ...avisoDeCorte(),
  accion: AccionDeAviso.REINTENTAR,
});

/** Un 400 sin campos del formulario que marcar: la frase del error, con la salida de volver a intentar. */
export const avisoDeDatosDeHabilidad = (frase) => ({
  ...avisoSimple(frase),
  accion: AccionDeAviso.REINTENTAR,
});

/**
 * Un 401: la sesión venció y la habilidad no se agregó. Ingresar lleva a otra pantalla y el formulario no guarda un
 * borrador, así que se avisa que lo escrito se pierde.
 */
export const avisoDeSesionVencidaDeHabilidad = () => ({
  titulo: FRASES.SESION_VENCIDA,
  detalle: [
    'La habilidad no se agregó. Al ingresar volvés a esta sección, pero lo que escribiste no se guarda: vas a tener que escribirlo de nuevo.',
  ],
  accion: AccionDeAviso.INGRESAR,
});

/** Un 403: la cuenta ya no es de administración. La habilidad no se agregó. */
export const avisoSinPermisoDeHabilidad = () => ({
  titulo: FRASES.SIN_PERMISO,
  detalle: ['La habilidad no se agregó.'],
  accion: AccionDeAviso.INICIO,
});

/** Si dos altas mandan los mismos textos (ya recortados). */
export const mismaHabilidad = (una, otra) =>
  Boolean(una && otra) && una.titulo === otra.titulo && una.descripcion === otra.descripcion;

/**
 * Qué pasó al dar de alta y cómo se cuenta. Los avisos son `{ titulo, detalle?, accion? }`, como los de la edición
 * de un proyecto (avisosDeEdicion.js); `accion` es una de AccionDeAviso.
 *
 *   { tipo: 'campos', campos: [{ campo: 'titulo', mensaje }] }   409 HABILIDAD_DUPLICADA, o 400 con `errores[]`
 *   { tipo: 'aviso', aviso }                                      todo lo demás
 */
export function clasificarErrorDeHabilidad(error) {
  if (error?.sinRespuesta) return { tipo: 'aviso', aviso: avisoDeCorteDeHabilidad() };
  const frase = error?.frase ?? FRASES.INESPERADO;

  if (error?.status === 409) {
    return { tipo: 'campos', campos: [{ campo: 'titulo', mensaje: MENSAJES.duplicada }] };
  }
  if (error?.status === 401) return { tipo: 'aviso', aviso: avisoDeSesionVencidaDeHabilidad() };
  if (error?.status === 403) return { tipo: 'aviso', aviso: avisoSinPermisoDeHabilidad() };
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
      : { tipo: 'aviso', aviso: avisoDeDatosDeHabilidad(frase) };
  }
  return { tipo: 'aviso', aviso: avisoDeServidorDeHabilidad(frase) };
}

/** Las habilidades en orden alfabético por título, para encontrarlas a ojo. No cambia la lista recibida. */
export const ordenarHabilidades = (habilidades = []) =>
  [...habilidades].sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));

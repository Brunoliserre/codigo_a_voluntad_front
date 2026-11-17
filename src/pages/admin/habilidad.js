import { z } from 'zod';
import { CodigoDeError, FRASES } from '../../lib/errores.js';
import { avisoDeCorte, avisoSimple } from '../mis-proyectos/edicion/avisosDeEdicion.js';

/**
 * El alta de una habilidad y el cambio de su nombre (N-404, decisiones 68 y 91): validación, mensajes y qué hacer con
 * cada error de POST /habilidades y de PATCH /habilidades/:id. Funciones puras, sin React.
 *
 * Las reglas son las del backend (`crearHabilidadSchema` y `actualizarHabilidadSchema`, src/schemas/habilidad.schema.js):
 * título y descripción obligatorios, se recortan y no pueden quedar vacíos; el título va hasta 100 caracteres y la
 * descripción no tiene largo máximo. El código no se manda: lo arma el backend en el alta con el título en minúsculas
 * y los espacios como guion bajo, y no cambia al cambiar el nombre. Si el título así normalizado ya es el código o el
 * título de otra habilidad, responde 409.
 */

/** El largo máximo del título (`LARGO_MAXIMO_TITULO` del backend). */
export const LARGO_MAXIMO_DEL_NOMBRE = 100;

export const MENSAJES = Object.freeze({
  titulo: 'Escribí el nombre de la habilidad. Por ejemplo, «Testing con Cypress».',
  tituloLargo: `El nombre puede tener hasta ${LARGO_MAXIMO_DEL_NOMBRE} caracteres. Acortalo.`,
  descripcion: 'Escribí qué abarca la habilidad, en una o dos oraciones.',
  // El backend también compara con el código, que no cambia al renombrar: el nombre que una habilidad tuvo al darse
  // de alta sigue tomado aunque ya no se vea en el listado
  duplicada:
    'Ya hay una habilidad con ese nombre, o con uno que tuvo antes (sin contar mayúsculas ni espacios). Buscala en el listado de abajo o usá otro nombre.',
  duplicadaAlRenombrar:
    'Ya hay otra habilidad con ese nombre, o con uno que tuvo antes (sin contar mayúsculas ni espacios). Usá otro.',
  mismoNombre: 'Es el nombre que ya tiene. Escribí otro o tocá «Cancelar».',
  /** La descripción del diálogo del alta: qué se puede hacer después (decisiones 68 y 91). */
  despuesDelAlta:
    'Después se le puede cambiar el nombre, pero lo que abarca no se edita y no se puede borrar desde la app.',
});

/** Los campos del formulario, con el mismo nombre que en la API. */
export const CAMPOS = Object.freeze(['titulo', 'descripcion']);

export const VALORES_INICIALES = Object.freeze({ titulo: '', descripcion: '' });

const nombre = () =>
  z.string().trim().min(1, MENSAJES.titulo).max(LARGO_MAXIMO_DEL_NOMBRE, MENSAJES.tituloLargo);

export const esquemaDeHabilidad = z.object({
  titulo: nombre(),
  descripcion: z.string().trim().min(1, MENSAJES.descripcion),
});

/** El formulario de cambio de nombre: el mismo campo que el alta. */
export const esquemaDeNombre = z.object({ titulo: nombre() });

/**
 * Si el nombre nuevo (ya recortado) es el que la habilidad ya tiene: mandarlo no cambia nada, así que no se pide.
 * Otras mayúsculas o espacios internos sí son un cambio, y el backend lo acepta porque es su propio título.
 */
export const esMismoNombre = (nuevo, actual) => nuevo === actual.trim();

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

/** Qué salida lleva un aviso del cambio de nombre, además de las del alta. */
export const AccionDeAvisoDeNombre = Object.freeze({
  ...AccionDeAviso,
  /** «Actualizar la lista»: cierra el formulario y vuelve a pedir las habilidades (un 404: ya no está). */
  ACTUALIZAR: 'actualizar',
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
    const campos = camposDelError(error, CAMPOS);
    return campos.length > 0
      ? { tipo: 'campos', campos }
      : { tipo: 'aviso', aviso: avisoDeDatosDeHabilidad(frase) };
  }
  return { tipo: 'aviso', aviso: avisoDeServidorDeHabilidad(frase) };
}

/**
 * Los campos del formulario que marca un 400 con `errores[]`, uno por campo, con el mensaje de la pantalla. El del
 * nombre dice cuál de las dos reglas falló (vacío o largo), según el mensaje del backend.
 */
function camposDelError(error, delFormulario) {
  const errores = Array.isArray(error.cuerpo?.errores) ? error.cuerpo.errores : [];
  const campos = [];
  for (const { campo, mensaje } of errores) {
    const nombreDelCampo = String(campo).split('.')[0];
    if (delFormulario.includes(nombreDelCampo) && !campos.some((c) => c.campo === nombreDelCampo)) {
      const largo = nombreDelCampo === 'titulo' && /como máximo/.test(String(mensaje));
      campos.push({
        campo: nombreDelCampo,
        mensaje: largo ? MENSAJES.tituloLargo : MENSAJES[nombreDelCampo],
      });
    }
  }
  return campos;
}

// ---------- Cambio de nombre (decisión 91) ----------

/** El cuerpo de PATCH /habilidades/:id: solo el título, recortado (el schema del backend es estricto). */
export const aNombreNuevo = ({ titulo }) => ({ titulo: titulo.trim() });

/** Un 5xx al cambiar el nombre: no se cambió, lo escrito sigue y se puede volver a intentar. */
export const avisoDeServidorDeNombre = (frase) => ({
  titulo: 'No pudimos cambiar el nombre',
  detalle: [frase, 'Lo que escribiste sigue acá.'],
  accion: AccionDeAvisoDeNombre.REINTENTAR,
});

/** Un 401 al cambiar el nombre: no se cambió y lo escrito se pierde al ir a ingresar. */
export const avisoDeSesionVencidaDeNombre = () => ({
  titulo: FRASES.SESION_VENCIDA,
  detalle: [
    'El nombre no se cambió. Al ingresar volvés a esta sección, pero lo que escribiste no se guarda: vas a tener que escribirlo de nuevo.',
  ],
  accion: AccionDeAvisoDeNombre.INGRESAR,
});

/** Un 403 al cambiar el nombre: la cuenta ya no es de administración. */
export const avisoSinPermisoDeNombre = () => ({
  titulo: FRASES.SIN_PERMISO,
  detalle: ['El nombre no se cambió.'],
  accion: AccionDeAvisoDeNombre.INICIO,
});

/** Un 404 al cambiar el nombre: la habilidad ya no está (la API no la borra, pero la base sí puede cambiar). */
export const avisoDeHabilidadInexistente = () => ({
  titulo: 'Esa habilidad ya no está',
  detalle: ['No se cambió nada. Actualizá la lista para ver las habilidades como están ahora.'],
  accion: AccionDeAvisoDeNombre.ACTUALIZAR,
});

/**
 * Qué pasó al cambiar el nombre y cómo se cuenta, como clasificarErrorDeHabilidad:
 *
 *   { tipo: 'campos', campos: [{ campo: 'titulo', mensaje }] }   409 HABILIDAD_DUPLICADA, o 400 con `errores[]`
 *   { tipo: 'aviso', aviso }                                      todo lo demás (corte, 401, 403, 404, 400 sin
 *                                                                 campos, 5xx)
 */
export function clasificarErrorDeNombre(error) {
  if (error?.sinRespuesta) return { tipo: 'aviso', aviso: avisoDeCorteDeHabilidad() };
  const frase = error?.frase ?? FRASES.INESPERADO;

  if (error?.status === 409) {
    return {
      tipo: 'campos',
      campos: [{ campo: 'titulo', mensaje: MENSAJES.duplicadaAlRenombrar }],
    };
  }
  if (error?.status === 401) return { tipo: 'aviso', aviso: avisoDeSesionVencidaDeNombre() };
  if (error?.status === 403) return { tipo: 'aviso', aviso: avisoSinPermisoDeNombre() };
  if (error?.status === 404) return { tipo: 'aviso', aviso: avisoDeHabilidadInexistente() };
  if (error?.status === 400 && error?.codigo === CodigoDeError.DATOS_INVALIDOS) {
    const campos = camposDelError(error, ['titulo']);
    return campos.length > 0
      ? { tipo: 'campos', campos }
      : { tipo: 'aviso', aviso: avisoDeDatosDeHabilidad(frase) };
  }
  return { tipo: 'aviso', aviso: avisoDeServidorDeNombre(frase) };
}

/** Las habilidades en orden alfabético por título, para encontrarlas a ojo. No cambia la lista recibida. */
export const ordenarHabilidades = (habilidades = []) =>
  [...habilidades].sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));

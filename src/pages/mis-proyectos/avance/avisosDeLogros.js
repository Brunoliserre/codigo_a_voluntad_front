import { CodigoDeError, FRASES } from '../../../lib/errores.js';
import { avisoDeConflicto, avisoDeCorte, avisoSimple } from '../edicion/avisosDeEdicion.js';
import { MENSAJES } from './avance.js';

/**
 * Qué pasó al cargar, corregir o borrar un logro, o al finalizar el proyecto, y cómo se cuenta (ficha bruno-logros.md,
 * estados). Funciones puras sobre el `ErrorDeApi` de src/api/cliente.js. Los avisos son `{ titulo, detalle?, accion? }`,
 * igual que los de la edición (avisosDeEdicion.js): `detalle` es una lista de párrafos y `accion` es `'recargar'`
 * («Volver a cargar») o `'reintentar'` («Reintentar»).
 *
 *   clasificarErrorDeLogro(error)
 *     { tipo: 'campos', campos: [{ campo: 'porcentaje', mensaje }] }   400 DATOS_INVALIDOS con `errores[]`
 *     { tipo: 'aviso', aviso }                                          todo lo demás
 */

export const FRASES_DE_LOGROS = Object.freeze({
  logroNoExiste: 'Este logro ya no existe. Volvé a cargar la página.',
  // propuesta de la ficha: el proyecto se finalizó pero el cierre de las postulaciones quedó a medias (409
  // COLABORACION_MODIFICADA); la frase del código no dice qué hacer
  cierreIncompleto:
    'El proyecto quedó finalizado, pero no pudimos cerrar todas sus postulaciones. Volvé a finalizarlo para completar el cierre.',
});

/** Un error del servidor sin campos (un 5xx): no se guardó, lo escrito sigue y se puede volver a intentar. */
export const avisoDeServidorDeLogro = (frase) => ({
  titulo: 'No pudimos guardar el logro.',
  detalle: [frase, 'Lo que escribiste sigue acá.'],
  accion: 'reintentar',
});

// Los campos de un logro en la API y en el formulario: el porcentaje se llama distinto
const CAMPOS_DE_LA_API = {
  descripcion: 'descripcion',
  porcentajeConcrecion: 'porcentaje',
  fecha: 'fecha',
};

export function clasificarErrorDeLogro(error) {
  if (error?.sinRespuesta) return { tipo: 'aviso', aviso: avisoDeCorte() };

  const aviso = (contenido) => ({ tipo: 'aviso', aviso: contenido });
  const frase = error?.frase ?? FRASES.INESPERADO;

  if (error?.status === 409) return aviso(avisoDeConflicto(frase));
  if (error?.status === 403) return aviso(avisoSimple(frase));
  if (error?.status === 404) {
    return aviso({ titulo: FRASES_DE_LOGROS.logroNoExiste, accion: 'recargar' });
  }

  if (error?.status === 400 && error?.codigo === CodigoDeError.DATOS_INVALIDOS) {
    const errores = Array.isArray(error.cuerpo?.errores) ? error.cuerpo.errores : [];
    const campos = [];
    for (const { campo } of errores) {
      const delFormulario = CAMPOS_DE_LA_API[String(campo).split('.')[0]];
      if (delFormulario && !campos.some((existente) => existente.campo === delFormulario)) {
        campos.push({ campo: delFormulario, mensaje: MENSAJES[delFormulario] });
      }
    }
    return campos.length > 0 ? { tipo: 'campos', campos } : aviso(avisoSimple(frase));
  }

  return aviso(avisoDeServidorDeLogro(frase));
}

/**
 * Lo que dice el diálogo de finalizar cuando falla, como texto (va dentro del diálogo, con `role="alert"`). El 409
 * COLABORACION_MODIFICADA es el cierre a medias: el proyecto ya quedó finalizado y volver a finalizarlo completa el cierre.
 * `repetir` dice si el botón pasa a «Finalizar de nuevo».
 */
export function errorAlFinalizar(error) {
  if (error?.status === 409 && error?.codigo === CodigoDeError.COLABORACION_MODIFICADA) {
    return { frase: FRASES_DE_LOGROS.cierreIncompleto, repetir: true };
  }
  return { frase: error?.frase ?? FRASES.INESPERADO, repetir: false };
}

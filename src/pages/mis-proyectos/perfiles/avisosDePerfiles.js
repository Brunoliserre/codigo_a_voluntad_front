import { CodigoDeError, FRASES } from '../../../lib/errores.js';
import { campoDelFormulario, mensajeDeCampo } from '../alta/erroresDelAlta.js';
import { avisoDeConflicto, avisoDeCorte, avisoSimple } from '../edicion/avisosDeEdicion.js';

/**
 * Qué pasó al guardar un perfil o la búsqueda y cómo se cuenta (ficha bruno-perfiles-y-cupo.md, estados). Funciones puras
 * sobre el `ErrorDeApi` de src/api/cliente.js. Los avisos son `{ titulo, detalle?, accion? }`, igual que los de la edición
 * (avisosDeEdicion.js): `detalle` es una lista de párrafos y `accion` es `'recargar'` («Volver a cargar») o
 * `'reintentar'` («Reintentar»).
 *
 *   clasificarErrorDePerfil(error)
 *     { tipo: 'campos', campos: [{ campo: 'cupo', mensaje }] }   400 DATOS_INVALIDOS con `errores[]`
 *     { tipo: 'aviso', aviso }                                    todo lo demás
 */

export const FRASES_DE_PERFILES = Object.freeze({
  // propuesta de la ficha: dice cómo bajar el cupo cuando ya hay gente aceptada
  cupoMenor: 'Para bajarlo, primero desasociá a alguien en Equipo y contactos.',
  perfilNoExiste: 'Este perfil ya no existe. Volvé a cargar la página.',
  habilidadInexistente: 'Una de las habilidades elegidas ya no existe. Volvé a elegirlas.',
});

/** Un error del servidor sin campos (un 5xx): no se guardó, lo escrito sigue y se puede volver a intentar. */
export const avisoDeServidorDePerfil = (frase) => ({
  titulo: 'No pudimos guardar el cambio.',
  detalle: [frase, 'Lo que escribiste sigue acá.'],
  accion: 'reintentar',
});

// Los campos de un perfil en la API (`descripcion`, `compromiso.cantidad`…) son los del formulario de un solo perfil,
// que no lleva prefijo: se pasa por el mapeo del alta, que sí lo lleva, y se le saca
const delFormulario = (campoDeLaApi) =>
  campoDelFormulario(`perfiles.0.${campoDeLaApi}`).replace(/^perfiles\.0\./, '');

export function clasificarErrorDePerfil(error) {
  if (error?.sinRespuesta) return { tipo: 'aviso', aviso: avisoDeCorte() };

  const aviso = (contenido) => ({ tipo: 'aviso', aviso: contenido });
  const frase = error?.frase ?? FRASES.INESPERADO;

  if (error?.status === 409) {
    if (error.codigo === CodigoDeError.CUPO_MENOR_QUE_ACEPTADAS) {
      return aviso({ titulo: frase, detalle: [FRASES_DE_PERFILES.cupoMenor] });
    }
    // Quitar un perfil con colaboraciones no se arregla recargando: la frase ya dice qué pasa
    if (error.codigo === CodigoDeError.PERFIL_CON_COLABORACIONES) return aviso(avisoSimple(frase));
    // Finalizado, cambiado por otro pedido o cualquier 409 sin código: hay que revisar cómo quedó
    return aviso(avisoDeConflicto(frase));
  }
  if (error?.status === 422) return aviso(avisoSimple(frase));
  if (error?.status === 403) return aviso(avisoSimple(frase));
  if (error?.status === 404) {
    return aviso({ titulo: FRASES_DE_PERFILES.perfilNoExiste, accion: 'recargar' });
  }

  if (error?.status === 400 && error?.codigo === CodigoDeError.DATOS_INVALIDOS) {
    const errores = Array.isArray(error.cuerpo?.errores) ? error.cuerpo.errores : [];
    const campos = [];
    for (const { campo } of errores) {
      if (typeof campo !== 'string') continue;
      const nombre = delFormulario(campo);
      if (!campos.some((existente) => existente.campo === nombre)) {
        campos.push({ campo: nombre, mensaje: mensajeDeCampo(`perfiles.0.${nombre}`) });
      }
    }
    // Una habilidad que ya no existe da DATOS_INVALIDOS sin `errores[]` (habilidadService.obtenerPorIds)
    if (campos.length > 0) return { tipo: 'campos', campos };
    return aviso(avisoSimple(FRASES_DE_PERFILES.habilidadInexistente));
  }

  return aviso(avisoDeServidorDePerfil(frase));
}

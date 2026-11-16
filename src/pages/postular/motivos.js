// Qué se le dice a la persona cuando no puede postularse (N-204). Dos casos:
//
//   motivoDeBloqueo(proyecto, perfil)   ANTES de enviar: el proyecto o el perfil ya no reciben postulaciones. Sale de
//                                       los datos que ya tiene la pantalla (useProyecto). Sin botón: se dice por qué.
//   salidaDeError(error, contexto)      DESPUÉS de enviar: el backend respondió con un error (un 409, por ejemplo). El
//                                       texto es `error.frase` (src/lib/errores.js); acá solo se elige el título, si
//                                       se puede volver a intentar y a dónde ofrecer ir.
//
// Contrato (backend origin/main 39b0251, `postular` de colaboracion.service.js). El orden de las comprobaciones es
// este: proyecto o colaboradora inexistentes (422 REFERENCIA_INEXISTENTE), proyecto finalizado (409
// PROYECTO_FINALIZADO), búsqueda cerrada (409 BUSQUEDA_CERRADA: pausado, cancelado, cerrada o vencida), habilidades
// que no cubren el perfil (422 HABILIDAD_INCOMPATIBLE), rechazo o baja anteriores en el proyecto (409
// POSTULACION_RECHAZADA, POSTULACION_DADA_DE_BAJA) y una postulación en curso al mismo perfil (409
// POSTULACION_EN_CURSO).
//
// El cupo NO lo comprueba el backend al postular: una postulación pendiente no ocupa lugar y el CUPO_COMPLETO
// aparece recién cuando el colectivo acepta. La pantalla no ofrece el botón con el cupo lleno porque lo piden los
// lineamientos (1.2) y N-203; si el código llegara igual, se dice con las mismas palabras.

import { CodigoDeError } from '../../lib/errores.js';
import { fechaLarga } from '../../lib/formato.js';
import { Bloqueo, disponibilidadDelPerfil, pasoLaFecha } from '../proyecto/proyecto.js';

const EXPLORAR = Object.freeze({ texto: 'Explorar proyectos', href: '/proyectos' });
const MIS_POSTULACIONES = Object.freeze({
  texto: 'Ver mis postulaciones',
  href: '/mi-actividad/postulaciones',
});

// Los ids van codificados: uno de la URL (`..%2Fhabilidades`) no puede armar otra ruta
export const rutaDelProyecto = (proyectoId) => `/proyectos/${encodeURIComponent(proyectoId)}`;
export const rutaDelFormulario = (proyectoId, perfilId) =>
  `${rutaDelProyecto(proyectoId)}/postular/${encodeURIComponent(perfilId)}`;
export const rutaDeIngreso = (volver) => `/ingresar?volver=${encodeURIComponent(volver)}`;

const volverAlProyecto = (proyectoId) => ({
  texto: 'Volver al proyecto',
  href: rutaDelProyecto(proyectoId),
});
const verOtrosPerfiles = (proyectoId) => ({
  texto: 'Ver los otros perfiles',
  href: `${rutaDelProyecto(proyectoId)}#perfiles`,
});

const TEXTO_OTROS_PROYECTOS = 'Podés explorar otros proyectos que estén buscando gente.';

const CUPO_COMPLETO = Object.freeze({
  titulo: 'Este perfil tiene el cupo completo',
  texto:
    'Todos los lugares de este perfil están ocupados, así que por ahora no podés postularte. Mirá los otros perfiles del proyecto.',
});

const BUSQUEDA_CERRADA = Object.freeze({
  titulo: 'La búsqueda de este perfil está cerrada',
  texto: `El colectivo cerró la búsqueda de este perfil, así que no recibe postulaciones por ahora. ${TEXTO_OTROS_PROYECTOS}`,
});

const TEXTO_OTROS_PERFILES = 'Mirá los otros perfiles del proyecto.';

/**
 * ¿El perfil todavía recibe postulaciones? Si no, por qué, en palabras. Devuelve `null` si se puede postular. La
 * regla es la misma que la de la página de proyecto (`disponibilidadDelPerfil`, src/pages/proyecto/proyecto.js),
 * fecha de cierre incluida: acá solo van las palabras de esta pantalla.
 *
 * @param {object} proyecto DTO de GET /proyectos/:id
 * @param {object} perfil   uno de `proyecto.perfiles`
 * @param {Date} [hoy]
 * @returns {{ titulo: string, texto: string, acciones: {texto: string, href: string}[] } | null}
 */
export function motivoDeBloqueo(proyecto, perfil, hoy = new Date()) {
  const { bloqueo } = disponibilidadDelPerfil(proyecto, perfil, hoy);
  const otrosProyectos = [EXPLORAR, volverAlProyecto(proyecto.id)];
  const otrosPerfiles = [verOtrosPerfiles(proyecto.id), volverAlProyecto(proyecto.id)];
  // La búsqueda es de cada perfil: si el proyecto sigue recibiendo postulaciones en otros perfiles, se manda a verlos
  // y no a explorar otros proyectos
  const cerrada = (motivo) =>
    proyecto.aceptaPostulaciones
      ? {
          ...motivo,
          texto: motivo.texto.replace(TEXTO_OTROS_PROYECTOS, TEXTO_OTROS_PERFILES),
          acciones: otrosPerfiles,
        }
      : { ...motivo, acciones: otrosProyectos };

  switch (bloqueo) {
    case Bloqueo.FINALIZADO:
      return {
        titulo: 'Este proyecto ya finalizó',
        texto: `Un proyecto finalizado no recibe postulaciones. ${TEXTO_OTROS_PROYECTOS}`,
        acciones: otrosProyectos,
      };
    case Bloqueo.PAUSADO:
      return {
        titulo: 'Este proyecto está pausado',
        texto: `Mientras esté pausado no recibe postulaciones. ${TEXTO_OTROS_PROYECTOS}`,
        acciones: otrosProyectos,
      };
    case Bloqueo.CANCELADO:
      return {
        titulo: 'Este proyecto fue cancelado',
        texto: `Un proyecto cancelado no recibe postulaciones. ${TEXTO_OTROS_PROYECTOS}`,
        acciones: otrosProyectos,
      };
    case Bloqueo.BUSQUEDA_CERRADA:
      return cerrada(BUSQUEDA_CERRADA);
    case Bloqueo.BUSQUEDA_VENCIDA:
      // Búsqueda abierta, pero con una fecha de cierre que ya pasó. Si el backend dice que no acepta y la fecha
      // todavía no llegó (o no hay fecha), «cerró el ‹fecha›» sería falso: se dice como una búsqueda cerrada.
      if (!pasoLaFecha(perfil.busquedaHasta, hoy)) return cerrada(BUSQUEDA_CERRADA);
      return cerrada({
        titulo: `La convocatoria cerró el ${fechaLarga(perfil.busquedaHasta)}`,
        texto: `Pasó la fecha de cierre, así que este perfil no recibe postulaciones. ${TEXTO_OTROS_PROYECTOS}`,
      });
    case Bloqueo.SIN_LUGARES:
      return {
        titulo: 'Este perfil no tiene lugares',
        texto:
          'El colectivo no abrió lugares para este perfil, así que no podés postularte. Mirá los otros perfiles del proyecto.',
        acciones: otrosPerfiles,
      };
    case Bloqueo.CUPO_COMPLETO:
      return { ...CUPO_COMPLETO, acciones: otrosPerfiles };
    default:
      return null;
  }
}

// Errores del envío que no se arreglan reintentando: el botón no vuelve y el aviso ofrece adónde ir.
// Los títulos dicen qué pasó; el texto es `error.frase`.
const SALIDAS_DEFINITIVAS = {
  [CodigoDeError.POSTULACION_EN_CURSO]: (c) => ({
    titulo: 'Ya tenés una postulación para este perfil',
    acciones: [MIS_POSTULACIONES, volverAlProyecto(c.proyectoId)],
  }),
  [CodigoDeError.POSTULACION_RECHAZADA]: () => ({
    titulo: 'Tu postulación a este proyecto fue rechazada',
    acciones: [EXPLORAR],
  }),
  [CodigoDeError.POSTULACION_DADA_DE_BAJA]: () => ({
    titulo: 'Ya no podés postularte a este proyecto',
    acciones: [EXPLORAR],
  }),
  [CodigoDeError.PROYECTO_FINALIZADO]: () => ({
    titulo: 'Este proyecto ya finalizó',
    acciones: [EXPLORAR],
  }),
  [CodigoDeError.BUSQUEDA_CERRADA]: () => ({
    titulo: 'Este proyecto no recibe postulaciones ahora',
    acciones: [EXPLORAR],
  }),
  [CodigoDeError.CUPO_COMPLETO]: (c) => ({
    // La frase del código habla de aceptar una postulación y le toca al colectivo: acá se dice lo que le pasa a quien
    // se postula
    ...CUPO_COMPLETO,
    acciones: [verOtrosPerfiles(c.proyectoId)],
  }),
  [CodigoDeError.HABILIDAD_INCOMPATIBLE]: (c) => ({
    titulo: 'Tus habilidades no cubren las de este perfil',
    acciones: [verOtrosPerfiles(c.proyectoId), { texto: 'Ir a mi perfil', href: '/perfil' }],
  }),
  [CodigoDeError.REFERENCIA_INEXISTENTE]: (c) => ({
    titulo: 'Este perfil ya no está disponible',
    acciones: [volverAlProyecto(c.proyectoId)],
  }),
  [CodigoDeError.SIN_PERMISO]: () => ({
    titulo: 'Tu cuenta no puede postularse',
    acciones: [EXPLORAR],
  }),
};

/**
 * Qué mostrar cuando el envío falló.
 *
 * @param {import('../../api/cliente.js').ErrorDeApi} error
 * @param {{ proyectoId: string, volver: string }} contexto `volver`: la ruta de esta pantalla, para el ingreso.
 * @returns {{ definitivo: boolean, titulo: string, texto: string, acciones: {texto: string, href: string}[] }}
 *   `definitivo`: reintentar no sirve, así que la pantalla saca el botón de postularse.
 */
export function salidaDeError(error, contexto) {
  const frase = error?.frase ?? '';

  if (error?.status === 401 || error?.codigo === CodigoDeError.NO_AUTENTICADO) {
    return {
      definitivo: true,
      titulo: 'Tu sesión venció',
      texto: frase,
      acciones: [{ texto: 'Ingresar de nuevo', href: rutaDeIngreso(contexto.volver) }],
    };
  }

  const definitiva = SALIDAS_DEFINITIVAS[error?.codigo];
  if (definitiva) {
    const salida = definitiva(contexto);
    return { definitivo: true, texto: frase, ...salida };
  }

  // Sin respuesta no se sabe si se guardó: se ofrece revisar antes de volver a intentar (lineamientos 4)
  if (error?.sinRespuesta) {
    return {
      definitivo: false,
      titulo: 'No pudimos confirmar tu postulación',
      texto: frase,
      acciones: [{ texto: 'Revisar en Mi actividad', href: MIS_POSTULACIONES.href }],
    };
  }

  return {
    definitivo: false,
    titulo: 'No pudimos enviar tu postulación',
    texto: frase,
    acciones: [],
  };
}

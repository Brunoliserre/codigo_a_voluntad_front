import { CodigoDeError, FRASES } from '../../../lib/errores.js';
import { MENSAJES } from './esquemaDeAlta.js';

/**
 * Qué pasó al publicar (POST /proyectos) y cómo se cuenta (ficha bruno-mis-proyectos.md, estados del alta). Funciones
 * puras sobre el `ErrorDeApi` de src/api/cliente.js.
 *
 *   clasificarErrorDeEnvio(error)
 *     { tipo: 'campos', campos: [{ campo: 'perfiles.0.cupo', mensaje }] }   400 DATOS_INVALIDOS con `errores[]`
 *     { tipo: 'habilidad' }                                                 400 DATOS_INVALIDOS sin `errores[]`
 *     { tipo: 'corte' }                                                     sin respuesta: no se sabe si se guardó
 *     { tipo: 'otro', frase }                                               el resto (un 5xx, un 409, un 422…)
 */

// El nombre de un campo de la API en el formulario: el perfil se llama `descripcion` en la API y `nombre` acá, y su
// dedicación vive en `compromiso`
const CAMPOS_DE_LA_API = [
  [/^(perfiles\.\d+)\.descripcion$/, '$1.nombre'],
  [/^(perfiles\.\d+)\.compromiso\.cantidad$/, '$1.cantidad'],
  [/^(perfiles\.\d+)\.compromiso\.unidad$/, '$1.unidad'],
  [/^(perfiles\.\d+)\.compromiso$/, '$1.cantidad'],
  [/^(perfiles\.\d+)\.habilidadesRequeridasIds(\.\d+)?$/, '$1.habilidadesRequeridasIds'],
  [/^(perfiles\.\d+)\.habilidadesOpcionalesIds(\.\d+)?$/, '$1.habilidadesOpcionalesIds'],
  [/^(perfiles\.\d+)\.modalidades(\.\d+)?$/, '$1.modalidades'],
];

export function campoDelFormulario(campoDeLaApi) {
  for (const [patron, reemplazo] of CAMPOS_DE_LA_API) {
    if (patron.test(campoDeLaApi)) return campoDeLaApi.replace(patron, reemplazo);
  }
  return campoDeLaApi;
}

const MENSAJE_DE_CAMPO = [
  [/^titulo$/, MENSAJES.titulo],
  [/^descripcion$/, MENSAJES.descripcion],
  [/^enlace(Sistema|CodigoFuente)$/, MENSAJES.enlace],
  [/^perfiles$/, MENSAJES.sinPerfiles],
  [/^perfiles\.\d+\.nombre$/, MENSAJES.nombre],
  [/^perfiles\.\d+\.cantidad$/, MENSAJES.cantidad],
  [/^perfiles\.\d+\.modalidades$/, MENSAJES.modalidades],
  [/^perfiles\.\d+\.habilidadesRequeridasIds$/, MENSAJES.habilidades],
  [/^perfiles\.\d+\.cupo$/, MENSAJES.cupo],
  [/^busquedaHasta$/, MENSAJES.fecha],
];

/** La frase junto al campo (la del formulario); un campo que no conocemos dice «Revisá este dato.». */
export function mensajeDeCampo(campo) {
  const conocido = MENSAJE_DE_CAMPO.find(([patron]) => patron.test(campo));
  return conocido ? conocido[1] : MENSAJES.generico;
}

export function clasificarErrorDeEnvio(error) {
  if (error?.sinRespuesta) return { tipo: 'corte' };

  if (error?.status === 400 && error?.codigo === CodigoDeError.DATOS_INVALIDOS) {
    const errores = Array.isArray(error.cuerpo?.errores) ? error.cuerpo.errores : [];
    const campos = [];
    for (const { campo } of errores) {
      if (typeof campo !== 'string') continue;
      const delFormulario = campoDelFormulario(campo);
      if (!campos.some((existente) => existente.campo === delFormulario)) {
        campos.push({ campo: delFormulario, mensaje: mensajeDeCampo(delFormulario) });
      }
    }
    // Una habilidad que ya no existe da DATOS_INVALIDOS sin `errores[]` (habilidadService.obtenerPorIds)
    return campos.length > 0 ? { tipo: 'campos', campos } : { tipo: 'habilidad' };
  }

  return { tipo: 'otro', frase: error?.frase ?? FRASES.INESPERADO };
}

export const FRASES_DEL_ALTA = Object.freeze({
  habilidadInexistente:
    'Una de las habilidades elegidas ya no existe. Volvé a elegirlas en el paso 2.',
  sigueAca: 'Lo que escribiste sigue acá.',
  revisarMisProyectos:
    'Revisá Mis proyectos antes de volver a intentar, para no publicarlo dos veces.',
});

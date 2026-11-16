// Reglas de la página de proyecto (N-203) que no dependen de React: quién ocupa cada perfil, si un perfil recibe
// postulaciones y, si no, con qué estado en palabras y qué motivo. Todo sale del DTO de GET /api/proyectos/:id
// (src/dtos/proyecto.dto.js del backend, origin/main 39b0251): no hay otro pedido.

import { EstadoColaboracion, EstadoProyecto, Tono } from '../../lib/enums.js';
import { cantidadDe, fechaLarga } from '../../lib/formato.js';

// Decisión 23: una sola ruta; las secciones van por hash y #perfiles es la de entrada.
export const SECCIONES = Object.freeze([
  Object.freeze({ id: 'perfiles', texto: 'Perfiles' }),
  Object.freeze({ id: 'equipo', texto: 'Equipo' }),
  Object.freeze({ id: 'avance', texto: 'Avance y logros' }),
]);
export const IDS_DE_SECCIONES = Object.freeze(SECCIONES.map((seccion) => seccion.id));

/** Id del ancla de la tarjeta de un perfil: `#perfil-‹id›` lleva a la sección Perfiles (es la primera). */
export const anclaDePerfil = (perfilId) => `perfil-${perfilId}`;

const colaboracionesDe = (proyecto) =>
  Array.isArray(proyecto?.colaboraciones) ? proyecto.colaboraciones : [];

/** Quiénes ocupan hoy el perfil (ACEPTADA) y quiénes participaron (FINALIZADA). */
export function equipoDelPerfil(proyecto, perfilId) {
  const delPerfil = colaboracionesDe(proyecto).filter((c) => c.perfilId === perfilId);
  return {
    ocupantes: delPerfil.filter((c) => c.estado === EstadoColaboracion.ACEPTADA),
    participaron: delPerfil.filter((c) => c.estado === EstadoColaboracion.FINALIZADA),
  };
}

/** Lugares ocupados y totales de los perfiles con cupo; los perfiles sin cupo (null) no tienen tope. */
export function resumenDeLugares(proyecto) {
  const perfiles = Array.isArray(proyecto?.perfiles) ? proyecto.perfiles : [];
  let ocupados = 0;
  let lugares = 0;
  let sinLimite = false;
  for (const perfil of perfiles) {
    const enElPerfil = equipoDelPerfil(proyecto, perfil.id).ocupantes.length;
    if (perfil.cupo === null || perfil.cupo === undefined) {
      sinLimite = true;
      ocupados += enElPerfil;
    } else {
      lugares += perfil.cupo;
      ocupados += Math.min(enElPerfil, perfil.cupo);
    }
  }
  return { ocupados, lugares, sinLimite };
}

const ES_ENLACE_WEB = /^https?:\/\//i;

/** Un enlace del proyecto solo se dibuja si es una dirección web; cualquier otra cosa no se ofrece. */
export const enlaceWeb = (valor) =>
  typeof valor === 'string' && ES_ENLACE_WEB.test(valor.trim()) ? valor.trim() : null;

/** «Liniers, Ciudad Autónoma de Buenos Aires»; `ubicacion: null` es un colectivo de alcance nacional. */
export function textoUbicacion(colectivo) {
  if (!colectivo) return null;
  if (colectivo.ubicacion === null) return 'Alcance nacional';
  const { localidad, provincia } = colectivo.ubicacion ?? {};
  const partes = [localidad?.nombre, provincia?.nombre].filter(Boolean);
  return partes.length > 0 ? partes.join(', ') : null;
}

/** `true` si `fecha` (ISO) ya pasó respecto de `hoy`. Sin fecha, `false`. */
export const pasoLaFecha = (fecha, hoy) => Boolean(fecha) && new Date(fecha) < hoy;

/** Por qué un perfil no recibe postulaciones (`disponibilidadDelPerfil`). Cada pantalla lo dice con sus palabras. */
export const Bloqueo = Object.freeze({
  FINALIZADO: 'finalizado',
  CANCELADO: 'cancelado',
  PAUSADO: 'pausado',
  /** El colectivo cerró la búsqueda de este perfil (`busquedaAbierta: false`). */
  BUSQUEDA_CERRADA: 'busqueda-cerrada',
  /** La búsqueda sigue abierta pero el backend dice que no acepta (`aceptaPostulaciones: false`) o pasó la fecha. */
  BUSQUEDA_VENCIDA: 'busqueda-vencida',
  /** Cupo 0: el perfil no tiene lugares. */
  SIN_LUGARES: 'sin-lugares',
  CUPO_COMPLETO: 'cupo-completo',
});

/** `true` si el perfil tiene tope de lugares (`cupo` numérico). `null` o ausente es «sin límite». */
export const tieneCupo = (perfil) => perfil?.cupo !== null && perfil?.cupo !== undefined;

/**
 * La regla única de si un perfil recibe postulaciones (la usan la página de proyecto, N-203, y la confirmación,
 * N-204). La búsqueda es de cada perfil (`busquedaAbierta` y `busquedaHasta` del perfil) y manda su
 * `aceptaPostulaciones`, que el backend calcula con el estado del proyecto, la búsqueda y la fecha de cierre (sin el
 * dato, no se ofrece postularse); igual se mira `busquedaHasta` contra `hoy`, por si el dato quedó viejo en la caché. El cupo lo cuentan las
 * colaboraciones ACEPTADAS del perfil; un cupo 0 es un perfil sin lugares.
 *
 * @returns {{ bloqueo: string | null, ocupados: number }} `bloqueo`: un valor de `Bloqueo`, o `null` si acepta.
 */
export function disponibilidadDelPerfil(proyecto, perfil, hoy = new Date()) {
  const { estado } = proyecto ?? {};
  const { busquedaAbierta, busquedaHasta, aceptaPostulaciones } = perfil ?? {};
  const ocupados = equipoDelPerfil(proyecto, perfil?.id).ocupantes.length;
  const con = (bloqueo) => ({ bloqueo, ocupados });

  if (estado === EstadoProyecto.FINALIZADO) return con(Bloqueo.FINALIZADO);
  if (estado === EstadoProyecto.CANCELADO) return con(Bloqueo.CANCELADO);
  if (estado === EstadoProyecto.PAUSADO) return con(Bloqueo.PAUSADO);
  if (!busquedaAbierta) return con(Bloqueo.BUSQUEDA_CERRADA);
  if (!aceptaPostulaciones || pasoLaFecha(busquedaHasta, hoy)) {
    return con(Bloqueo.BUSQUEDA_VENCIDA);
  }
  if (tieneCupo(perfil)) {
    if (perfil.cupo <= 0) return con(Bloqueo.SIN_LUGARES);
    if (ocupados >= perfil.cupo) return con(Bloqueo.CUPO_COMPLETO);
  }
  return con(null);
}

const CERRADA = { acepta: false, estado: 'Búsqueda cerrada', tono: Tono.NEUTRO };

/**
 * Si el perfil recibe postulaciones y, si no, por qué (N-203: «con búsqueda cerrada o cupo lleno no hay botón: hay
 * un estado en palabras y el motivo»). La regla es la de `disponibilidadDelPerfil`; acá van las palabras.
 *
 * @returns {{ acepta: boolean, estado: string, tono: string, motivo: string | null }}
 *   `estado` va en un StatusPill; `motivo` es la frase que explica por qué no hay botón (o la fecha de cierre).
 */
export function estadoDelPerfil(proyecto, perfil, hoy = new Date()) {
  const { bloqueo } = disponibilidadDelPerfil(proyecto, perfil, hoy);
  const cierre = fechaLarga(perfil?.busquedaHasta);

  switch (bloqueo) {
    case Bloqueo.FINALIZADO:
      return {
        acepta: false,
        estado: 'Proyecto finalizado',
        tono: Tono.INFORMATIVO,
        motivo: 'El proyecto finalizó, así que ya no recibe postulaciones.',
      };
    case Bloqueo.CANCELADO:
      return {
        acepta: false,
        estado: 'Proyecto cancelado',
        tono: Tono.NEGATIVO,
        motivo: 'El colectivo canceló el proyecto, así que no recibe postulaciones.',
      };
    case Bloqueo.PAUSADO:
      return {
        acepta: false,
        estado: 'Proyecto pausado',
        tono: Tono.ATENCION,
        motivo: 'El colectivo pausó el proyecto. Mientras siga pausado, no recibe postulaciones.',
      };
    case Bloqueo.BUSQUEDA_CERRADA:
      return {
        ...CERRADA,
        motivo: 'El colectivo cerró la búsqueda, así que este perfil no recibe postulaciones.',
      };
    case Bloqueo.BUSQUEDA_VENCIDA:
      return {
        ...CERRADA,
        // La fecha solo se dice si ya pasó: con `aceptaPostulaciones: false` y una fecha futura, «cerró el ‹fecha›»
        // sería falso
        motivo:
          cierre && pasoLaFecha(perfil.busquedaHasta, hoy)
            ? `La búsqueda cerró el ${cierre}, así que este perfil no recibe postulaciones.`
            : 'La búsqueda está cerrada, así que este perfil no recibe postulaciones.',
      };
    case Bloqueo.SIN_LUGARES:
      return {
        acepta: false,
        estado: 'Sin lugares',
        tono: Tono.NEUTRO,
        motivo: 'Este perfil no tiene lugares, así que no recibe postulaciones.',
      };
    case Bloqueo.CUPO_COMPLETO:
      return {
        acepta: false,
        estado: 'Cupo completo',
        tono: Tono.NEUTRO,
        motivo:
          perfil.cupo === 1
            ? 'El único lugar de este perfil está ocupado. Mientras no se libere, no recibe postulaciones.'
            : `Los ${cantidadDe(perfil.cupo, 'lugar')} de este perfil están ocupados. Mientras no se libere uno, no recibe postulaciones.`,
      };
    default:
      return {
        acepta: true,
        estado: 'Búsqueda abierta',
        tono: Tono.POSITIVO,
        motivo: cierre ? `Recibe postulaciones hasta el ${cierre}.` : null,
      };
  }
}

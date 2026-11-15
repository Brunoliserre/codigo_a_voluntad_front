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

// D7: una colaboración anónima ocupa su lugar sin decir quién es.
export const NOMBRE_ANONIMA = 'Persona anónima';
// El backend siempre manda un nombre visible (nickname o nombre y apellido), pero no se muestra un hueco si falta.
export const NOMBRE_DESCONOCIDO = 'Persona del equipo';

/** Nombre que se muestra de quien ocupa un lugar. */
export const nombreDeOcupante = (colaboracion) => {
  if (colaboracion.anonima || !colaboracion.colaboradora) return NOMBRE_ANONIMA;
  const nombre = colaboracion.colaboradora.nombreVisible?.trim();
  return nombre || NOMBRE_DESCONOCIDO;
};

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

const pasoLaFecha = (fecha, hoy) => Boolean(fecha) && new Date(fecha) < hoy;

/**
 * Si el perfil recibe postulaciones y, si no, por qué (N-203: «con búsqueda cerrada o cupo lleno no hay botón: hay
 * un estado en palabras y el motivo»). La búsqueda es del proyecto (decisión 37: hasta que el backend la pase al
 * perfil, todos los perfiles usan la del proyecto) y manda `aceptaPostulaciones` del backend, que ya mira el estado,
 * la convocatoria y la fecha de cierre. El cupo lo cuentan las colaboraciones ACEPTADAS del perfil.
 *
 * @returns {{ acepta: boolean, estado: string, tono: string, motivo: string | null }}
 *   `estado` va en un StatusPill; `motivo` es la frase que explica por qué no hay botón (o la fecha de cierre).
 */
export function estadoDelPerfil(proyecto, perfil, hoy = new Date()) {
  const { estado, busquedaAbierta, busquedaHasta, aceptaPostulaciones } = proyecto;

  if (estado === EstadoProyecto.FINALIZADO) {
    return {
      acepta: false,
      estado: 'Proyecto finalizado',
      tono: Tono.INFORMATIVO,
      motivo: 'El proyecto finalizó, así que ya no recibe postulaciones.',
    };
  }
  if (estado === EstadoProyecto.CANCELADO) {
    return {
      acepta: false,
      estado: 'Proyecto cancelado',
      tono: Tono.NEGATIVO,
      motivo: 'El colectivo canceló el proyecto, así que no recibe postulaciones.',
    };
  }
  if (estado === EstadoProyecto.PAUSADO) {
    return {
      acepta: false,
      estado: 'Proyecto pausado',
      tono: Tono.ATENCION,
      motivo: 'El colectivo pausó el proyecto. Mientras siga pausado, no recibe postulaciones.',
    };
  }
  if (!busquedaAbierta) {
    return {
      acepta: false,
      estado: 'Búsqueda cerrada',
      tono: Tono.NEUTRO,
      motivo: 'El colectivo cerró la búsqueda, así que este perfil no recibe postulaciones.',
    };
  }
  if (!aceptaPostulaciones || pasoLaFecha(busquedaHasta, hoy)) {
    const cierre = fechaLarga(busquedaHasta);
    return {
      acepta: false,
      estado: 'Búsqueda cerrada',
      tono: Tono.NEUTRO,
      motivo: cierre
        ? `La búsqueda cerró el ${cierre}, así que este perfil no recibe postulaciones.`
        : 'La búsqueda está cerrada, así que este perfil no recibe postulaciones.',
    };
  }

  const ocupados = equipoDelPerfil(proyecto, perfil.id).ocupantes.length;
  const tieneCupo = perfil.cupo !== null && perfil.cupo !== undefined;
  if (tieneCupo && ocupados >= perfil.cupo) {
    return {
      acepta: false,
      estado: 'Cupo completo',
      tono: Tono.NEUTRO,
      motivo:
        perfil.cupo === 1
          ? 'El único lugar de este perfil está ocupado. Mientras no se libere, no recibe postulaciones.'
          : `Los ${cantidadDe(perfil.cupo, 'lugar')} de este perfil están ocupados. Mientras no se libere uno, no recibe postulaciones.`,
    };
  }

  const cierre = fechaLarga(busquedaHasta);
  return {
    acepta: true,
    estado: 'Búsqueda abierta',
    tono: Tono.POSITIVO,
    motivo: cierre ? `Recibe postulaciones hasta el ${cierre}.` : null,
  };
}

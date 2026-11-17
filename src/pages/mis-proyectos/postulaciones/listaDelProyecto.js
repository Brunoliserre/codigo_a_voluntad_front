import {
  nombreAnonima,
  nombrePostulacion,
} from '../../../components/PostulanteCard/nombreAnonima.js';
import { EstadoColaboracion as E } from '../../../lib/enums.js';

/**
 * Lo que Postulaciones recibidas y Equipo y contactos calculan sobre la MISMA lista (GET /proyectos/:id/postulaciones,
 * todas las páginas): grupos por perfil, cupo ocupado, cantidades por pestaña, la numeración de las postulaciones sin
 * nombre y cómo se nombra a cada una. Los contadores salen del dato que se dibuja, nunca de otro pedido (U6).
 * Funciones puras, sin React.
 */

/** Las pestañas por estado de cada perfil (decisión 54), en el orden en que se ven. */
export const PESTANAS = Object.freeze([
  {
    clave: 'PENDIENTES',
    rotulo: 'Pendientes',
    estados: [E.PENDIENTE],
    adjetivo: ['pendiente', 'pendientes'],
  },
  {
    clave: 'EQUIPO',
    rotulo: 'En el equipo',
    estados: [E.ACEPTADA],
    adjetivo: ['en el equipo', 'en el equipo'],
  },
  {
    clave: 'RECHAZADAS',
    rotulo: 'Rechazadas',
    estados: [E.RECHAZADA],
    adjetivo: ['rechazada', 'rechazadas'],
  },
  {
    clave: 'CERRADAS',
    rotulo: 'Cerradas',
    estados: [E.CANCELADA],
    adjetivo: ['cerrada', 'cerradas'],
  },
  {
    clave: 'BAJAS',
    rotulo: 'Bajas',
    estados: [E.FINALIZADA],
    adjetivo: ['dada de baja', 'dadas de baja'],
  },
  { clave: 'TODAS', rotulo: 'Todas', estados: null, adjetivo: ['', ''] },
]);

export const PESTANA_INICIAL = 'PENDIENTES';

export const pestana = (clave) => PESTANAS.find((p) => p.clave === clave) ?? PESTANAS[0];

const llegada = (postulacion) => Date.parse(postulacion.fechaPostulacion ?? '') || 0;

/** Por orden de llegada, la más vieja primero (decisión 54). No cambia el orden de las que llegaron a la vez. */
export const porLlegada = (postulaciones) =>
  [...postulaciones].sort((a, b) => llegada(a) - llegada(b));

/**
 * Un grupo por perfil, en el orden de los perfiles del proyecto: `{ perfil, postulaciones }`, cada lista por orden de
 * llegada. Una postulación a un perfil que el proyecto ya no tiene suma un grupo al final con el perfil que trae.
 */
export function agruparPorPerfil(perfiles = [], postulaciones = []) {
  const grupos = new Map(perfiles.map((perfil) => [perfil.id, { perfil, postulaciones: [] }]));
  for (const postulacion of porLlegada(postulaciones)) {
    const id = postulacion.perfil?.id;
    if (!grupos.has(id)) grupos.set(id, { perfil: postulacion.perfil, postulaciones: [] });
    grupos.get(id).postulaciones.push(postulacion);
  }
  return [...grupos.values()];
}

/** Las de una pestaña (todas en «Todas»). */
export const deLaPestana = (postulaciones, clave) => {
  const { estados } = pestana(clave);
  return estados ? postulaciones.filter((p) => estados.includes(p.estado)) : postulaciones;
};

/** `{ PENDIENTES: 2, EQUIPO: 1, … , TODAS: 3 }` de una lista. */
export const cantidadesPorPestana = (postulaciones) =>
  Object.fromEntries(
    PESTANAS.map(({ clave }) => [clave, deLaPestana(postulaciones, clave).length])
  );

/** Cuántos lugares ocupa el perfil: sus ACEPTADA. */
export const ocupadosEn = (postulaciones) =>
  postulaciones.filter((p) => p.estado === E.ACEPTADA).length;

/** Las pendientes de todo el proyecto, para el atajo «Ver solo pendientes (N)». */
export const pendientesDe = (postulaciones) =>
  postulaciones.filter((p) => p.estado === E.PENDIENTE).length;

/**
 * La numeración de las postulaciones sin nombre (decisiones 17 y 34): por perfil, por orden de llegada, una sola
 * serie para las anónimas y las no anónimas sin `colaboradora`. Se fija al cargar y no se renumera: `anteriores` son
 * los números ya dados (un `Map` id → N) y se respetan; una postulación nueva sin nombre toma el siguiente de su
 * perfil. Las que tienen nombre no llevan número.
 *
 * @returns {Map<string, number>} id → N, con los anteriores incluidos.
 */
export function numerarSinNombre(postulaciones, anteriores = new Map()) {
  const numeros = new Map(anteriores);
  const ultimoPorPerfil = new Map();
  for (const postulacion of postulaciones) {
    const n = numeros.get(postulacion.id);
    const perfilId = postulacion.perfil?.id;
    if (n) ultimoPorPerfil.set(perfilId, Math.max(ultimoPorPerfil.get(perfilId) ?? 0, n));
  }
  for (const postulacion of porLlegada(postulaciones)) {
    if (numeros.has(postulacion.id) || postulacion.colaboradora) continue;
    const perfilId = postulacion.perfil?.id;
    const siguiente = (ultimoPorPerfil.get(perfilId) ?? 0) + 1;
    ultimoPorPerfil.set(perfilId, siguiente);
    numeros.set(postulacion.id, siguiente);
  }
  return numeros;
}

/**
 * Cómo se nombra una postulación en un texto («Aceptaste a …», «Rechazaste la postulación de …»): el nombre si lo hay
 * o, si no, «la postulación anónima N» o «la postulación N» (decisión 27), con los mismos rótulos que PostulanteCard.
 * `conArticulo: false` da el rótulo solo («Postulación anónima 2»).
 */
export function nombreDe(postulacion, numero, { conArticulo = true } = {}) {
  const nombre = postulacion.colaboradora?.nombreVisible;
  if (nombre) return nombre;
  const rotulo = postulacion.anonima ? nombreAnonima(numero) : nombrePostulacion(numero);
  return conArticulo ? `la ${rotulo.charAt(0).toLowerCase()}${rotulo.slice(1)}` : rotulo;
}

/** El texto del toast al aceptar o rechazar (ficha de postulaciones recibidas, «Éxito»). */
export function avisoDeResolucion(estado, postulacion, numero) {
  const perfil = postulacion.perfil?.descripcion;
  if (estado === E.ACEPTADA) {
    return `Aceptaste a ${nombreDe(postulacion, numero)} en ${perfil}. Ahora ves su contacto.`;
  }
  const quien = postulacion.colaboradora?.nombreVisible
    ? `la postulación de ${postulacion.colaboradora.nombreVisible}`
    : nombreDe(postulacion, numero);
  return `Rechazaste ${quien} a ${perfil}. La persona lo ve en su actividad.`;
}

/**
 * Por qué no se puede aceptar en un perfil, o null: el cupo completo (decisión 20). Un cupo `null` es sin límite.
 */
export function motivoSinAceptar(perfil, ocupados) {
  if (perfil?.cupo == null || ocupados < perfil.cupo) return null;
  return `Cupo completo (${ocupados} de ${perfil.cupo}). Para aceptar a alguien más, ampliá el cupo en Perfiles y búsquedas o desasociá a alguien en Equipo y contactos.`;
}

/** «Mostrando 2 postulaciones pendientes de Back-end», el anuncio al activar una pestaña. */
export function anuncioDePestana(clave, cantidad, perfil) {
  const { adjetivo } = pestana(clave);
  const sustantivo = cantidad === 1 ? 'postulación' : 'postulaciones';
  const calificativo = adjetivo[cantidad === 1 ? 0 : 1];
  return `Mostrando ${cantidad} ${sustantivo}${calificativo ? ` ${calificativo}` : ''} de ${perfil}`;
}

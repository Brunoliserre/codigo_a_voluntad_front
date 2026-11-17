// Cálculos de ProjectCard sobre el DTO del proyecto (aparte del componente para el refresco en caliente).
import { EstadoColaboracion } from '../../lib/enums.js';
import { LOCALE, cantidadDe } from '../../lib/formato.js';
import { textoCupo } from '../CupoChip/cupoTexto.js';

/** «Alta Gracia, Córdoba»; sin ubicación el colectivo es de alcance nacional (ubicacion null en el backend). */
export function textoUbicacion(ubicacion) {
  if (!ubicacion) return 'Alcance nacional';
  return [ubicacion.localidad?.nombre, ubicacion.provincia?.nombre].filter(Boolean).join(', ');
}

/** «3 postulaciones pendientes», «1 postulación pendiente» o «Sin pendientes» (el campo `pendientes` del dueño). */
export function textoPendientes(pendientes) {
  return pendientes === 0
    ? 'Sin pendientes'
    : cantidadDe(pendientes, 'postulación pendiente', 'postulaciones pendientes');
}

/** Títulos de las habilidades requeridas de todos los perfiles, sin repetir y en el orden en que aparecen. */
export function habilidadesDelProyecto(proyecto) {
  const vistas = new Map();
  for (const perfil of proyecto.perfiles ?? []) {
    for (const habilidad of perfil.habilidadesRequeridas ?? []) {
      if (!vistas.has(habilidad.id)) vistas.set(habilidad.id, habilidad.titulo);
    }
  }
  return [...vistas.values()];
}

/** Personas que ocupan hoy cada perfil: las colaboraciones ACEPTADAS del DTO del proyecto. */
export function ocupadosPorPerfil(proyecto) {
  const ocupados = new Map();
  for (const colaboracion of proyecto.colaboraciones ?? []) {
    if (colaboracion.estado !== EstadoColaboracion.ACEPTADA) continue;
    ocupados.set(colaboracion.perfilId, (ocupados.get(colaboracion.perfilId) ?? 0) + 1);
  }
  return ocupados;
}

/**
 * Si un perfil recibe postulaciones hoy: el `aceptaPostulaciones` del DTO del perfil (el backend mira el estado
 * del proyecto, la búsqueda y la fecha de cierre). Un DTO sin ese campo cae en `busquedaAbierta`; sin ninguno de
 * los dos, vale lo que diga el proyecto.
 */
function perfilRecibe(proyecto, perfil) {
  if (!proyecto.aceptaPostulaciones) return false;
  if (typeof perfil.aceptaPostulaciones === 'boolean') return perfil.aceptaPostulaciones;
  if (typeof perfil.busquedaAbierta === 'boolean') return perfil.busquedaAbierta;
  return true;
}

/**
 * Los perfiles que buscan gente: reciben postulaciones y les queda lugar (o no tienen límite, cupo null), en el
 * orden del DTO. Cada uno con su cupo corto, el `resto` de CupoChip («1 libre», «2 libres») o «sin límite».
 */
export function perfilesQueBuscan(proyecto, ocupados = ocupadosPorPerfil(proyecto)) {
  return (proyecto.perfiles ?? [])
    .filter((perfil) => perfilRecibe(proyecto, perfil))
    .map((perfil) => ({ perfil, cupo: textoCupo(ocupados.get(perfil.id) ?? 0, perfil.cupo) }))
    .filter(({ cupo }) => cupo.sinLimite || cupo.libres > 0)
    .map(({ perfil, cupo }) => ({ perfil, cupoCorto: cupo.sinLimite ? 'sin límite' : cupo.resto }));
}

const conjuncion = new Intl.ListFormat(LOCALE, { type: 'conjunction' });

/** «React», «React y Node», «React, Node y SQL»: las habilidades requeridas de un perfil, en una frase. */
export function textoHabilidades(perfil) {
  const titulos = (perfil.habilidadesRequeridas ?? [])
    .map((habilidad) => (typeof habilidad === 'string' ? habilidad : habilidad?.titulo))
    .filter((titulo) => typeof titulo === 'string' && titulo.trim() !== '');
  return conjuncion.format(titulos);
}

/** «… y 1 perfil más», «… y 3 perfiles más». */
export function textoMasPerfiles(cantidad) {
  return `… y ${cantidadDe(cantidad, 'perfil')} más`;
}

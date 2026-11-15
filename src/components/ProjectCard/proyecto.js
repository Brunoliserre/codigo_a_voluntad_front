// Cálculos de ProjectCard sobre el DTO del proyecto (aparte del componente para el refresco en caliente).
import { EstadoColaboracion } from '../../lib/enums.js';

/** «Alta Gracia, Córdoba»; sin ubicación el colectivo es de alcance nacional (ubicacion null en el backend). */
export function textoUbicacion(ubicacion) {
  if (!ubicacion) return 'Alcance nacional';
  return [ubicacion.localidad?.nombre, ubicacion.provincia?.nombre].filter(Boolean).join(', ');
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

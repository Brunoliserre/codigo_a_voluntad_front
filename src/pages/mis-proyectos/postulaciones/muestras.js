import { claves } from '../../../api/claves.js';
import { ponerDatos, ponerError } from '../../../catalogo/estadosDeConsulta.js';
import { EstadoColaboracion as E, EstadoProyecto, OrigenBaja } from '../../../lib/enums.js';
import { db } from '../../../mocks/estado.js';
import { ID } from '../../../mocks/fixtures/index.js';
import {
  colaboracionParaElColectivoDTO,
  contactoDTO,
  proyectoDTO,
} from '../../../mocks/serializadores.js';

/*
 * Datos de muestra para las vistas de estados de Postulaciones recibidas y de Equipo y contactos (solo los importan
 * los *.catalogo.jsx). Salen de los fixtures de src/mocks: el proyecto de turnos del Comedor Alegre, sus
 * postulaciones y el contacto de quienes están en el equipo. Las dos pantallas leen la misma lista, así que las
 * muestras también: `prepararProyecto` precarga la caché de una variante SIN RED.
 */

export const ID_PROYECTO = ID.proyecto.turnos;

export const proyectoDeMuestra = () =>
  proyectoDTO(db.proyectos.find((proyecto) => proyecto.id === ID_PROYECTO));

export const postulacionesDeMuestra = () =>
  db.colaboraciones
    .filter((colaboracion) => colaboracion.proyectoId === ID_PROYECTO)
    .map(colaboracionParaElColectivoDTO);

/** El proyecto finalizado: lo pendiente se cerró y lo aceptado terminó con el proyecto (X-07). */
export function finalizado() {
  const cierre = '2026-11-10T12:00:00.000Z';
  return {
    proyecto: {
      ...proyectoDeMuestra(),
      estado: EstadoProyecto.FINALIZADO,
      aceptaPostulaciones: false,
    },
    postulaciones: postulacionesDeMuestra().map((p) => {
      if (p.estado === E.PENDIENTE) {
        return {
          ...p,
          estado: E.CANCELADA,
          bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
          fechaFin: cierre,
        };
      }
      if (p.estado === E.ACEPTADA) {
        return {
          ...p,
          estado: E.FINALIZADA,
          bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
          fechaFin: cierre,
        };
      }
      return p;
    }),
  };
}

/**
 * Precarga lo que pide la pantalla: el proyecto (CargaDelProyecto), la lista y el contacto de cada aceptada (o su
 * error, con `errorDeContacto`).
 */
export function prepararProyecto(
  client,
  { proyecto = proyectoDeMuestra(), postulaciones = postulacionesDeMuestra(), errorDeContacto } = {}
) {
  ponerDatos(client, claves.proyectos.detalle(proyecto.id), proyecto);
  ponerDatos(client, claves.postulaciones.delProyecto(proyecto.id), postulaciones);
  for (const postulacion of postulaciones) {
    if (postulacion.estado !== E.ACEPTADA || !postulacion.colaboradora) continue;
    const clave = claves.colaboradoras.contacto(postulacion.colaboradora.id);
    if (errorDeContacto) {
      ponerError(client, clave, errorDeContacto);
    } else {
      const colaboradora = db.colaboradoras.find((c) => c.id === postulacion.colaboradora.id);
      ponerDatos(client, clave, contactoDTO(colaboradora));
    }
  }
}

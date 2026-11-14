import { EstadoColaboracion as E, OrigenBaja } from '../dominio.js';
import { ID } from './ids.js';

/**
 * Colaboraciones (postulaciones y participaciones) en todos los estados. Cobertura:
 *  - PENDIENTE (con nombre visible y anónima), ACEPTADA (con nombre y anónima), RECHAZADA, CANCELADA y
 *    FINALIZADA por cada origen de baja (la persona, el colectivo y el cierre del proyecto).
 *  - Cupo libre (turnosFrontend, mapaDatos), lleno (turnosBackend, mapaFrontend) y sin cupo (turnosDiseno).
 *
 * Se guardan como tabla: el proyecto, el perfil y la colaboradora se resuelven al responder.
 */

const colaboracion = (id, proyectoId, perfilId, colaboradoraId, datos) => ({
  id,
  proyectoId,
  perfilId,
  colaboradoraId,
  estado: E.PENDIENTE,
  anonima: false,
  fechaPostulacion: '2026-09-01T12:00:00.000Z',
  fechaInicio: null,
  fechaFin: null,
  motivoBaja: null,
  bajaPor: null,
  ...datos,
});

const P = ID.proyecto;
const F = ID.perfil;
const C = ID.colaboradora;
const K = ID.colaboracion;

export const colaboraciones = [
  // Sistema de turnos: perfil con cupo 2 (1 aceptada), perfil con cupo 1 lleno por una persona anónima
  colaboracion(K.anaTurnosFrontend, P.turnos, F.turnosFrontend, C.ana, {
    estado: E.ACEPTADA,
    fechaPostulacion: '2026-08-02T12:00:00.000Z',
    fechaInicio: '2026-08-10T12:00:00.000Z',
  }),
  colaboracion(K.luciaTurnosBackend, P.turnos, F.turnosBackend, C.lucia, {
    estado: E.ACEPTADA,
    anonima: true,
    fechaPostulacion: '2026-08-05T12:00:00.000Z',
    fechaInicio: '2026-08-12T12:00:00.000Z',
  }),
  colaboracion(K.valentinaTurnosFrontend, P.turnos, F.turnosFrontend, C.valentina, {
    fechaPostulacion: '2026-10-20T12:00:00.000Z',
  }),
  colaboracion(K.camilaTurnosFrontend, P.turnos, F.turnosFrontend, C.camila, {
    anonima: true,
    fechaPostulacion: '2026-10-28T12:00:00.000Z',
  }),
  colaboracion(K.tomasTurnosDiseno, P.turnos, F.turnosDiseno, C.tomas, {
    estado: E.RECHAZADA,
    fechaPostulacion: '2026-09-14T12:00:00.000Z',
  }),
  colaboracion(K.martiTurnosDiseno, P.turnos, F.turnosDiseno, C.marti, {
    estado: E.CANCELADA,
    fechaPostulacion: '2026-09-18T12:00:00.000Z',
  }),
  colaboracion(K.sinContactoTurnosDiseno, P.turnos, F.turnosDiseno, C.sinContacto, {
    estado: E.FINALIZADA,
    fechaPostulacion: '2026-08-01T12:00:00.000Z',
    fechaInicio: '2026-08-08T12:00:00.000Z',
    fechaFin: '2026-09-25T12:00:00.000Z',
    motivoBaja: 'No me da el tiempo',
    bajaPor: OrigenBaja.COLABORADORA,
  }),

  // Portal de la cooperativa (FINALIZADO): todo lo que seguía en pie se cerró con el proyecto
  colaboracion(K.anaPortalFrontend, P.portalCooperativas, F.portalFrontend, C.ana, {
    estado: E.FINALIZADA,
    fechaPostulacion: '2026-03-02T12:00:00.000Z',
    fechaInicio: '2026-03-09T12:00:00.000Z',
    fechaFin: '2026-07-30T15:00:00.000Z',
    bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
  }),
  colaboracion(
    K.valentinaPortalDocumentacion,
    P.portalCooperativas,
    F.portalDocumentacion,
    C.valentina,
    {
      estado: E.FINALIZADA,
      anonima: true,
      fechaPostulacion: '2026-04-02T12:00:00.000Z',
      fechaInicio: '2026-04-08T12:00:00.000Z',
      fechaFin: '2026-07-30T15:00:00.000Z',
      bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
    }
  ),
  colaboracion(K.martiPortalFrontend, P.portalCooperativas, F.portalFrontend, C.marti, {
    estado: E.CANCELADA,
    fechaPostulacion: '2026-07-10T12:00:00.000Z',
    fechaFin: '2026-07-30T15:00:00.000Z',
    bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
  }),

  // Mapa de huertas: perfil con cupo 1 lleno y perfil con cupo 3 libre
  colaboracion(K.anaMapaDatos, P.mapaHuertas, F.mapaDatos, C.ana, {
    fechaPostulacion: '2026-11-02T12:00:00.000Z',
  }),
  colaboracion(K.valentinaMapaFrontend, P.mapaHuertas, F.mapaFrontend, C.valentina, {
    estado: E.ACEPTADA,
    fechaPostulacion: '2026-09-02T12:00:00.000Z',
    fechaInicio: '2026-09-09T12:00:00.000Z',
  }),
  colaboracion(K.tomasMapaDatos, P.mapaHuertas, F.mapaDatos, C.tomas, {
    estado: E.FINALIZADA,
    fechaPostulacion: '2026-08-20T12:00:00.000Z',
    fechaInicio: '2026-08-27T12:00:00.000Z',
    fechaFin: '2026-10-15T12:00:00.000Z',
    motivoBaja: 'El perfil dejó de ser necesario',
    bajaPor: OrigenBaja.COLECTIVO,
  }),

  // Catálogo de bibliotecas (convocatoria cerrada, pero con una persona participando)
  colaboracion(K.luciaBibliotecas, P.catalogoBibliotecas, F.bibliotecasBackend, C.lucia, {
    estado: E.ACEPTADA,
    fechaPostulacion: '2026-05-04T12:00:00.000Z',
    fechaInicio: '2026-05-11T12:00:00.000Z',
  }),
];

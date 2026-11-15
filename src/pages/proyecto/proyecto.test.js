import { describe, expect, test } from 'vitest';
import { EstadoColaboracion, EstadoProyecto } from '../../lib/enums.js';
import { motivoDeBloqueo, rutaDelFormulario, rutaDelProyecto } from '../postular/motivos.js';
import { Bloqueo, disponibilidadDelPerfil, estadoDelPerfil } from './proyecto.js';

// La regla de cupo y búsqueda es una sola (M2): la página de proyecto (estadoDelPerfil) y la confirmación
// (motivoDeBloqueo) dicen lo mismo con sus palabras.

const HOY = new Date('2026-11-15T12:00:00.000Z');

const perfil = (datos = {}) => ({ id: 'p1', descripcion: 'Frontend', cupo: 2, ...datos });
const proyecto = (datos = {}) => ({
  id: 'x1',
  estado: EstadoProyecto.ACTIVO,
  busquedaAbierta: true,
  busquedaHasta: null,
  aceptaPostulaciones: true,
  perfiles: [perfil()],
  colaboraciones: [],
  ...datos,
});
const aceptada = (perfilId) => ({ perfilId, estado: EstadoColaboracion.ACEPTADA });

const CASOS = [
  ['abierta', proyecto(), perfil(), null],
  ['finalizado', proyecto({ estado: EstadoProyecto.FINALIZADO }), perfil(), Bloqueo.FINALIZADO],
  ['cancelado', proyecto({ estado: EstadoProyecto.CANCELADO }), perfil(), Bloqueo.CANCELADO],
  ['pausado', proyecto({ estado: EstadoProyecto.PAUSADO }), perfil(), Bloqueo.PAUSADO],
  ['búsqueda cerrada', proyecto({ busquedaAbierta: false }), perfil(), Bloqueo.BUSQUEDA_CERRADA],
  [
    'el backend no acepta',
    proyecto({ aceptaPostulaciones: false }),
    perfil(),
    Bloqueo.BUSQUEDA_VENCIDA,
  ],
  [
    'pasó busquedaHasta aunque aceptaPostulaciones diga true',
    proyecto({ busquedaHasta: '2026-11-01T00:00:00.000Z' }),
    perfil(),
    Bloqueo.BUSQUEDA_VENCIDA,
  ],
  ['cupo 0', proyecto(), perfil({ cupo: 0 }), Bloqueo.SIN_LUGARES],
  [
    'cupo completo',
    proyecto({ colaboraciones: [aceptada('p1'), aceptada('p1')] }),
    perfil(),
    Bloqueo.CUPO_COMPLETO,
  ],
  [
    'sin límite',
    proyecto({ colaboraciones: [aceptada('p1'), aceptada('p1')] }),
    perfil({ cupo: null }),
    null,
  ],
];

describe('disponibilidadDelPerfil: una sola regla para las dos pantallas', () => {
  test.each(CASOS)('%s', (_nombre, elProyecto, elPerfil, bloqueo) => {
    expect(disponibilidadDelPerfil(elProyecto, elPerfil, HOY).bloqueo).toBe(bloqueo);
    // Las dos pantallas coinciden en si se puede postular
    expect(estadoDelPerfil(elProyecto, elPerfil, HOY).acepta).toBe(bloqueo === null);
    expect(motivoDeBloqueo(elProyecto, elPerfil, HOY) === null).toBe(bloqueo === null);
  });

  test('cupo 0 se dice «Sin lugares», no «Los 0 lugares están ocupados»', () => {
    const estado = estadoDelPerfil(proyecto(), perfil({ cupo: 0 }), HOY);
    expect(estado.estado).toBe('Sin lugares');
    expect(estado.motivo).not.toMatch(/0 lugares/);
    expect(motivoDeBloqueo(proyecto(), perfil({ cupo: 0 }), HOY).titulo).toBe(
      'Este perfil no tiene lugares'
    );
  });

  test('tolera un proyecto sin colaboraciones', () => {
    const sinColaboraciones = { ...proyecto(), colaboraciones: undefined };
    expect(disponibilidadDelPerfil(sinColaboraciones, perfil(), HOY)).toEqual({
      bloqueo: null,
      ocupados: 0,
    });
  });
});

describe('el backend da la búsqueda por cerrada con una fecha de cierre futura', () => {
  const futura = proyecto({
    aceptaPostulaciones: false,
    busquedaHasta: '2026-12-20T12:00:00.000Z',
  });
  const vencida = proyecto({
    aceptaPostulaciones: false,
    busquedaHasta: '2026-11-01T12:00:00.000Z',
  });

  test('con fecha futura no dice «cerró el ‹fecha›»: se dice como una búsqueda cerrada', () => {
    expect(disponibilidadDelPerfil(futura, perfil(), HOY).bloqueo).toBe(Bloqueo.BUSQUEDA_VENCIDA);

    const motivo = motivoDeBloqueo(futura, perfil(), HOY);
    expect(motivo.titulo).toBe('La búsqueda de este proyecto está cerrada');
    expect(motivo.texto).not.toMatch(/cerró el|Pasó la fecha/);

    const estado = estadoDelPerfil(futura, perfil(), HOY);
    expect(estado.acepta).toBe(false);
    expect(estado.motivo).toBe(
      'La búsqueda está cerrada, así que este perfil no recibe postulaciones.'
    );
  });

  test('con la fecha ya pasada sí la dice', () => {
    expect(motivoDeBloqueo(vencida, perfil(), HOY).titulo).toMatch(
      /^La convocatoria cerró el \d{1,2} de noviembre de 2026$/
    );
    expect(estadoDelPerfil(vencida, perfil(), HOY).motivo).toMatch(
      /^La búsqueda cerró el \d{1,2} de noviembre de 2026/
    );
  });

  test('sin fecha tampoco inventa una', () => {
    const sinFecha = proyecto({ aceptaPostulaciones: false });
    expect(motivoDeBloqueo(sinFecha, perfil(), HOY).titulo).toBe(
      'La búsqueda de este proyecto está cerrada'
    );
  });
});

describe('rutas de la postulación', () => {
  test('codifican los ids: uno raro de la URL no arma otra ruta', () => {
    expect(rutaDelProyecto('../habilidades')).toBe('/proyectos/..%2Fhabilidades');
    expect(rutaDelFormulario('a1', '../x')).toBe('/proyectos/a1/postular/..%2Fx');
  });
});

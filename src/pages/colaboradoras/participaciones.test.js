import { describe, expect, test } from 'vitest';
import { ordenarParticipaciones, textoDeParticipacion } from './participaciones.js';

// Al mediodía UTC: la fecha es la misma en Buenos Aires
const dia = (aaaammdd) => `${aaaammdd}T15:00:00.000Z`;

const participacion = (id, estado, fechaInicio, fechaFin = null) => ({
  id,
  estado,
  proyectoId: `p-${id}`,
  proyectoTitulo: `Proyecto ${id}`,
  perfilDescripcion: 'Frontend',
  fechaInicio: dia(fechaInicio),
  fechaFin: fechaFin ? dia(fechaFin) : null,
});

describe('ordenarParticipaciones', () => {
  test('primero las actuales y después las pasadas, cada grupo de la más reciente a la más vieja', () => {
    const lista = [
      participacion('vieja-pasada', 'FINALIZADA', '2025-01-10', '2025-03-01'),
      participacion('actual-vieja', 'ACEPTADA', '2025-06-01'),
      participacion('reciente-pasada', 'FINALIZADA', '2025-02-01', '2025-10-01'),
      participacion('actual-reciente', 'ACEPTADA', '2026-02-01'),
    ];

    expect(ordenarParticipaciones(lista).map((p) => p.id)).toEqual([
      'actual-reciente',
      'actual-vieja',
      'reciente-pasada',
      'vieja-pasada',
    ]);
  });

  test('sin colaboraciones devuelve una lista vacía', () => {
    expect(ordenarParticipaciones(undefined)).toEqual([]);
  });
});

describe('textoDeParticipacion', () => {
  test('una actual dice desde cuándo y con qué perfil', () => {
    expect(textoDeParticipacion(participacion('a', 'ACEPTADA', '2026-03-03'))).toBe(
      'En el equipo, como Frontend · desde el 3 de marzo de 2026'
    );
  });

  test('una pasada dice el período', () => {
    expect(textoDeParticipacion(participacion('b', 'FINALIZADA', '2026-02-01', '2026-04-10'))).toBe(
      'Colaboró como Frontend · del 1 de febrero de 2026 al 10 de abril de 2026'
    );
  });

  test('sin perfil (lo quitaron) no inventa uno', () => {
    expect(
      textoDeParticipacion({
        ...participacion('c', 'ACEPTADA', '2026-03-03'),
        perfilDescripcion: null,
      })
    ).toBe('En el equipo · desde el 3 de marzo de 2026');
  });
});

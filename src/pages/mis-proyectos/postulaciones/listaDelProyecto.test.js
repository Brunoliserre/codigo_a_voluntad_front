import { describe, expect, test } from 'vitest';
import {
  agruparPorPerfil,
  anuncioDePestana,
  avisoDeResolucion,
  cantidadesPorPestana,
  deLaPestana,
  motivoSinAceptar,
  nombreDe,
  numerarSinNombre,
  ocupadosEn,
  pendientesDe,
} from './listaDelProyecto.js';

const postulacion = (id, perfil, estado, fecha, extra = {}) => ({
  id,
  perfil: { id: perfil, descripcion: perfil === 'back' ? 'Back-end' : 'Diseño' },
  estado,
  fechaPostulacion: fecha,
  colaboradora: null,
  anonima: false,
  ...extra,
});

const ana = { id: 'c1', nombreVisible: 'Ana Pérez' };
const lista = [
  postulacion('a', 'back', 'PENDIENTE', '2026-11-03T12:00:00Z'),
  postulacion('b', 'back', 'PENDIENTE', '2026-11-01T12:00:00Z', { anonima: true }),
  postulacion('c', 'back', 'ACEPTADA', '2026-11-02T12:00:00Z', { colaboradora: ana }),
  postulacion('d', 'diseno', 'RECHAZADA', '2026-11-04T12:00:00Z', { anonima: true }),
];
const perfiles = [
  { id: 'back', descripcion: 'Back-end', cupo: 2 },
  { id: 'diseno', descripcion: 'Diseño', cupo: null },
];

describe('grupos y cantidades', () => {
  test('un grupo por perfil, en el orden del proyecto, cada uno por orden de llegada', () => {
    const grupos = agruparPorPerfil(perfiles, lista);
    expect(grupos.map((g) => [g.perfil.id, g.postulaciones.map((p) => p.id)])).toEqual([
      ['back', ['b', 'c', 'a']],
      ['diseno', ['d']],
    ]);
  });

  test('una postulación a un perfil que ya no está suma un grupo al final', () => {
    const grupos = agruparPorPerfil(perfiles.slice(0, 1), lista);
    expect(grupos.map((g) => g.perfil.descripcion)).toEqual(['Back-end', 'Diseño']);
  });

  test('las cantidades por pestaña, el cupo ocupado y las pendientes salen de la misma lista', () => {
    const back = lista.filter((p) => p.perfil.id === 'back');
    expect(cantidadesPorPestana(back)).toEqual({
      PENDIENTES: 2,
      EQUIPO: 1,
      RECHAZADAS: 0,
      CERRADAS: 0,
      BAJAS: 0,
      TODAS: 3,
    });
    expect(ocupadosEn(back)).toBe(1);
    expect(pendientesDe(lista)).toBe(2);
    expect(deLaPestana(back, 'EQUIPO').map((p) => p.id)).toEqual(['c']);
  });
});

describe('numeración de las postulaciones sin nombre (decisiones 17, 27 y 34)', () => {
  test('por perfil y por orden de llegada; las que tienen nombre no llevan número', () => {
    expect([...numerarSinNombre(lista)]).toEqual([
      ['b', 1],
      ['a', 2],
      ['d', 1],
    ]);
  });

  test('no se renumera: una nueva toma el siguiente número aunque haya llegado antes', () => {
    const anteriores = numerarSinNombre(lista);
    const nueva = postulacion('e', 'back', 'PENDIENTE', '2026-10-01T12:00:00Z');
    expect(numerarSinNombre([...lista, nueva], anteriores).get('e')).toBe(3);
    expect(numerarSinNombre([...lista, nueva], anteriores).get('b')).toBe(1);
  });

  test('el nombre, o el rótulo con «anónima» solo si la persona lo eligió', () => {
    expect(nombreDe(lista[2])).toBe('Ana Pérez');
    expect(nombreDe(lista[1], 1)).toBe('la postulación anónima 1');
    expect(nombreDe(lista[0], 2)).toBe('la postulación 2');
    expect(nombreDe(lista[0], 2, { conArticulo: false })).toBe('Postulación 2');
  });
});

describe('textos', () => {
  test('los avisos de aceptar y de rechazar', () => {
    expect(avisoDeResolucion('ACEPTADA', lista[2])).toBe(
      'Aceptaste a Ana Pérez en Back-end. Ahora ves su contacto.'
    );
    expect(avisoDeResolucion('RECHAZADA', lista[1], 1)).toBe(
      'Rechazaste la postulación anónima 1 a Back-end. La persona lo ve en su actividad.'
    );
    expect(avisoDeResolucion('RECHAZADA', lista[2])).toBe(
      'Rechazaste la postulación de Ana Pérez a Back-end. La persona lo ve en su actividad.'
    );
  });

  test('el motivo de no poder aceptar es el cupo completo; sin cupo no hay límite', () => {
    expect(motivoSinAceptar(perfiles[0], 2)).toMatch(/^Cupo completo \(2 de 2\)\./);
    expect(motivoSinAceptar(perfiles[0], 1)).toBeNull();
    expect(motivoSinAceptar(perfiles[1], 9)).toBeNull();
  });

  test('el anuncio al activar una pestaña', () => {
    expect(anuncioDePestana('PENDIENTES', 2, 'Back-end')).toBe(
      'Mostrando 2 postulaciones pendientes de Back-end'
    );
    expect(anuncioDePestana('BAJAS', 1, 'Back-end')).toBe(
      'Mostrando 1 postulación dada de baja de Back-end'
    );
    expect(anuncioDePestana('TODAS', 3, 'Back-end')).toBe('Mostrando 3 postulaciones de Back-end');
  });
});

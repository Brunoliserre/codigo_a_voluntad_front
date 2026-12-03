import { describe, expect, test } from 'vitest';
import {
  cantidadDe,
  fechaCorta,
  fechaLarga,
  fechaRelativa,
  numero,
  plural,
  porcentaje,
  textoCompromiso,
  textoCupo,
  textoTramo,
} from './formato.js';

const NBSP = ' ';

describe('fechaCorta y fechaLarga', () => {
  test('dan el formato argentino', () => {
    expect(fechaCorta('2026-11-14T15:00:00.000Z')).toBe('14/11/2026');
    expect(fechaLarga('2026-11-14T15:00:00.000Z')).toBe('14 de noviembre de 2026');
    expect(fechaLarga('2026-03-01T15:00:00.000Z')).toBe('1 de marzo de 2026');
  });

  test('usan la zona horaria de Buenos Aires, no la del equipo ni la UTC', () => {
    // 01:30 UTC del 15 todavía es el 14 a la noche en Buenos Aires (UTC-3)
    expect(fechaCorta('2026-11-15T01:30:00.000Z')).toBe('14/11/2026');
    expect(fechaLarga('2026-11-15T01:30:00.000Z')).toBe('14 de noviembre de 2026');
    // 03:00 UTC ya es el 15 en Buenos Aires
    expect(fechaCorta('2026-11-15T03:00:00.000Z')).toBe('15/11/2026');
  });

  test('una fecha sin hora es ese mismo día, no el anterior', () => {
    expect(fechaCorta('2026-11-14')).toBe('14/11/2026');
    expect(fechaLarga('2026-01-01')).toBe('1 de enero de 2026');
  });

  test('aceptan Date y milisegundos', () => {
    expect(fechaCorta(new Date('2026-11-14T15:00:00Z'))).toBe('14/11/2026');
    expect(fechaCorta(Date.parse('2026-11-14T15:00:00Z'))).toBe('14/11/2026');
  });

  test('un valor ausente o inválido da texto vacío', () => {
    for (const valor of [undefined, null, '', 'no es una fecha', new Date('x')]) {
      expect(fechaCorta(valor)).toBe('');
      expect(fechaLarga(valor)).toBe('');
      expect(fechaRelativa(valor)).toBe('');
    }
  });
});

describe('fechaRelativa', () => {
  // 14/11/2026, 12:00 en Buenos Aires
  const ahora = new Date('2026-11-14T15:00:00Z');
  const hace = (ms) => new Date(ahora.getTime() - ms);
  const MIN = 60 * 1000;
  const HORA = 60 * MIN;
  const DIA = 24 * HORA;

  test('el pasado reciente se dice en minutos y horas', () => {
    expect(fechaRelativa(hace(10 * 1000), ahora)).toBe('hace un momento');
    expect(fechaRelativa(hace(5 * MIN), ahora)).toBe('hace 5 minutos');
    expect(fechaRelativa(hace(1 * MIN), ahora)).toBe('hace 1 minuto');
    expect(fechaRelativa(hace(3 * HORA), ahora)).toBe('hace 3 horas');
  });

  test('los días son de calendario: ayer, hace 2 días', () => {
    expect(fechaRelativa(hace(DIA), ahora)).toBe('ayer');
    expect(fechaRelativa(hace(2 * DIA), ahora)).toBe('hace 2 días');
    expect(fechaRelativa(hace(10 * DIA), ahora)).toBe('hace 10 días');
    // 23:30 de ayer en Buenos Aires: pasaron menos de 24 h pero es otro día
    expect(fechaRelativa('2026-11-14T02:30:00Z', ahora)).toBe('ayer');
  });

  test('el futuro cercano también se dice en palabras', () => {
    expect(fechaRelativa(new Date(ahora.getTime() + 2 * HORA), ahora)).toBe('dentro de 2 horas');
    expect(fechaRelativa(new Date(ahora.getTime() + DIA), ahora)).toBe('mañana');
    expect(fechaRelativa(new Date(ahora.getTime() + 3 * DIA), ahora)).toBe('dentro de 3 días');
  });

  test('pasadas cuatro semanas se muestra la fecha corta', () => {
    expect(fechaRelativa('2026-09-01T15:00:00Z', ahora)).toBe('01/09/2026');
    expect(fechaRelativa('2026-12-30T15:00:00Z', ahora)).toBe('30/12/2026');
  });

  test('sin ahora usa la hora actual', () => {
    expect(fechaRelativa(new Date())).toBe('hace un momento');
  });
});

describe('numero y porcentaje', () => {
  test('numero usa el punto de miles y la coma decimal', () => {
    expect(numero(0)).toBe('0');
    expect(numero(999)).toBe('999');
    expect(numero(1234)).toBe('1.234');
    expect(numero(1234567)).toBe('1.234.567');
    expect(numero(1234.5, { decimales: 2 })).toBe('1.234,50');
    expect(numero('57')).toBe('57');
  });

  test('numero devuelve texto vacío si no hay número', () => {
    for (const valor of [undefined, null, '', 'abc', NaN, Infinity]) {
      expect(numero(valor)).toBe('');
    }
  });

  test('porcentaje recibe de 0 a 100, como la API, y deja un espacio sin corte antes del signo', () => {
    expect(porcentaje(40)).toBe(`40${NBSP}%`);
    expect(porcentaje(100)).toBe(`100${NBSP}%`);
    expect(porcentaje(0)).toBe(`0${NBSP}%`);
    expect(porcentaje(60)).toBe(`60${NBSP}%`);
    expect(porcentaje(66.6)).toBe(`67${NBSP}%`);
    expect(porcentaje(66.6, { decimales: 1 })).toBe(`66,6${NBSP}%`);
    expect(porcentaje(42.5, { decimales: 1 })).toBe(`42,5${NBSP}%`);
    expect(porcentaje('60')).toBe(`60${NBSP}%`);
    expect(porcentaje(undefined)).toBe('');
  });
});

describe('plural y cantidadDe', () => {
  test('uno va en singular; cero y el resto, en plural', () => {
    expect(plural(1, 'lugar')).toBe('lugar');
    expect(plural(2, 'lugar')).toBe('lugares');
    expect(plural(0, 'lugar')).toBe('lugares');
    expect(cantidadDe(1, 'lugar')).toBe('1 lugar');
    expect(cantidadDe(2, 'lugar')).toBe('2 lugares');
    expect(cantidadDe(1234, 'proyecto')).toBe('1.234 proyectos');
  });

  test('sigue la regla simple del español', () => {
    expect(plural(2, 'proyecto')).toBe('proyectos');
    expect(plural(2, 'persona')).toBe('personas');
    expect(plural(2, 'colectivo')).toBe('colectivos');
    expect(plural(2, 'luz')).toBe('luces');
    expect(plural(2, 'mes')).toBe('meses');
  });

  test('admite un plural irregular a mano', () => {
    expect(plural(2, 'ley', 'leyes')).toBe('leyes');
    expect(cantidadDe(3, 'análisis', 'análisis')).toBe('3 análisis');
    expect(cantidadDe(1, 'análisis', 'análisis')).toBe('1 análisis');
  });
});

describe('textoCupo', () => {
  test('dice cuántos lugares están ocupados, con el número en texto', () => {
    expect(textoCupo(2, 3)).toBe('2 de 3 lugares ocupados');
    expect(textoCupo(0, 2)).toBe('0 de 2 lugares ocupados');
    expect(textoCupo(3, 3)).toBe('3 de 3 lugares ocupados');
  });

  test('concuerda con el cupo cuando es uno', () => {
    expect(textoCupo(0, 1)).toBe('0 de 1 lugar ocupado');
    expect(textoCupo(1, 1)).toBe('1 de 1 lugar ocupado');
  });

  test('un perfil sin cupo (null en el backend) no tiene tope', () => {
    expect(textoCupo(2, null)).toBe('2 lugares ocupados, sin límite');
    expect(textoCupo(1, undefined)).toBe('1 lugar ocupado, sin límite');
  });
});

describe('textoTramo', () => {
  test('dice qué tramo se ve, con el sustantivo', () => {
    expect(textoTramo({ desde: 1, hasta: 12, total: 57 }, 'proyecto')).toBe(
      'Mostrando 1 a 12 de 57 proyectos'
    );
    expect(textoTramo({ desde: 1, hasta: 1, total: 1 }, 'proyecto')).toBe(
      'Mostrando 1 a 1 de 1 proyecto'
    );
  });
});

describe('textoCompromiso', () => {
  test('arma «10 horas por semana» con la unidad del backend', () => {
    expect(textoCompromiso({ cantidad: 10, unidad: 'HORAS_SEMANALES' })).toBe(
      '10 horas por semana'
    );
    expect(textoCompromiso({ cantidad: 1, unidad: 'HORAS_TOTALES' })).toBe('1 hora en total');
    expect(textoCompromiso({ cantidad: 8, unidad: 'HORAS_MENSUALES' })).toBe('8 horas por mes');
  });

  test('sin datos o con una unidad que no existe devuelve texto vacío', () => {
    expect(textoCompromiso()).toBe('');
    expect(textoCompromiso({ cantidad: 5, unidad: 'DIAS' })).toBe('');
    expect(textoCompromiso({ cantidad: 5, unidad: 'constructor' })).toBe('');
    expect(textoCompromiso({ unidad: 'HORAS_TOTALES' })).toBe('');
  });
});

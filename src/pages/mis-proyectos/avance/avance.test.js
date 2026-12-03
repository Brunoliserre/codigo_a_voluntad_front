import { describe, expect, test } from 'vitest';
import {
  AVISO_DEL_ULTIMO_LOGRO,
  MENSAJES,
  aCambiosDeLogro,
  avisoDePorcentajeMenor,
  consecuenciasDeFinalizar,
  diaDeUnaFecha,
  esElUltimo,
  esquemaDeLogro,
  fechaParaLaApi,
  hayCambiosDeLogro,
  notaDeBorrarUnLogro,
  textoDeLogroCargado,
  valoresDeLogro,
} from './avance.js';

const logro = (cambios = {}) => ({
  id: 'logro-1',
  descripcion: 'Carga de donaciones desde el celular',
  porcentajeConcrecion: 60,
  fecha: '2026-11-12T12:00:00-03:00',
  ...cambios,
});

const ANTERIOR = logro({ id: 'logro-0', descripcion: 'Maqueta', porcentajeConcrecion: 40 });

describe('fechas', () => {
  test('el día de una fecha es el de Buenos Aires, aunque en UTC ya sea otro', () => {
    // 23:30 en Buenos Aires del 12 es 02:30 UTC del 13
    expect(diaDeUnaFecha('2026-11-12T23:30:00-03:00')).toBe('2026-11-12');
    expect(diaDeUnaFecha('2026-11-12T02:30:00-03:00')).toBe('2026-11-12');
  });

  test('sin fecha no hay día', () => {
    expect(diaDeUnaFecha(null)).toBe('');
    expect(diaDeUnaFecha(undefined)).toBe('');
  });

  test('la fecha para la API va al mediodía de Argentina: el día se ve igual en cualquier zona', () => {
    expect(fechaParaLaApi('2026-11-12')).toBe('2026-11-12T12:00:00-03:00');
    expect(diaDeUnaFecha(fechaParaLaApi('2026-11-12'))).toBe('2026-11-12');
  });

  test('sin día no hay fecha: la API toma la de hoy', () => {
    expect(fechaParaLaApi('')).toBeUndefined();
  });
});

describe('valoresDeLogro y esquemaDeLogro', () => {
  test('toma los campos del logro como los escribe la persona', () => {
    expect(valoresDeLogro(logro())).toEqual({
      descripcion: 'Carga de donaciones desde el celular',
      porcentaje: '60',
      fecha: '2026-11-12',
    });
  });

  const mensajes = (valores) => {
    const resultado = esquemaDeLogro.safeParse(valores);
    return resultado.success
      ? {}
      : Object.fromEntries(resultado.error.issues.map((i) => [i.path.join('.'), i.message]));
  };

  test('un logro completo es válido, con o sin fecha', () => {
    expect(mensajes({ descripcion: 'Algo', porcentaje: '50', fecha: '' })).toEqual({});
    expect(mensajes({ descripcion: 'Algo', porcentaje: '0', fecha: '2026-11-12' })).toEqual({});
    expect(mensajes({ descripcion: 'Algo', porcentaje: '100', fecha: '' })).toEqual({});
  });

  test('un porcentaje con coma decimal es válido', () => {
    expect(mensajes({ descripcion: 'Algo', porcentaje: '42,5', fecha: '' })).toEqual({});
  });

  test.each(['', '  '])('sin descripción (%j) pide escribir qué se logró', (descripcion) => {
    expect(mensajes({ descripcion, porcentaje: '50', fecha: '' })).toEqual({
      descripcion: MENSAJES.descripcion,
    });
  });

  test.each(['', 'abc', '101', '-5', '50%'])('el porcentaje %j se rechaza', (porcentaje) => {
    expect(mensajes({ descripcion: 'Algo', porcentaje, fecha: '' })).toEqual({
      porcentaje: MENSAJES.porcentaje,
    });
  });
});

describe('aCambiosDeLogro: el cuerpo del PATCH', () => {
  const valores = (cambios = {}) => ({ ...valoresDeLogro(logro()), ...cambios });

  test('sin tocar nada no hay cambios', () => {
    expect(aCambiosDeLogro(valores(), logro())).toEqual({});
    expect(hayCambiosDeLogro(valores(), logro())).toBe(false);
  });

  test('manda solo lo que cambió', () => {
    expect(aCambiosDeLogro(valores({ porcentaje: '70' }), logro())).toEqual({
      porcentajeConcrecion: 70,
    });
    expect(aCambiosDeLogro(valores({ descripcion: ' Otra cosa ' }), logro())).toEqual({
      descripcion: 'Otra cosa',
    });
  });

  test('una fecha nueva va al mediodía de Argentina', () => {
    expect(aCambiosDeLogro(valores({ fecha: '2026-11-20' }), logro())).toEqual({
      fecha: '2026-11-20T12:00:00-03:00',
    });
  });

  test('una fecha vaciada no se manda', () => {
    expect(aCambiosDeLogro(valores({ fecha: '' }), logro())).toEqual({});
  });

  test('los espacios de los costados no cuentan como un cambio', () => {
    expect(
      aCambiosDeLogro(valores({ descripcion: '  Carga de donaciones desde el celular  ' }), logro())
    ).toEqual({});
  });

  test('un porcentaje con coma decimal se manda como número', () => {
    expect(aCambiosDeLogro(valores({ porcentaje: '62,5' }), logro())).toEqual({
      porcentajeConcrecion: 62.5,
    });
  });
});

describe('esElUltimo', () => {
  test('el último del arreglo es el que da el avance', () => {
    const logros = [ANTERIOR, logro()];
    expect(esElUltimo(logros, logro())).toBe(true);
    expect(esElUltimo(logros, ANTERIOR)).toBe(false);
    expect(esElUltimo([], logro())).toBe(false);
  });
});

describe('avisoDePorcentajeMenor', () => {
  test('menos que el avance actual: avisa a cuánto baja', () => {
    expect(avisoDePorcentajeMenor('40', 60)).toBe(
      'Es menos que el avance actual (60 %). Si lo guardás, el avance del proyecto baja a 40 %.'
    );
  });

  test.each(['60', '70', '', 'abc', '101'])('con %j no hay nada que avisar', (escrito) => {
    expect(avisoDePorcentajeMenor(escrito, 60)).toBeNull();
  });
});

describe('notaDeBorrarUnLogro', () => {
  test('el último: el avance pasa a ser el del logro anterior', () => {
    expect(notaDeBorrarUnLogro([ANTERIOR, logro()], logro())).toBe(
      'El avance del proyecto pasa a ser el del logro anterior (40 %).'
    );
  });

  test('el único: el avance vuelve a 0 %', () => {
    expect(notaDeBorrarUnLogro([logro()], logro())).toBe('El avance del proyecto vuelve a 0 %.');
  });

  test('uno que no es el último: el avance no cambia y no hay nota', () => {
    expect(notaDeBorrarUnLogro([ANTERIOR, logro()], ANTERIOR)).toBeNull();
  });
});

describe('textos', () => {
  test('el toast de un logro cargado dice el avance', () => {
    expect(textoDeLogroCargado(60)).toBe('Cargaste el logro. El avance del proyecto es 60 %.');
  });

  test('las consecuencias de finalizar: la de las pendientes va solo si hay', () => {
    expect(consecuenciasDeFinalizar(0)).toEqual([
      'Se cierra la convocatoria y no se reciben más postulaciones.',
      'El proyecto queda como finalizado, con sus logros a la vista.',
    ]);
    expect(consecuenciasDeFinalizar(1)[1]).toBe('La postulación pendiente se cierra sin aceptar.');
    expect(consecuenciasDeFinalizar(4)[1]).toBe(
      'Las 4 postulaciones pendientes se cierran sin aceptar.'
    );
  });

  test('el aviso de cargar antes el último logro es el de la decisión 50', () => {
    expect(AVISO_DEL_ULTIMO_LOGRO).toBe(
      'Si querés dejar un último logro, como «Sistema en producción», cargalo antes de finalizar: después los logros ya no cambian.'
    );
  });
});

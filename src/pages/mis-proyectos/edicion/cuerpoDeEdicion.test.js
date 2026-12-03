import { describe, expect, test } from 'vitest';
import { aCambios, hayCambios, valoresDeProyecto } from './cuerpoDeEdicion.js';

const proyecto = {
  titulo: 'Sistema de turnos',
  descripcion: 'Para el comedor',
  enlaceSistema: 'https://turnos.example.org',
  enlaceCodigoFuente: null,
};

const valores = (cambios = {}) => ({ ...valoresDeProyecto(proyecto), ...cambios });

describe('valoresDeProyecto', () => {
  test('toma los cuatro campos del proyecto, con los enlaces que no tiene como texto vacío', () => {
    expect(valoresDeProyecto(proyecto)).toEqual({
      titulo: 'Sistema de turnos',
      descripcion: 'Para el comedor',
      enlaceSistema: 'https://turnos.example.org',
      enlaceCodigoFuente: '',
    });
  });

  test('un proyecto sin enlaces ni descripción no deja campos undefined', () => {
    expect(valoresDeProyecto({ titulo: 'A' })).toEqual({
      titulo: 'A',
      descripcion: '',
      enlaceSistema: '',
      enlaceCodigoFuente: '',
    });
  });
});

describe('aCambios: el cuerpo del PATCH', () => {
  test('sin tocar nada no hay cambios', () => {
    expect(aCambios(valores(), proyecto)).toEqual({});
    expect(hayCambios(valores(), proyecto)).toBe(false);
  });

  test('manda solo lo que cambió', () => {
    expect(aCambios(valores({ titulo: 'Agenda del comedor' }), proyecto)).toEqual({
      titulo: 'Agenda del comedor',
    });
    expect(
      aCambios(
        valores({ descripcion: 'Otra', enlaceCodigoFuente: 'https://git.example.org/x' }),
        proyecto
      )
    ).toEqual({ descripcion: 'Otra', enlaceCodigoFuente: 'https://git.example.org/x' });
  });

  test('un enlace que se vacía se borra: se manda null', () => {
    expect(aCambios(valores({ enlaceSistema: '' }), proyecto)).toEqual({ enlaceSistema: null });
    expect(aCambios(valores({ enlaceSistema: '   ' }), proyecto)).toEqual({ enlaceSistema: null });
  });

  test('un enlace que ya estaba vacío y sigue vacío no se manda', () => {
    expect(aCambios(valores({ enlaceCodigoFuente: '  ' }), proyecto)).toEqual({});
  });

  test('los espacios de los costados no cuentan como un cambio y no se mandan', () => {
    expect(aCambios(valores({ titulo: '  Sistema de turnos  ' }), proyecto)).toEqual({});
    expect(aCambios(valores({ titulo: '  Agenda  ' }), proyecto)).toEqual({ titulo: 'Agenda' });
  });

  test('volver a escribir lo que había deja de ser un cambio', () => {
    const editado = valores({ titulo: 'Otro título' });
    expect(hayCambios(editado, proyecto)).toBe(true);
    expect(hayCambios({ ...editado, titulo: 'Sistema de turnos' }, proyecto)).toBe(false);
  });
});

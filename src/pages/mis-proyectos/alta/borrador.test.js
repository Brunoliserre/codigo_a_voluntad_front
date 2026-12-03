import { afterEach, describe, expect, test, vi } from 'vitest';
import { perfilVacio, valoresVacios } from './esquemaDeAlta.js';
import { borrarBorrador, claveDeBorrador, guardarBorrador, leerBorrador } from './borrador.js';

const CLAVE = claveDeBorrador('colectivo-1');

afterEach(() => {
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('borrador del alta', () => {
  test('hay un borrador por colectivo', () => {
    expect(claveDeBorrador('a')).not.toBe(claveDeBorrador('b'));
  });

  test('sin nada guardado no hay borrador', () => {
    expect(leerBorrador(CLAVE)).toBeNull();
  });

  test('lo que se guarda se lee igual', () => {
    const valores = {
      ...valoresVacios(),
      titulo: 'Turnos',
      perfiles: [{ ...perfilVacio(), nombre: 'Back-end', modalidades: ['GRATUITA'], cupo: '2' }],
      busquedaHasta: '2026-12-31',
    };

    guardarBorrador(CLAVE, valores);

    expect(leerBorrador(CLAVE)).toEqual(valores);
  });

  test('borrarlo lo saca', () => {
    guardarBorrador(CLAVE, { ...valoresVacios(), titulo: 'Turnos' });
    borrarBorrador(CLAVE);

    expect(leerBorrador(CLAVE)).toBeNull();
  });

  test('un borrador roto o de otra versión se completa con los valores vacíos, sin campos undefined', () => {
    window.sessionStorage.setItem(
      CLAVE,
      JSON.stringify({
        titulo: 'Turnos',
        perfiles: [{ nombre: 'Back', modalidades: 'no es lista' }],
      })
    );

    expect(leerBorrador(CLAVE)).toEqual({
      ...valoresVacios(),
      titulo: 'Turnos',
      perfiles: [{ ...perfilVacio(), nombre: 'Back' }],
    });
  });

  test.each(['no es json', 'null', '42', '[]'])(
    'un contenido ilegible (%s) no rompe nada',
    (contenido) => {
      window.sessionStorage.setItem(CLAVE, contenido);

      const borrador = leerBorrador(CLAVE);
      expect(borrador === null || borrador.perfiles.length === 1).toBe(true);
    }
  );

  test('sin sessionStorage la pantalla anda igual: no tira al leer, guardar ni borrar', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });

    expect(leerBorrador(CLAVE)).toBeNull();
    expect(() => guardarBorrador(CLAVE, valoresVacios())).not.toThrow();
    expect(() => borrarBorrador(CLAVE)).not.toThrow();
  });
});

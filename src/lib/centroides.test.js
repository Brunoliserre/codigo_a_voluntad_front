import { describe, expect, test } from 'vitest';
import { provincias } from '../mocks/fixtures/ubicaciones.js';
import { CENTROIDES, LIMITES_DE_ARGENTINA, centroideDe } from './centroides.js';

describe('centroides de las provincias (N-403, D24)', () => {
  test('cubre las 24 jurisdicciones de GET /provincias, por su id de Geo, y ninguna de más', () => {
    expect(provincias).toHaveLength(24);
    expect(Object.keys(CENTROIDES).sort()).toEqual(provincias.map((p) => p.id).sort());
  });

  test('cada centroide es [latitud, longitud] dentro de los límites de Argentina', () => {
    const [[sur, oeste], [norte, este]] = LIMITES_DE_ARGENTINA;
    for (const provincia of provincias) {
      const centroide = centroideDe(provincia.id);
      expect(centroide, provincia.nombre).toHaveLength(2);
      const [latitud, longitud] = centroide;
      expect(latitud, provincia.nombre).toBeGreaterThanOrEqual(sur);
      expect(latitud, provincia.nombre).toBeLessThanOrEqual(norte);
      expect(longitud, provincia.nombre).toBeGreaterThanOrEqual(oeste);
      expect(longitud, provincia.nombre).toBeLessThanOrEqual(este);
    }
  });

  test('no hay dos provincias en el mismo punto', () => {
    const puntos = Object.values(CENTROIDES).map((punto) => punto.join(','));
    expect(new Set(puntos).size).toBe(puntos.length);
  });

  test('los ids llevan el cero adelante, como los manda la API', () => {
    expect(centroideDe('02')).not.toBeNull();
    expect(centroideDe('06')).not.toBeNull();
    expect(centroideDe('2')).toBeNull();
  });

  test('un id que no existe, o heredado de Object, no tiene centroide', () => {
    expect(centroideDe('99')).toBeNull();
    expect(centroideDe('toString')).toBeNull();
    expect(centroideDe(undefined)).toBeNull();
  });
});

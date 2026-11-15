import { describe, expect, test } from 'vitest';
import {
  MAX_CASILLAS,
  SALTO,
  calcularCasillas,
  conPagina,
  enlaceAPagina,
  leerPagina,
  limitarPagina,
  paginaCorregida,
  tramoDe,
} from './paginas.js';

describe('calcularCasillas', () => {
  test('1 página: una sola casilla', () => {
    expect(calcularCasillas(1, 1)).toEqual([1]);
  });

  test('2 páginas: las dos, sea cual sea la actual', () => {
    expect(calcularCasillas(1, 2)).toEqual([1, 2]);
    expect(calcularCasillas(2, 2)).toEqual([1, 2]);
  });

  test('7 páginas: caben todas, sin saltos', () => {
    for (const actual of [1, 4, 7]) {
      expect(calcularCasillas(actual, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    }
  });

  test('8 páginas: ya hay un salto en cada posición de la actual', () => {
    expect(calcularCasillas(1, 8)).toEqual([1, 2, 3, 4, 5, SALTO, 8]);
    expect(calcularCasillas(4, 8)).toEqual([1, 2, 3, 4, 5, SALTO, 8]);
    expect(calcularCasillas(5, 8)).toEqual([1, SALTO, 4, 5, 6, 7, 8]);
    expect(calcularCasillas(8, 8)).toEqual([1, SALTO, 4, 5, 6, 7, 8]);
  });

  test('9 páginas: salto al final, en los dos lados y al principio', () => {
    expect(calcularCasillas(1, 9)).toEqual([1, 2, 3, 4, 5, SALTO, 9]);
    expect(calcularCasillas(3, 9)).toEqual([1, 2, 3, 4, 5, SALTO, 9]);
    expect(calcularCasillas(4, 9)).toEqual([1, 2, 3, 4, 5, SALTO, 9]);
    expect(calcularCasillas(5, 9)).toEqual([1, SALTO, 4, 5, 6, SALTO, 9]);
    expect(calcularCasillas(6, 9)).toEqual([1, SALTO, 5, 6, 7, 8, 9]);
    expect(calcularCasillas(9, 9)).toEqual([1, SALTO, 5, 6, 7, 8, 9]);
  });

  test('50 páginas: extremos y medio', () => {
    expect(calcularCasillas(1, 50)).toEqual([1, 2, 3, 4, 5, SALTO, 50]);
    expect(calcularCasillas(25, 50)).toEqual([1, SALTO, 24, 25, 26, SALTO, 50]);
    expect(calcularCasillas(46, 50)).toEqual([1, SALTO, 45, 46, 47, SALTO, 50]);
    expect(calcularCasillas(47, 50)).toEqual([1, SALTO, 46, 47, 48, 49, 50]);
    expect(calcularCasillas(48, 50)).toEqual([1, SALTO, 46, 47, 48, 49, 50]);
    expect(calcularCasillas(50, 50)).toEqual([1, SALTO, 46, 47, 48, 49, 50]);
  });

  test('nunca pasa de 7 casillas y siempre incluye la primera, la última y la actual', () => {
    for (const total of [1, 2, 3, 6, 7, 8, 9, 10, 11, 20, 50, 200]) {
      for (let actual = 1; actual <= total; actual++) {
        const casillas = calcularCasillas(actual, total);
        expect(casillas.length).toBeLessThanOrEqual(MAX_CASILLAS);
        expect(casillas).toContain(1);
        expect(casillas).toContain(total);
        expect(casillas).toContain(actual);
      }
    }
  });

  test('las páginas van en orden creciente y un salto solo reemplaza páginas que se omiten', () => {
    for (const total of [8, 9, 10, 20, 50]) {
      for (let actual = 1; actual <= total; actual++) {
        const casillas = calcularCasillas(actual, total);
        casillas.forEach((casilla, i) => {
          if (casilla !== SALTO) return;
          const antes = casillas[i - 1];
          const despues = casillas[i + 1];
          expect(despues - antes).toBeGreaterThan(1);
        });
        const numeros = casillas.filter((casilla) => casilla !== SALTO);
        expect(numeros).toEqual([...numeros].sort((a, b) => a - b));
      }
    }
  });

  test('una actual fuera de rango se limita a la última o a la primera', () => {
    expect(calcularCasillas(99, 9)).toEqual(calcularCasillas(9, 9));
    expect(calcularCasillas(0, 9)).toEqual(calcularCasillas(1, 9));
    expect(calcularCasillas(-4, 9)).toEqual(calcularCasillas(1, 9));
    expect(calcularCasillas(NaN, 9)).toEqual(calcularCasillas(1, 9));
  });

  test('sin páginas no hay casillas', () => {
    expect(calcularCasillas(1, 0)).toEqual([]);
    expect(calcularCasillas(1, -3)).toEqual([]);
  });

  test('el máximo se puede cambiar', () => {
    expect(calcularCasillas(1, 20, 5)).toEqual([1, 2, 3, SALTO, 20]);
    expect(calcularCasillas(10, 20, 5)).toEqual([1, SALTO, 10, SALTO, 20]);
    expect(calcularCasillas(1, 20, 9).length).toBe(9);
  });
});

describe('limitarPagina', () => {
  test('deja pasar una página válida', () => {
    expect(limitarPagina(3, 9)).toBe(3);
    expect(limitarPagina('3', 9)).toBe(3);
  });

  test('más allá de la última se toma la última', () => {
    expect(limitarPagina(12, 9)).toBe(9);
  });

  test('lo que no es un número válido es la primera', () => {
    expect(limitarPagina(null, 9)).toBe(1);
    expect(limitarPagina('abc', 9)).toBe(1);
    expect(limitarPagina(0, 9)).toBe(1);
    expect(limitarPagina(-2, 9)).toBe(1);
    expect(limitarPagina(undefined, 9)).toBe(1);
  });
});

describe('enlaceAPagina', () => {
  test('cambia solo la página y conserva el resto de la query', () => {
    expect(enlaceAPagina('/proyectos', '?q=huerta&perfil=back&pagina=3', 4)).toBe(
      '/proyectos?q=huerta&perfil=back&pagina=4'
    );
  });

  test('agrega la página si no estaba, también la 1', () => {
    expect(enlaceAPagina('/proyectos', '', 1)).toBe('/proyectos?pagina=1');
    expect(enlaceAPagina('/proyectos', '?q=comedor', 2)).toBe('/proyectos?q=comedor&pagina=2');
  });

  test('conserva los valores repetidos y los caracteres especiales', () => {
    expect(enlaceAPagina('/proyectos', 'perfil=back&perfil=front&q=a%20b', 2)).toBe(
      '/proyectos?perfil=back&perfil=front&q=a+b&pagina=2'
    );
  });
});

describe('leerPagina', () => {
  const de = (query) => leerPagina(new URLSearchParams(query));

  test('lee ?pagina= como entero desde 1', () => {
    expect(de('pagina=3')).toBe(3);
    expect(de('q=huerta&pagina=12')).toBe(12);
  });

  test('sin parámetro, vacío o con algo que no es un número: la 1', () => {
    expect(de('')).toBe(1);
    expect(de('pagina=')).toBe(1);
    expect(de('pagina=abc')).toBe(1);
    expect(leerPagina(undefined)).toBe(1);
  });

  test('cero y negativos suben a la 1; un decimal se trunca; no tiene tope', () => {
    expect(de('pagina=0')).toBe(1);
    expect(de('pagina=-4')).toBe(1);
    expect(de('pagina=2.7')).toBe(2);
    expect(de('pagina=9999')).toBe(9999);
  });

  test('si hay dos ?pagina=, vale la primera', () => {
    expect(de('pagina=4&pagina=8')).toBe(4);
  });
});

describe('tramoDe', () => {
  const sobre = (pagina, cantidad, total, limite = 12) => ({
    pagina,
    limite,
    total,
    totalPaginas: Math.ceil(total / limite),
    resultados: Array.from({ length: cantidad }, (_, i) => i),
  });

  test('primera, intermedia y última página', () => {
    expect(tramoDe(sobre(1, 12, 57))).toEqual({ desde: 1, hasta: 12, total: 57 });
    expect(tramoDe(sobre(3, 12, 57))).toEqual({ desde: 25, hasta: 36, total: 57 });
    expect(tramoDe(sobre(5, 9, 57))).toEqual({ desde: 49, hasta: 57, total: 57 });
  });

  test('sin sobre, sin resultados o más allá de la última: null', () => {
    expect(tramoDe(undefined)).toBeNull();
    expect(tramoDe(null)).toBeNull();
    expect(tramoDe(sobre(1, 0, 0))).toBeNull();
    expect(tramoDe(sobre(5, 0, 0))).toBeNull();
    expect(tramoDe(sobre(9, 0, 57))).toBeNull();
  });
});

describe('paginaCorregida', () => {
  test('una página que existe no se corrige', () => {
    expect(paginaCorregida({ pagina: 1, totalPaginas: 3 }, 1)).toBeNull();
    expect(paginaCorregida({ pagina: 3, totalPaginas: 3 }, 3)).toBeNull();
  });

  test('más allá de la última: la última', () => {
    expect(paginaCorregida({ pagina: 9, totalPaginas: 3 }, 9)).toBe(3);
  });

  test('con 0 resultados y ?pagina>1: la 1; con ?pagina=1 no hay nada que corregir', () => {
    expect(paginaCorregida({ pagina: 5, totalPaginas: 0 }, 5)).toBe(1);
    expect(paginaCorregida({ pagina: 1, totalPaginas: 0 }, 1)).toBeNull();
  });

  test('un sobre de otra página (el anterior, como placeholderData) no se mira', () => {
    expect(paginaCorregida({ pagina: 2, totalPaginas: 3 }, 9)).toBeNull();
    expect(paginaCorregida(undefined, 9)).toBeNull();
  });
});

describe('conPagina', () => {
  test('escribe la página y conserva el resto de la query', () => {
    const antes = new URLSearchParams('q=huerta&habilidades=a&habilidades=b&pagina=9');
    expect(conPagina(antes, 3).toString()).toBe('q=huerta&habilidades=a&habilidades=b&pagina=3');
    expect(antes.get('pagina')).toBe('9');
  });

  test('la página 1 borra el parámetro', () => {
    expect(conPagina(new URLSearchParams('orden=antiguos&pagina=5'), 1).toString()).toBe(
      'orden=antiguos'
    );
  });
});

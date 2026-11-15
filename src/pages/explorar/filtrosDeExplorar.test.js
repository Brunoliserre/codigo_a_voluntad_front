import { describe, expect, test } from 'vitest';
import {
  depurarFiltros,
  esperaElCatalogo,
  filtrosParaLaApi,
  hayFiltros,
  leerFiltros,
} from './filtrosDeExplorar.js';

const leer = (query) => leerFiltros(new URLSearchParams(query));

describe('leerFiltros: la página', () => {
  test('usa la regla común de leerPagina', () => {
    expect(leer('').pagina).toBe(1);
    expect(leer('pagina=abc').pagina).toBe(1);
    expect(leer('pagina=0').pagina).toBe(1);
    expect(leer('pagina=2.7').pagina).toBe(2);
    expect(leer('pagina=40').pagina).toBe(40);
  });
});

describe('depurarFiltros y hayFiltros', () => {
  const conocidos = ['diseno_ux_ui', 'testing_automatizado'];

  test('deja solo los códigos del catálogo y conserva el resto de los filtros', () => {
    const filtros = leer('habilidades=no_existe&habilidades=diseno_ux_ui&estado=ACTIVO');
    expect(depurarFiltros(filtros, conocidos)).toEqual({
      ...filtros,
      habilidades: ['diseno_ux_ui'],
    });
  });

  test('un código desconocido solo no cuenta como filtro', () => {
    const filtros = leer('habilidades=no_existe');
    expect(hayFiltros(filtros)).toBe(true);
    expect(hayFiltros(depurarFiltros(filtros, conocidos))).toBe(false);
  });

  test('sin catálogo no queda ninguna habilidad', () => {
    expect(depurarFiltros(leer('habilidades=diseno_ux_ui'), undefined).habilidades).toEqual([]);
  });
});

describe('filtrosParaLaApi', () => {
  test('nunca manda un código desconocido, con o sin catálogo', () => {
    const filtros = leer('habilidades=no_existe&habilidades=diseno_ux_ui');
    expect(filtrosParaLaApi(filtros, ['diseno_ux_ui']).habilidades).toEqual(['diseno_ux_ui']);
    expect(filtrosParaLaApi(filtros, undefined).habilidades).toEqual([]);
  });
});

describe('esperaElCatalogo', () => {
  test('espera solo si la URL trae habilidades y el catálogo todavía no llegó', () => {
    const con = leer('habilidades=diseno_ux_ui');
    const sin = leer('estado=ACTIVO');
    expect(esperaElCatalogo(con, { isPending: true })).toBe(true);
    expect(esperaElCatalogo(con, { isPending: false })).toBe(false);
    expect(esperaElCatalogo(sin, { isPending: true })).toBe(false);
  });
});

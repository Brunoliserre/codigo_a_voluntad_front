import { describe, expect, test } from 'vitest';
import {
  VISTAS,
  conVista,
  depurarFiltros,
  esperaElCatalogo,
  filtrosParaLaApi,
  hayFiltros,
  leerFiltros,
  rutaDeLaProvincia,
  sinFiltros,
  vistaPorDefecto,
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

describe('la vista Mapa o Lista en la URL (N-403, decisiones 65 y 74)', () => {
  const enEscritorio = (query) => leerFiltros(new URLSearchParams(query), { escritorio: true });

  test('sin parámetro u otro valor, la vista del ancho: la lista en el celular y el mapa desde 48em', () => {
    expect(vistaPorDefecto(false)).toBe(VISTAS.LISTA);
    expect(vistaPorDefecto(true)).toBe(VISTAS.MAPA);
    for (const query of ['', 'vista=satelite', 'pagina=2']) {
      expect(leer(query).vista).toBe(VISTAS.LISTA);
      expect(enEscritorio(query).vista).toBe(VISTAS.MAPA);
    }
  });

  test('`vista=lista` y `vista=mapa` valen lo mismo en cualquier ancho (los enlaces de antes siguen andando)', () => {
    expect(leer('vista=lista').vista).toBe(VISTAS.LISTA);
    expect(enEscritorio('vista=lista').vista).toBe(VISTAS.LISTA);
    expect(leer('vista=mapa').vista).toBe(VISTAS.MAPA);
    expect(enEscritorio('vista=mapa').vista).toBe(VISTAS.MAPA);
  });

  test('no es un filtro: no cuenta en hayFiltros, no viaja a la API y «Limpiar filtros» la conserva', () => {
    expect(hayFiltros(leer('vista=lista'))).toBe(false);
    expect(filtrosParaLaApi(leer('vista=lista&estado=ACTIVO'), [])).not.toHaveProperty('vista');
    expect(sinFiltros(new URLSearchParams('vista=lista&estado=ACTIVO')).toString()).toBe(
      'vista=lista'
    );
  });

  test('la página solo viaja a la API en la lista; en el mapa se pide solo el total', () => {
    expect(filtrosParaLaApi(leer('vista=mapa&pagina=3&orden=antiguos'), [])).toEqual(
      expect.objectContaining({ limite: 1 })
    );
    expect(filtrosParaLaApi(leer('vista=mapa&pagina=3&orden=antiguos'), [])).not.toHaveProperty(
      'pagina'
    );
    expect(filtrosParaLaApi(leer('vista=lista&pagina=3&orden=antiguos'), [])).toEqual(
      expect.objectContaining({ pagina: 3, orden: 'antiguos', limite: 12 })
    );
  });

  test('filtrosParaLaApi usa la vista efectiva: sin parámetro, la del ancho', () => {
    expect(filtrosParaLaApi(leer('pagina=3'), [])).toEqual(
      expect.objectContaining({ pagina: 3, limite: 12 })
    );
    expect(filtrosParaLaApi(enEscritorio('pagina=3'), [])).toEqual(
      expect.objectContaining({ limite: 1 })
    );
  });

  test('conVista escribe siempre la vista elegida y conserva los filtros y la página', () => {
    const conLista = conVista(new URLSearchParams('estado=ACTIVO&pagina=2'), VISTAS.LISTA);
    expect(conLista.toString()).toBe('estado=ACTIVO&vista=lista&pagina=2');
    expect(conVista(conLista, VISTAS.MAPA).toString()).toBe('estado=ACTIVO&vista=mapa&pagina=2');
  });

  test('rutaDeLaProvincia lleva a la lista de esa provincia, con los demás filtros y en la página 1', () => {
    const parametros = new URLSearchParams('estado=ACTIVO&provincia=02&pagina=3');
    expect(rutaDeLaProvincia('/proyectos', parametros, '14')).toBe(
      '/proyectos?estado=ACTIVO&provincia=14&vista=lista'
    );
    expect(rutaDeLaProvincia('/proyectos', new URLSearchParams(), '06')).toBe(
      '/proyectos?provincia=06&vista=lista'
    );
  });
});

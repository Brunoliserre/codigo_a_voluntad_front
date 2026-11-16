import { afterEach, describe, expect, test, vi } from 'vitest';
import html from '../../index.html?raw';
import { aplicarTema, CLAVE_TEMA, guardarTema, leerTema } from './tema.js';

// El único <script> en línea (sin src) de index.html: el que pone el tema antes de cargar el CSS.
const scriptEnLinea = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

function correrScript() {
  new Function(scriptEnLinea[0])();
}

function storageQueFalla() {
  const error = () => {
    throw new DOMException('Bloqueado', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(error);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(error);
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(error);
}

afterEach(() => {
  vi.restoreAllMocks();
  guardarTema('sistema'); // limpia la clave, el atributo y lo que haya quedado en memoria
});

describe('tema', () => {
  test('guardar «claro» u «oscuro» lo recuerda y pone data-tema en <html>', () => {
    guardarTema('oscuro');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
    expect(document.documentElement.dataset.tema).toBe('oscuro');
    expect(leerTema()).toBe('oscuro');

    guardarTema('claro');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('claro');
    expect(document.documentElement.dataset.tema).toBe('claro');
  });

  test('«sistema» borra la clave y quita el atributo', () => {
    guardarTema('oscuro');
    guardarTema('sistema');
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
    expect(leerTema()).toBe('sistema');
  });

  test('un valor guardado que no es un tema cuenta como «sistema»', () => {
    localStorage.setItem(CLAVE_TEMA, 'violeta');
    expect(leerTema()).toBe('sistema');
    aplicarTema('violeta');
    expect(document.documentElement).not.toHaveAttribute('data-tema');
  });

  test('si localStorage tira error, leer da «sistema» y guardar aplica igual sin romper', () => {
    storageQueFalla();
    expect(leerTema()).toBe('sistema');
    expect(() => guardarTema('oscuro')).not.toThrow();
    expect(document.documentElement.dataset.tema).toBe('oscuro');
  });
});

describe('script en línea de index.html', () => {
  test('hay uno solo y usa la misma clave que tema.js', () => {
    expect(scriptEnLinea).toHaveLength(1);
    expect(scriptEnLinea[0]).toContain(`'${CLAVE_TEMA}'`);
  });

  test('va en el <head>, antes de cualquier hoja de estilos y del script de React', () => {
    const posicion = html.indexOf('<script>');
    expect(posicion).toBeGreaterThan(-1);
    expect(posicion).toBeLessThan(html.indexOf('</head>'));
    for (const recurso of ['<link rel="stylesheet"', '<script type="module"']) {
      const otro = html.indexOf(recurso);
      if (otro !== -1) expect(posicion).toBeLessThan(otro);
    }
  });

  test('pone data-tema con lo guardado', () => {
    localStorage.setItem(CLAVE_TEMA, 'oscuro');
    correrScript();
    expect(document.documentElement.dataset.tema).toBe('oscuro');
  });

  test('sin elección guardada, o con un valor raro, no pone el atributo', () => {
    correrScript();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
    localStorage.setItem(CLAVE_TEMA, 'violeta');
    correrScript();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
  });

  test('si localStorage tira error, no rompe la carga', () => {
    storageQueFalla();
    expect(correrScript).not.toThrow();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
  });
});

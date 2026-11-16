import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import InterruptorDeTema from './InterruptorDeTema.jsx';
import entrada from './InterruptorDeTema.catalogo.jsx';
import { CLAVE_TEMA, CONSULTA_SISTEMA_OSCURO, guardarTema } from './tema.js';

/** Simula prefers-color-scheme con un matchMedia propio; `cambiar` dispara el evento change. */
function sistemaEn(oscuro) {
  const oyentes = new Set();
  const consulta = {
    matches: oscuro,
    media: CONSULTA_SISTEMA_OSCURO,
    addEventListener: (_tipo, oyente) => oyentes.add(oyente),
    removeEventListener: (_tipo, oyente) => oyentes.delete(oyente),
  };
  window.matchMedia = vi.fn((texto) => (texto === CONSULTA_SISTEMA_OSCURO ? consulta : null));
  return {
    oyentes,
    cambiar(valor) {
      consulta.matches = valor;
      act(() => oyentes.forEach((oyente) => oyente()));
    },
  };
}

/**
 * jsdom no mide: la pastilla mide 49 px por dentro, la perilla 20 px y su margen 2,5 px, así que la perilla recorre
 * 24 px (lo mismo que en el celular).
 */
function conMedidas() {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(49);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(2.5);
}

// jsdom trae PointerEvent: si no se dice, isPrimary es false. El primer dedo o el mouse son el puntero principal.
const PRIMARIO = { isPrimary: true };

/** Aprieta en `desde`, pasa por cada x de `recorrido` y suelta en la última. */
function arrastrar(elemento, desde, ...recorrido) {
  fireEvent.pointerDown(elemento, { ...PRIMARIO, pointerId: 1, button: 0, clientX: desde });
  for (const x of recorrido) fireEvent.pointerMove(elemento, { pointerId: 1, clientX: x });
  fireEvent.pointerUp(elemento, { pointerId: 1, button: 0, clientX: recorrido.at(-1) ?? desde });
}

afterEach(() => {
  vi.restoreAllMocks();
  delete window.matchMedia;
  guardarTema('sistema');
  localStorage.clear();
});

const interruptor = () => screen.getByRole('switch', { name: 'Modo oscuro' });

describe('InterruptorDeTema', () => {
  test('es un interruptor «Modo oscuro»; sin elección y sin matchMedia muestra claro y no guarda nada', () => {
    render(<InterruptorDeTema />);
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(interruptor()).toHaveAttribute('data-lado', 'claro');
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
  });

  test('los íconos son decorativos: el nombre es solo «Modo oscuro»', () => {
    render(<InterruptorDeTema />);
    for (const svg of interruptor().querySelectorAll('svg')) {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    }
  });

  test('sin elección sigue al sistema y reacciona cuando cambia, sin guardar', () => {
    const sistema = sistemaEn(true);
    render(<InterruptorDeTema />);
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    sistema.cambiar(false);
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    sistema.cambiar(true);
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
  });

  test('con un tema fijado ya no sigue al sistema', async () => {
    const sistema = sistemaEn(false);
    const usuario = userEvent.setup();
    render(<InterruptorDeTema />);
    await usuario.click(interruptor());
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    sistema.cambiar(true);
    sistema.cambiar(false);
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
  });

  test('tocarlo alterna, guarda y pone data-tema; parte del lado del sistema', async () => {
    sistemaEn(true);
    const usuario = userEvent.setup();
    render(<InterruptorDeTema />);
    await usuario.click(interruptor());
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('claro');
    expect(document.documentElement.dataset.tema).toBe('claro');
    await usuario.click(interruptor());
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
    expect(document.documentElement.dataset.tema).toBe('oscuro');
  });

  test('con el teclado, Enter y Espacio alternan y guardan', async () => {
    const usuario = userEvent.setup();
    render(<InterruptorDeTema />);
    await usuario.tab();
    expect(interruptor()).toHaveFocus();
    await usuario.keyboard('{Enter}');
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
    await usuario.keyboard(' ');
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('claro');
  });

  test('arrastrar la perilla hasta el otro lado cambia el tema y lo guarda', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    arrastrar(interruptor(), 100, 110, 120);
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
    expect(document.documentElement.dataset.tema).toBe('oscuro');
    // y de vuelta, desde oscuro hacia la izquierda
    arrastrar(interruptor(), 120, 110, 100);
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('claro');
  });

  test('pasar la mitad alcanza: al soltar va al lado más cercano', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    arrastrar(interruptor(), 100, 113);
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
  });

  test('un arrastre que vuelve a su lado no cambia nada', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    arrastrar(interruptor(), 100, 115, 120, 105);
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
    // el click que manda el navegador después del arrastre tampoco
    fireEvent.click(interruptor(), { detail: 1 });
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
  });

  test('el click que sigue a un arrastre no alterna otra vez', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    arrastrar(interruptor(), 100, 125);
    fireEvent.click(interruptor(), { detail: 1 });
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
    // el toque siguiente sí alterna
    fireEvent.pointerDown(interruptor(), { ...PRIMARIO, pointerId: 1, button: 0, clientX: 100 });
    fireEvent.pointerUp(interruptor(), { pointerId: 1, button: 0, clientX: 100 });
    fireEvent.click(interruptor(), { detail: 1 });
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
  });

  test('un arrastre corto (menos de 4 px) cuenta como toque', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    arrastrar(interruptor(), 100, 102, 103);
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(interruptor(), { detail: 1 });
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
  });

  test('mientras se arrastra la perilla sigue al puntero, sin pasarse de la pastilla', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    const boton = interruptor();
    // la perilla es lo primero de la pastilla; en reposo no lleva posición en línea
    const x = () => boton.firstElementChild.firstElementChild.style.getPropertyValue('--perilla-x');
    expect(x()).toBe('');
    fireEvent.pointerDown(boton, { ...PRIMARIO, pointerId: 1, button: 0, clientX: 100 });
    fireEvent.pointerMove(boton, { pointerId: 1, clientX: 110 });
    expect(boton).toHaveAttribute('data-arrastrando');
    expect(boton).toHaveAttribute('data-lado', 'claro');
    expect(x()).toBe('10px');
    fireEvent.pointerMove(boton, { pointerId: 1, clientX: 200 });
    expect(boton).toHaveAttribute('data-lado', 'oscuro');
    expect(x()).toBe('24px');
    fireEvent.pointerUp(boton, { pointerId: 1, button: 0, clientX: 200 });
    expect(boton).not.toHaveAttribute('data-arrastrando');
    expect(x()).toBe('');
  });

  test('si el navegador cancela el arrastre, no cambia nada', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    fireEvent.pointerDown(interruptor(), { ...PRIMARIO, pointerId: 1, button: 0, clientX: 100 });
    fireEvent.pointerMove(interruptor(), { pointerId: 1, clientX: 130 });
    fireEvent.pointerCancel(interruptor(), { pointerId: 1 });
    expect(interruptor()).not.toHaveAttribute('data-arrastrando');
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
  });

  test('otro puntero no toma el arrastre en curso ni lo cancela', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    const boton = interruptor();
    fireEvent.pointerDown(boton, { ...PRIMARIO, pointerId: 1, button: 0, clientX: 100 });
    fireEvent.pointerMove(boton, { pointerId: 1, clientX: 110 });
    // otro puntero mientras dura el arrastre (aunque el navegador lo marque principal): no lo reemplaza
    fireEvent.pointerDown(boton, { ...PRIMARIO, pointerId: 2, button: 0, clientX: 300 });
    fireEvent.pointerMove(boton, { pointerId: 2, clientX: 0 });
    expect(boton).toHaveAttribute('data-lado', 'claro');
    expect(boton.firstElementChild.firstElementChild.style.getPropertyValue('--perilla-x')).toBe(
      '10px'
    );
    // que el navegador cancele el otro puntero no corta el arrastre del primero
    fireEvent.pointerCancel(boton, { pointerId: 2 });
    fireEvent.lostPointerCapture(boton, { pointerId: 2 });
    expect(boton).toHaveAttribute('data-arrastrando');
    fireEvent.pointerMove(boton, { pointerId: 1, clientX: 125 });
    fireEvent.pointerUp(boton, { pointerId: 1, button: 0, clientX: 125 });
    expect(boton).toHaveAttribute('aria-checked', 'true');
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
  });

  test('un puntero que no es el principal no arrastra', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    fireEvent.pointerDown(interruptor(), { pointerId: 3, button: 0, clientX: 100 });
    fireEvent.pointerMove(interruptor(), { pointerId: 3, clientX: 130 });
    expect(interruptor()).not.toHaveAttribute('data-arrastrando');
  });

  test('si se pierde la captura del puntero, el arrastre se corta sin cambiar nada', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    fireEvent.pointerDown(interruptor(), { ...PRIMARIO, pointerId: 1, button: 0, clientX: 100 });
    fireEvent.pointerMove(interruptor(), { pointerId: 1, clientX: 130 });
    expect(interruptor()).toHaveAttribute('data-arrastrando');
    fireEvent.lostPointerCapture(interruptor(), { pointerId: 1 });
    expect(interruptor()).not.toHaveAttribute('data-arrastrando');
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
  });

  test('el click tras un arrastre solo se ignora si llega enseguida; Enter y Espacio no se afectan', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      conMedidas();
      render(<InterruptorDeTema />);
      // un click que llega 1 s después del arrastre es otro toque: alterna
      arrastrar(interruptor(), 100, 125);
      expect(interruptor()).toHaveAttribute('aria-checked', 'true');
      vi.advanceTimersByTime(1000);
      fireEvent.click(interruptor(), { detail: 1 });
      expect(interruptor()).toHaveAttribute('aria-checked', 'false');
      // Enter o Espacio (click con detail 0) justo después de un arrastre alternan
      arrastrar(interruptor(), 100, 125);
      expect(interruptor()).toHaveAttribute('aria-checked', 'true');
      fireEvent.click(interruptor(), { detail: 0 });
      expect(interruptor()).toHaveAttribute('aria-checked', 'false');
      // y el click del navegador dentro de los 300 ms se sigue ignorando
      arrastrar(interruptor(), 100, 125);
      vi.advanceTimersByTime(100);
      fireEvent.click(interruptor(), { detail: 1 });
      expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    } finally {
      vi.useRealTimers();
    }
  });

  test('compactoHasta="tableta" llega al botón para el estilo', () => {
    render(<InterruptorDeTema compactoHasta="tableta" />);
    expect(interruptor()).toHaveAttribute('data-compacto-hasta', 'tableta');
  });

  test('el botón derecho del mouse no arrastra', () => {
    conMedidas();
    render(<InterruptorDeTema />);
    fireEvent.pointerDown(interruptor(), { ...PRIMARIO, pointerId: 1, button: 2, clientX: 100 });
    fireEvent.pointerMove(interruptor(), { pointerId: 1, clientX: 130 });
    expect(interruptor()).not.toHaveAttribute('data-arrastrando');
  });

  test('arranca con lo guardado', () => {
    sistemaEn(false);
    localStorage.setItem(CLAVE_TEMA, 'oscuro');
    render(<InterruptorDeTema />);
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
  });

  test('si localStorage tira error no se rompe: el tema se aplica y el interruptor cambia', async () => {
    const error = () => {
      throw new DOMException('Bloqueado', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(error);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(error);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(error);
    const usuario = userEvent.setup();
    render(<InterruptorDeTema />);
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    await usuario.click(interruptor());
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.tema).toBe('oscuro');
  });

  test('dos interruptores en la página quedan iguales', async () => {
    const usuario = userEvent.setup();
    render(
      <>
        <InterruptorDeTema />
        <InterruptorDeTema />
      </>
    );
    const [primero, segundo] = screen.getAllByRole('switch', { name: 'Modo oscuro' });
    await usuario.click(primero);
    expect(segundo).toHaveAttribute('aria-checked', 'true');
  });

  test('deja de escuchar al sistema al desmontarse', () => {
    const sistema = sistemaEn(false);
    const { unmount } = render(<InterruptorDeTema />);
    expect(sistema.oyentes.size).toBeGreaterThan(0);
    unmount();
    expect(sistema.oyentes.size).toBe(0);
  });

  test('las muestras del catálogo se dibujan', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { unmount } = render(<Render />);
      expect(interruptor()).toBeInTheDocument();
      unmount();
    }
  });
});

describe('InterruptorDeTema con otra pestaña', () => {
  const avisarCambio = (key) =>
    act(() => window.dispatchEvent(new StorageEvent('storage', { key })));

  test('sigue el tema que guardó otra pestaña', () => {
    render(<InterruptorDeTema />);
    localStorage.setItem(CLAVE_TEMA, 'oscuro');
    avisarCambio(CLAVE_TEMA);
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.tema).toBe('oscuro');
  });

  test('con localStorage.clear() en otra pestaña vuelve a seguir al sistema', () => {
    sistemaEn(true);
    guardarTema('claro');
    render(<InterruptorDeTema />);
    expect(interruptor()).toHaveAttribute('aria-checked', 'false');
    localStorage.clear();
    avisarCambio(null);
    expect(interruptor()).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement).not.toHaveAttribute('data-tema');
  });
});

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import VolverArriba, { UMBRAL } from './VolverArriba.jsx';
import entrada from './VolverArriba.catalogo.jsx';

// IntersectionObserver falso: guarda el callback para simular que el centinela sale o entra del margen.
let observadores = [];
class ObservadorFalso {
  constructor(callback, opciones) {
    this.callback = callback;
    this.opciones = opciones;
    this.observados = [];
    observadores.push(this);
  }
  observe(elemento) {
    this.observados.push(elemento);
  }
  disconnect() {
    this.observados = [];
  }
  unobserve() {}
  takeRecords() {
    return [];
  }
}

function centinelaEn(isIntersecting) {
  const [observador] = observadores;
  act(() => {
    observador.callback([{ isIntersecting, target: observador.observados[0] }]);
  });
}

function montar() {
  return render(
    <>
      <main id="contenido" tabIndex={-1}>
        <h1>Explorar proyectos</h1>
        <a href="/proyectos/1">Huerta comunitaria</a>
      </main>
      <VolverArriba />
    </>
  );
}

const boton = () => screen.getByRole('button', { name: 'Volver arriba', hidden: true });

beforeEach(() => {
  observadores = [];
  vi.stubGlobal('IntersectionObserver', ObservadorFalso);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('VolverArriba', () => {
  test('observa un centinela con el margen de dos altos de pantalla', () => {
    montar();

    expect(observadores).toHaveLength(1);
    expect(observadores[0].opciones.rootMargin).toBe(`${UMBRAL} 0px 0px 0px`);
    expect(observadores[0].observados[0]).toBeInstanceOf(HTMLElement);
  });

  test('arriba está oculto y no se puede enfocar', async () => {
    const user = userEvent.setup();
    montar();
    centinelaEn(true);

    expect(boton()).toHaveAttribute('inert');
    expect(boton()).toHaveAttribute('tabindex', '-1');

    await user.tab();
    expect(screen.getByRole('link', { name: 'Huerta comunitaria' })).toHaveFocus();
    await user.tab();
    expect(boton()).not.toHaveFocus();
  });

  test('aparece al pasar el umbral y se vuelve a ocultar arriba', async () => {
    const user = userEvent.setup();
    montar();

    centinelaEn(false);
    expect(boton()).not.toHaveAttribute('inert');
    expect(boton()).not.toHaveAttribute('tabindex');
    await user.tab();
    await user.tab();
    expect(boton()).toHaveFocus();

    centinelaEn(true);
    expect(boton()).toHaveAttribute('inert');
    // Tenía el foco: no se pierde en el <body>, pasa al contenido.
    expect(screen.getByRole('main')).toHaveFocus();
  });

  test('al tocarlo lleva la vista arriba con desplazamiento suave y el foco al main', async () => {
    const user = userEvent.setup();
    montar();
    centinelaEn(false);

    await user.click(boton());

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(screen.getByRole('main')).toHaveFocus();
  });

  test('con «reducir movimiento» lleva la vista arriba sin animación', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('matchMedia', (consulta) => ({
      matches: consulta === '(prefers-reduced-motion: reduce)',
      media: consulta,
      addEventListener() {},
      removeEventListener() {},
    }));
    montar();
    centinelaEn(false);

    await user.click(boton());

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  test('acepta otro destino y le da tabindex si no tiene', async () => {
    const user = userEvent.setup();
    render(
      <>
        <section id="lista" aria-label="Lista" />
        <VolverArriba destino="lista" />
      </>
    );
    centinelaEn(false);

    await user.click(boton());

    const lista = screen.getByRole('region', { name: 'Lista' });
    expect(lista).toHaveAttribute('tabindex', '-1');
    expect(lista).toHaveFocus();
  });

  test('deja de observar al desmontarse', () => {
    const { unmount } = montar();
    unmount();
    expect(observadores[0].observados).toHaveLength(0);
  });

  test('la muestra del catálogo está a la vista, sin centinela', () => {
    const Render = entrada.variantes[0].render;
    render(<Render />);

    expect(screen.getByRole('button', { name: 'Volver arriba' })).not.toHaveAttribute('inert');
    expect(observadores).toHaveLength(0);
  });
});

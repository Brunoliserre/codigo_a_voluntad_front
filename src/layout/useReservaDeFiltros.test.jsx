import { act, render } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import useReservaDeFiltros from './useReservaDeFiltros.js';

// ResizeObserver falso: guarda el aviso y lo que observa, para dispararlo a mano.
let observadores;
class ResizeObserverFalso {
  constructor(aviso) {
    this.aviso = aviso;
    this.observados = [];
    this.desconectado = false;
    observadores.push(this);
  }
  observe(nodo) {
    this.observados.push(nodo);
  }
  disconnect() {
    this.desconectado = true;
  }
}

// jsdom no calcula cajas: cada nodo dice su alto por data-alto.
function conAlto(nodo) {
  return { height: Number(nodo.dataset.alto ?? 0) };
}

function Pantalla({ pegado = 'principal', conAlternativo = false }) {
  const [pantalla, setPantalla] = useState(null);
  const [principal, setPrincipal] = useState(null);
  const [alternativo, setAlternativo] = useState(null);
  useReservaDeFiltros(pantalla, principal, conAlternativo ? alternativo : null);
  return (
    <div ref={setPantalla} data-testid="pantalla">
      <div
        ref={setAlternativo}
        data-testid="alternativo"
        data-alto="230"
        style={{ position: pegado === 'alternativo' ? 'sticky' : 'static' }}
      >
        <form
          ref={setPrincipal}
          role="search"
          aria-label="Buscar"
          data-alto="150"
          style={{ position: pegado === 'principal' ? 'sticky' : 'static' }}
        />
      </div>
      <p>Resultados</p>
    </div>
  );
}

describe('useReservaDeFiltros', () => {
  beforeEach(() => {
    observadores = [];
    vi.stubGlobal('ResizeObserver', ResizeObserverFalso);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
      return conAlto(this);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test('publica en la pantalla el alto de lo que está pegado, no en <html>', () => {
    const { getByTestId } = render(<Pantalla />);
    expect(getByTestId('pantalla').style.getPropertyValue('--reserva-filtros')).toBe('150px');
    expect(document.documentElement.style.getPropertyValue('--reserva-filtros')).toBe('');
  });

  test('si nada está pegado (alto chico o texto grande), la reserva es 0px', () => {
    const { getByTestId } = render(<Pantalla pegado="ninguno" />);
    expect(getByTestId('pantalla').style.getPropertyValue('--reserva-filtros')).toBe('0px');
  });

  test('con dos candidatos cuenta el que está pegado (en Explorar, la franja desde 48em)', () => {
    const { getByTestId } = render(<Pantalla pegado="alternativo" conAlternativo />);
    expect(getByTestId('pantalla').style.getPropertyValue('--reserva-filtros')).toBe('230px');
    expect(observadores.at(-1).observados).toEqual([
      getByTestId('alternativo').querySelector('form'),
      getByTestId('alternativo'),
    ]);
  });

  test('se recalcula cuando lo que flota cambia de alto y cuando cambia la ventana', () => {
    const { getByTestId } = render(<Pantalla />);
    const pantalla = getByTestId('pantalla');
    const formulario = pantalla.querySelector('form');

    formulario.dataset.alto = '200';
    act(() => observadores.at(-1).aviso());
    expect(pantalla.style.getPropertyValue('--reserva-filtros')).toBe('200px');

    // El corte de alto chico lo devuelve al flujo sin cambiarle el alto: avisa el resize de la ventana
    formulario.style.position = 'static';
    act(() => window.dispatchEvent(new Event('resize')));
    expect(pantalla.style.getPropertyValue('--reserva-filtros')).toBe('0px');
  });

  test('al desmontar deja de observar y quita la variable', () => {
    const { getByTestId, unmount } = render(<Pantalla />);
    const pantalla = getByTestId('pantalla');
    const observador = observadores.at(-1);
    unmount();
    expect(observador.desconectado).toBe(true);
    expect(pantalla.style.getPropertyValue('--reserva-filtros')).toBe('');
  });

  test('sin ResizeObserver no publica nada y el CSS usa su respaldo', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { getByTestId } = render(<Pantalla />);
    expect(getByTestId('pantalla').style.getPropertyValue('--reserva-filtros')).toBe('');
  });
});

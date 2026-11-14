import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import Toast from './Toast.jsx';
import ToastProvider from './ToastProvider.jsx';
import useToast from './useToast.js';
import entrada from './Toast.catalogo.jsx';

function Pantalla() {
  const { mostrar, cerrar } = useToast();
  return (
    <main>
      <button type="button" onClick={() => mostrar('Postulación enviada')}>
        Postularme a Frontend
      </button>
      <button type="button" onClick={() => mostrar('Retiraste tu postulación')}>
        Retirar postulación
      </button>
      <button type="button" onClick={() => cerrar()}>
        Cerrar desde la pantalla
      </button>
    </main>
  );
}

function montar() {
  const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
  render(
    <ToastProvider>
      <Pantalla />
    </ToastProvider>
  );
  return user;
}

const avanzar = (ms) => act(() => vi.advanceTimersByTime(ms));

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Testing Library solo reconoce los relojes falsos de Jest: sin esto, cada interacción espera un setTimeout
    // que nunca llega. Con `jest.advanceTimersByTime` a mano, avanza el reloj falso de Vitest.
    vi.stubGlobal('jest', { advanceTimersByTime: (ms) => vi.advanceTimersByTime(ms) });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  test('la región viva existe vacía antes del primer aviso', () => {
    montar();

    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toBeEmptyDOMElement();
  });

  test('aparece en la región viva sin robar el foco', async () => {
    const user = montar();
    const boton = screen.getByRole('button', { name: 'Postularme a Frontend' });

    await user.click(boton);

    expect(screen.getByRole('status')).toHaveTextContent('Postulación enviada');
    expect(boton).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Deshacer' })).not.toBeInTheDocument();
  });

  test('se va solo a los 6 segundos', async () => {
    const user = montar();

    await user.click(screen.getByRole('button', { name: 'Postularme a Frontend' }));
    await avanzar(5999);
    expect(screen.getByText('Postulación enviada')).toBeInTheDocument();
    await avanzar(1);

    expect(screen.queryByText('Postulación enviada')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  test('el puntero encima pausa el tiempo y al salir sigue con lo que le quedaba', async () => {
    const user = montar();

    await user.click(screen.getByRole('button', { name: 'Postularme a Frontend' }));
    await avanzar(2000);
    await user.hover(screen.getByText('Postulación enviada'));
    await avanzar(20000);
    expect(screen.getByText('Postulación enviada')).toBeInTheDocument();

    await user.unhover(screen.getByText('Postulación enviada'));
    await avanzar(3900);
    expect(screen.getByText('Postulación enviada')).toBeInTheDocument();
    await avanzar(200);
    expect(screen.queryByText('Postulación enviada')).not.toBeInTheDocument();
  });

  test('el foco adentro pausa el tiempo; Esc lo cierra y el foco vuelve a donde estaba', async () => {
    const user = montar();
    const boton = screen.getByRole('button', { name: 'Postularme a Frontend' });

    await user.click(boton);
    // El aviso está al final del body: con Tab se llega después de los tres botones de la pantalla.
    for (let i = 0; i < 3; i += 1) await user.tab();
    expect(screen.getByRole('button', { name: 'Cerrar aviso' })).toHaveFocus();

    await avanzar(20000);
    expect(screen.getByText('Postulación enviada')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByText('Postulación enviada')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar desde la pantalla' })).toHaveFocus();
  });

  test('el botón «Cerrar aviso» lo cierra', async () => {
    const user = montar();

    await user.click(screen.getByRole('button', { name: 'Postularme a Frontend' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar aviso' }));

    expect(screen.queryByText('Postulación enviada')).not.toBeInTheDocument();
  });

  test('un aviso nuevo reemplaza al anterior y arranca su propio tiempo', async () => {
    const user = montar();

    await user.click(screen.getByRole('button', { name: 'Postularme a Frontend' }));
    await avanzar(4000);
    await user.click(screen.getByRole('button', { name: 'Retirar postulación' }));

    const region = screen.getByRole('status');
    expect(within(region).queryByText('Postulación enviada')).not.toBeInTheDocument();
    expect(region).toHaveTextContent('Retiraste tu postulación');
    await avanzar(5000);
    expect(region).toHaveTextContent('Retiraste tu postulación');
    await avanzar(1000);
    expect(region).toBeEmptyDOMElement();
  });

  test('la pantalla puede cerrarlo con cerrar()', async () => {
    const user = montar();

    await user.click(screen.getByRole('button', { name: 'Postularme a Frontend' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar desde la pantalla' }));

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  test('useToast fuera del proveedor avisa con un error claro', () => {
    const silencio = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Pantalla />)).toThrow(/ToastProvider/);
    silencio.mockRestore();
  });

  test('con duracion null no se cierra solo', async () => {
    render(<Toast texto="Aviso fijo" duracion={null} />);
    await avanzar(60000);
    expect(screen.getByText('Aviso fijo')).toBeInTheDocument();
  });

  test('cada variante del catálogo se monta', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { unmount } = render(<Render />);
      expect(screen.getAllByRole('button').length).toBeGreaterThan(0);
      unmount();
    }
  });
});

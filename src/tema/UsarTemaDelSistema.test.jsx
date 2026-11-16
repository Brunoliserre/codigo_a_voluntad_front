import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import InterruptorDeTema from './InterruptorDeTema.jsx';
import UsarTemaDelSistema from './UsarTemaDelSistema.jsx';
import { CLAVE_TEMA, guardarTema } from './tema.js';

afterEach(() => {
  vi.restoreAllMocks();
  delete window.matchMedia;
  guardarTema('sistema');
  localStorage.clear();
});

const volver = () => screen.queryByRole('button', { name: 'Usar el tema del sistema' });

describe('UsarTemaDelSistema', () => {
  test('sin un tema fijado no está', () => {
    render(<UsarTemaDelSistema />);
    expect(volver()).toBeNull();
  });

  test('aparece cuando se fija un tema con el interruptor', async () => {
    const usuario = userEvent.setup();
    render(
      <>
        <InterruptorDeTema />
        <UsarTemaDelSistema />
      </>
    );
    expect(volver()).toBeNull();
    await usuario.click(screen.getByRole('switch', { name: 'Modo oscuro' }));
    expect(volver()).toBeInTheDocument();
  });

  test('borra la elección, el interruptor vuelve a seguir al sistema y el foco pasa al aviso', async () => {
    window.matchMedia = vi.fn(() => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));
    act(() => guardarTema('claro'));
    const usuario = userEvent.setup();
    render(
      <>
        <InterruptorDeTema />
        <UsarTemaDelSistema />
      </>
    );
    const interruptor = screen.getByRole('switch', { name: 'Modo oscuro' });
    expect(interruptor).toHaveAttribute('aria-checked', 'false');

    await usuario.click(volver());
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
    expect(interruptor).toHaveAttribute('aria-checked', 'true');
    expect(volver()).toBeNull();
    expect(screen.getByText('Ahora se usa el tema del sistema.')).toHaveFocus();

    // si se vuelve a fijar, el aviso se va y el botón vuelve
    await usuario.click(interruptor);
    expect(screen.queryByText('Ahora se usa el tema del sistema.')).toBeNull();
    expect(volver()).toBeInTheDocument();
  });
});

import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import SelectorDeTema from './SelectorDeTema.jsx';
import entrada from './SelectorDeTema.catalogo.jsx';
import { CLAVE_TEMA, guardarTema } from './tema.js';

afterEach(() => {
  vi.restoreAllMocks();
  guardarTema('sistema');
});

const grupo = () => screen.getByRole('group', { name: 'Tema' });
const opcion = (nombre) => within(grupo()).getByRole('radio', { name: nombre });

describe('SelectorDeTema', () => {
  test('es un grupo «Tema» con Claro, Oscuro y Sistema; sin elección guardada marca Sistema', () => {
    render(<SelectorDeTema />);
    expect(within(grupo()).getAllByRole('radio')).toHaveLength(3);
    expect(opcion('Claro')).not.toBeChecked();
    expect(opcion('Oscuro')).not.toBeChecked();
    expect(opcion('Sistema')).toBeChecked();
  });

  test('elegir Oscuro lo guarda en localStorage y pone data-tema en <html>', async () => {
    const usuario = userEvent.setup();
    render(<SelectorDeTema />);
    await usuario.click(screen.getByText('Oscuro'));
    expect(opcion('Oscuro')).toBeChecked();
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
    expect(document.documentElement.dataset.tema).toBe('oscuro');
  });

  test('elegir Sistema borra la clave y quita data-tema', async () => {
    const usuario = userEvent.setup();
    render(<SelectorDeTema />);
    await usuario.click(opcion('Claro'));
    expect(document.documentElement.dataset.tema).toBe('claro');
    await usuario.click(opcion('Sistema'));
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
    expect(opcion('Sistema')).toBeChecked();
  });

  test('arranca con lo guardado', () => {
    localStorage.setItem(CLAVE_TEMA, 'claro');
    render(<SelectorDeTema />);
    expect(opcion('Claro')).toBeChecked();
  });

  test('con el teclado, las flechas cambian la opción', async () => {
    const usuario = userEvent.setup();
    render(<SelectorDeTema />);
    await usuario.tab();
    expect(opcion('Sistema')).toHaveFocus();
    await usuario.keyboard('{ArrowLeft}');
    expect(opcion('Oscuro')).toBeChecked();
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
  });

  test('si localStorage tira error no se rompe: el tema se aplica y la opción queda marcada', async () => {
    const error = () => {
      throw new DOMException('Bloqueado', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(error);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(error);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(error);
    const usuario = userEvent.setup();
    render(<SelectorDeTema />);
    expect(opcion('Sistema')).toBeChecked();
    await usuario.click(opcion('Oscuro'));
    expect(opcion('Oscuro')).toBeChecked();
    expect(document.documentElement.dataset.tema).toBe('oscuro');
  });

  test('dos selectores en la página quedan iguales', async () => {
    const usuario = userEvent.setup();
    render(
      <>
        <SelectorDeTema />
        <SelectorDeTema />
      </>
    );
    const [primero, segundo] = screen.getAllByRole('group', { name: 'Tema' });
    await usuario.click(within(primero).getByRole('radio', { name: 'Claro' }));
    expect(within(segundo).getByRole('radio', { name: 'Claro' })).toBeChecked();
  });

  test('las muestras del catálogo se dibujan', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { unmount } = render(<Render />);
      expect(grupo()).toBeInTheDocument();
      unmount();
    }
  });
});

describe('SelectorDeTema con otra pestaña', () => {
  const avisarCambio = (key) =>
    act(() => window.dispatchEvent(new StorageEvent('storage', { key })));

  test('sigue el tema que guardó otra pestaña', () => {
    render(<SelectorDeTema />);
    localStorage.setItem(CLAVE_TEMA, 'oscuro');
    avisarCambio(CLAVE_TEMA);
    expect(opcion('Oscuro')).toBeChecked();
    expect(document.documentElement.dataset.tema).toBe('oscuro');
  });

  test('ignora los cambios de otras claves', () => {
    render(<SelectorDeTema />);
    localStorage.setItem('otra', 'x');
    localStorage.setItem(CLAVE_TEMA, 'claro');
    avisarCambio('otra');
    expect(opcion('Sistema')).toBeChecked();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
    localStorage.clear();
  });

  test('con localStorage.clear() en otra pestaña vuelve a Sistema', () => {
    guardarTema('oscuro');
    render(<SelectorDeTema />);
    localStorage.clear();
    avisarCambio(null);
    expect(opcion('Sistema')).toBeChecked();
    expect(document.documentElement).not.toHaveAttribute('data-tema');
  });

  test('lo de la otra pestaña gana sobre una elección que esta no pudo guardar', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('Lleno', 'QuotaExceededError');
    });
    render(<SelectorDeTema />);
    act(() => guardarTema('oscuro'));
    expect(opcion('Oscuro')).toBeChecked();
    localStorage.setItem(CLAVE_TEMA, 'claro');
    avisarCambio(CLAVE_TEMA);
    expect(opcion('Claro')).toBeChecked();
    expect(document.documentElement.dataset.tema).toBe('claro');
  });
});

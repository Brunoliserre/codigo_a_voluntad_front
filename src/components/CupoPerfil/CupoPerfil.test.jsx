import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import CupoPerfil from './CupoPerfil.jsx';
import catalogo from './CupoPerfil.catalogo.jsx';

function segmentos(container) {
  return [...container.querySelectorAll('[data-ocupado]')].map(
    (segmento) => segmento.dataset.ocupado === 'true'
  );
}

describe('CupoPerfil', () => {
  test('1 de 2: texto con el valor, un segmento por lugar y uno libre', () => {
    const { container } = render(<CupoPerfil ocupados={1} lugares={2} />);

    expect(container).toHaveTextContent('1 de 2 lugares ocupados · 1 libre');
    expect(segmentos(container)).toEqual([true, false]);
  });

  test('0 de N: todos los segmentos libres', () => {
    const { container } = render(<CupoPerfil ocupados={0} lugares={3} />);

    expect(container).toHaveTextContent('0 de 3 lugares ocupados · 3 libres');
    expect(segmentos(container)).toEqual([false, false, false]);
  });

  test('cupo completo: todos ocupados y lo dice en palabras', () => {
    const { container } = render(<CupoPerfil ocupados={3} lugares={3} />);

    expect(container).toHaveTextContent('3 de 3 lugares ocupados · cupo completo');
    expect(segmentos(container)).toEqual([true, true, true]);
  });

  test('con un solo lugar va en singular', () => {
    const { container, rerender } = render(<CupoPerfil ocupados={0} lugares={1} />);
    expect(container).toHaveTextContent('0 de 1 lugar ocupado · 1 libre');
    expect(container).not.toHaveTextContent('lugares');
    expect(segmentos(container)).toEqual([false]);

    rerender(<CupoPerfil ocupados={1} lugares={1} />);
    expect(container).toHaveTextContent('1 de 1 lugar ocupado · cupo completo');
    expect(segmentos(container)).toEqual([true]);
  });

  test('sin recibir postulaciones no dice cuántos libres quedan ni «cupo completo»', () => {
    const { container, rerender } = render(
      <CupoPerfil ocupados={1} lugares={2} recibePostulaciones={false} />
    );
    expect(container).toHaveTextContent('1 de 2 lugares ocupados');
    expect(container).not.toHaveTextContent(/libre|cupo completo|·/);
    expect(segmentos(container)).toEqual([true, false]);

    rerender(<CupoPerfil ocupados={1} lugares={1} recibePostulaciones={false} />);
    expect(container).toHaveTextContent('1 de 1 lugar ocupado');
    expect(container).not.toHaveTextContent(/libre|cupo completo|·/);
    expect(segmentos(container)).toEqual([true]);
  });

  test('cupo grande: un segmento por lugar y el texto sigue siendo exacto', () => {
    const { container } = render(<CupoPerfil ocupados={7} lugares={12} />);

    expect(container).toHaveTextContent('7 de 12 lugares ocupados · 5 libres');
    const estado = segmentos(container);
    expect(estado).toHaveLength(12);
    expect(estado.filter(Boolean)).toHaveLength(7);
    // los ocupados van primero
    expect(estado.slice(0, 7).every(Boolean)).toBe(true);
  });

  test('sin lugares: solo el texto, sin barra', () => {
    const { container } = render(<CupoPerfil ocupados={0} lugares={0} />);

    expect(container).toHaveTextContent('0 de 0 lugares ocupados');
    expect(segmentos(container)).toEqual([]);
  });

  test('si ocupados se pasa de lugares, o es negativo o inválido, el texto no miente', () => {
    const { container, rerender } = render(<CupoPerfil ocupados={9} lugares={2} />);
    expect(container).toHaveTextContent('2 de 2 lugares ocupados · cupo completo');
    expect(segmentos(container)).toEqual([true, true]);

    rerender(<CupoPerfil ocupados={-1} lugares={2} />);
    expect(container).toHaveTextContent('0 de 2 lugares ocupados · 2 libres');

    rerender(<CupoPerfil ocupados="x" lugares={2} />);
    expect(container).toHaveTextContent('0 de 2 lugares ocupados · 2 libres');
  });

  test('accesible como una sola cosa: el texto se lee y los segmentos quedan ocultos', () => {
    const { container } = render(<CupoPerfil ocupados={1} lugares={2} />);

    expect(screen.getByText('1 de 2 lugares ocupados')).toBeVisible();
    const barra = container.querySelector('[data-ocupado]').parentElement;
    expect(barra).toHaveAttribute('aria-hidden', 'true');
    // ningún segmento se expone como imagen, elemento de lista ni barra de progreso por separado
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  test('no es un control: no recibe el foco con Tab', async () => {
    const user = userEvent.setup();
    render(
      <>
        <CupoPerfil ocupados={1} lugares={2} />
        <button type="button">Postularme a este perfil</button>
      </>
    );

    await user.tab();
    expect(screen.getByRole('button', { name: 'Postularme a este perfil' })).toHaveFocus();
  });

  test('toda variante del catálogo se monta con su valor en texto', () => {
    expect(catalogo.variantes.length).toBeGreaterThan(0);
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { container, unmount } = render(<Muestra />);
      expect(container.textContent).toMatch(/de \d+ lugar(es)? ocupados?/);
      unmount();
    }
  });
});

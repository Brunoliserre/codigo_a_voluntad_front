import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import CupoChip from './CupoChip.jsx';
import catalogo from './CupoChip.catalogo.jsx';
import { textoCupo } from './cupoTexto.js';

describe('CupoChip', () => {
  test('dice cuántos lugares hay ocupados, en texto', () => {
    render(<CupoChip ocupados={2} lugares={3} />);

    expect(screen.getByText('2 de 3 lugares ocupados')).toBeVisible();
    expect(screen.queryByText(/cupo completo/)).not.toBeInTheDocument();
  });

  test('0 de N: todos los lugares libres', () => {
    render(<CupoChip ocupados={0} lugares={3} />);

    expect(screen.getByText('0 de 3 lugares ocupados')).toBeVisible();
    expect(screen.queryByText(/cupo completo/)).not.toBeInTheDocument();
  });

  test('con el cupo lleno lo dice en palabras', () => {
    const { container } = render(<CupoChip ocupados={3} lugares={3} />);

    expect(container).toHaveTextContent('3 de 3 lugares ocupados · cupo completo');
  });

  test('con un solo lugar va en singular', () => {
    const { container, rerender } = render(<CupoChip ocupados={0} lugares={1} />);
    expect(container).toHaveTextContent('0 de 1 lugar ocupado');
    expect(container).not.toHaveTextContent('lugares');

    rerender(<CupoChip ocupados={1} lugares={1} />);
    expect(container).toHaveTextContent('1 de 1 lugar ocupado · cupo completo');
  });

  test('sin límite de lugares (cupo null) dice cuántos hay ocupados y que no tiene tope', () => {
    const { container, rerender } = render(<CupoChip ocupados={2} lugares={null} />);
    expect(container).toHaveTextContent('2 lugares ocupados, sin límite');
    expect(container).not.toHaveTextContent(/ de |cupo completo/);

    rerender(<CupoChip ocupados={1} lugares={null} />);
    expect(container).toHaveTextContent('1 lugar ocupado, sin límite');

    rerender(<CupoChip ocupados={0} lugares={null} />);
    expect(container).toHaveTextContent('0 lugares ocupados, sin límite');

    rerender(<CupoChip perfil="Diseño UX/UI" ocupados={3} />);
    expect(container).toHaveTextContent('Diseño UX/UI · 3 lugares ocupados, sin límite');
  });

  test('con el nombre del perfil lo muestra antes del cupo', () => {
    const { container } = render(<CupoChip perfil="Back-end" ocupados={1} lugares={2} />);

    expect(container).toHaveTextContent('Back-end · 1 de 2 lugares ocupados');
  });

  test('si ocupados se pasa de lugares, o es negativo o inválido, el texto no miente', () => {
    const { container, rerender } = render(<CupoChip ocupados={5} lugares={3} />);
    expect(container).toHaveTextContent('3 de 3 lugares ocupados · cupo completo');

    rerender(<CupoChip ocupados={-2} lugares={3} />);
    expect(container).toHaveTextContent('0 de 3 lugares ocupados');

    rerender(<CupoChip ocupados={undefined} lugares={2} />);
    expect(container).toHaveTextContent('0 de 2 lugares ocupados');

    rerender(<CupoChip ocupados={-1} lugares={null} />);
    expect(container).toHaveTextContent('0 lugares ocupados, sin límite');
  });

  test('sin recibir postulaciones dice solo cuántos lugares hay ocupados', () => {
    const { container, rerender } = render(
      <CupoChip ocupados={3} lugares={3} recibePostulaciones={false} />
    );
    expect(container).toHaveTextContent('3 de 3 lugares ocupados');
    expect(container).not.toHaveTextContent(/cupo completo|libre/);

    rerender(<CupoChip perfil="Back-end" ocupados={1} lugares={2} recibePostulaciones={false} />);
    expect(container).toHaveTextContent('Back-end · 1 de 2 lugares ocupados');
    expect(container).not.toHaveTextContent(/cupo completo|libre/);
  });

  test('no es un control: no recibe el foco con Tab', async () => {
    const user = userEvent.setup();
    render(
      <>
        <CupoChip ocupados={2} lugares={3} />
        <button type="button">Postularme</button>
      </>
    );

    await user.tab();
    expect(screen.getByRole('button', { name: 'Postularme' })).toHaveFocus();
  });

  test('en una lista, cada chip queda en su ítem', () => {
    render(
      <ul>
        <li>
          <CupoChip perfil="Back-end" ocupados={1} lugares={2} />
        </li>
        <li>
          <CupoChip perfil="Front-end" ocupados={1} lugares={1} />
        </li>
      </ul>
    );

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  test('toda variante del catálogo se monta y muestra su texto', () => {
    expect(catalogo.variantes.length).toBeGreaterThan(0);
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { container, unmount } = render(<Muestra />);
      expect(container.textContent).toMatch(/(de \d+ |\d+ )lugar(es)? ocupados?/);
      unmount();
    }
  });
});

describe('textoCupo', () => {
  test('arma el texto y el resto según el caso', () => {
    expect(textoCupo(1, 2)).toMatchObject({
      principal: '1 de 2 lugares ocupados',
      resto: '1 libre',
      lleno: false,
    });
    expect(textoCupo(0, 3)).toMatchObject({ resto: '3 libres', lleno: false });
    expect(textoCupo(3, 3)).toMatchObject({ resto: 'cupo completo', lleno: true });
    expect(textoCupo(0, 0)).toMatchObject({
      principal: '0 de 0 lugares ocupados',
      resto: null,
      lleno: false,
    });
    expect(textoCupo(1, 2, { recibePostulaciones: false })).toMatchObject({
      principal: '1 de 2 lugares ocupados',
      resto: null,
      libres: 1,
    });
    expect(textoCupo(3, 3, { recibePostulaciones: false })).toMatchObject({
      resto: null,
      lleno: true,
    });
    expect(textoCupo(4, null)).toMatchObject({
      principal: '4 lugares ocupados, sin límite',
      lugares: null,
      resto: null,
      lleno: false,
      sinLimite: true,
    });
  });
});

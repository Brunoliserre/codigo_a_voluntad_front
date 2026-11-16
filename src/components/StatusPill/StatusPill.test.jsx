import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import StatusPill from './StatusPill.jsx';
import catalogo from './StatusPill.catalogo.jsx';

describe('StatusPill', () => {
  test.each(['neutro', 'positivo', 'atencion', 'negativo', 'informativo'])(
    'el estado se lee en palabras con el tono %s',
    (tono) => {
      render(<StatusPill tono={tono} texto="Pendiente" />);

      expect(screen.getByText('Pendiente')).toBeVisible();
    }
  );

  test('sin tono, o con un tono desconocido, igual dice el estado', () => {
    render(
      <>
        <StatusPill texto="Retirada" />
        <StatusPill tono="inventado" texto="Finalizado" />
      </>
    );

    expect(screen.getByText('Retirada')).toBeInTheDocument();
    expect(screen.getByText('Finalizado')).toBeInTheDocument();
  });

  test('no es un control: sin rol de botón ni enlace y sin parada de Tab', async () => {
    const user = userEvent.setup();
    render(
      <>
        <StatusPill tono="positivo" texto="Aceptada" />
        <button type="button">Después</button>
      </>
    );

    expect(screen.queryByRole('button', { name: 'Aceptada' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    await user.tab();
    // el primer Tab cae en el botón: la píldora no recibe el foco
    expect(screen.getByRole('button', { name: 'Después' })).toHaveFocus();
  });

  test('el ícono es decorativo: queda oculto y el nombre accesible es solo el texto', () => {
    render(
      <StatusPill
        tono="positivo"
        icono={<svg data-testid="tilde" />}
        texto="Cumplido el 12 de septiembre de 2026"
      />
    );

    const icono = screen.getByTestId('tilde');
    expect(icono.parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Cumplido el 12 de septiembre de 2026')).toBeInTheDocument();
  });

  test('pasa id y data-* al elemento', () => {
    render(<StatusPill texto="Pendiente" tono="atencion" id="estado-1" data-estado="pendiente" />);

    expect(screen.getByText('Pendiente')).toHaveAttribute('id', 'estado-1');
    expect(screen.getByText('Pendiente')).toHaveAttribute('data-estado', 'pendiente');
  });

  test('toda variante del catálogo se monta y muestra su texto', () => {
    expect(catalogo.variantes.length).toBeGreaterThan(0);
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { container, unmount } = render(<Muestra />);
      expect(container).not.toBeEmptyDOMElement();
      expect(container.textContent.trim()).not.toBe('');
      unmount();
    }
  });
});

import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import ConfirmDialog from './ConfirmDialog.jsx';
import entrada from './ConfirmDialog.catalogo.jsx';

function Retirar({ onConfirmar = () => {}, error }) {
  return (
    <main>
      <button type="button">Antes</button>
      <ConfirmDialog
        disparador={<button type="button">Retirar postulación</button>}
        titulo="¿Retirar tu postulación a Frontend?"
        descripcion="La persona que coordina deja de verla. Para volver, tenés que postularte de nuevo."
        textoConfirmar="Retirar postulación"
        textoConfirmando="Retirando…"
        textoCancelar="Mantener postulación"
        onConfirmar={onConfirmar}
        error={error}
        peligro
      />
    </main>
  );
}

function diferida() {
  let resolver;
  let rechazar;
  const promesa = new Promise((res, rej) => {
    resolver = res;
    rechazar = rej;
  });
  return { promesa, resolver, rechazar };
}

describe('ConfirmDialog', () => {
  test('abre con título y descripción conectados, y el foco en la opción segura', async () => {
    const user = userEvent.setup();
    render(<Retirar />);

    await user.click(screen.getByRole('button', { name: 'Retirar postulación' }));

    const dialogo = screen.getByRole('dialog', { name: '¿Retirar tu postulación a Frontend?' });
    expect(dialogo).toHaveAccessibleDescription(
      'La persona que coordina deja de verla. Para volver, tenés que postularte de nuevo.'
    );
    expect(within(dialogo).getByRole('button', { name: 'Mantener postulación' })).toHaveFocus();
  });

  test('los botones son Button: la opción segura es secundaria y confirmar es peligro-lleno o principal', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Retirar />);
    await user.click(screen.getByRole('button', { name: 'Retirar postulación' }));
    let dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByRole('button', { name: 'Mantener postulación' })).toHaveAttribute(
      'data-variante',
      'secundario'
    );
    expect(within(dialogo).getByRole('button', { name: 'Retirar postulación' })).toHaveAttribute(
      'data-variante',
      'peligro-lleno'
    );
    unmount();

    render(
      <ConfirmDialog
        abierto
        titulo="¿Finalizar el proyecto?"
        textoConfirmar="Sí, finalizar"
        onConfirmar={() => {}}
      />
    );
    dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByRole('button', { name: 'Sí, finalizar' })).toHaveAttribute(
      'data-variante',
      'principal'
    );
  });

  test('Esc cierra y el foco vuelve al botón que lo abrió', async () => {
    const user = userEvent.setup();
    render(<Retirar />);
    const abrir = screen.getByRole('button', { name: 'Retirar postulación' });

    await user.click(abrir);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(abrir).toHaveFocus();
  });

  test('abierto con el teclado (Enter), cancelar devuelve el foco al disparador', async () => {
    const user = userEvent.setup();
    render(<Retirar />);

    await user.tab();
    await user.tab();
    const abrir = screen.getByRole('button', { name: 'Retirar postulación' });
    expect(abrir).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Mantener postulación' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(abrir).toHaveFocus();
  });

  test('tocar afuera no lo cierra', async () => {
    // El fondo queda con pointer-events: none (inerte): se desactiva el chequeo para poder tocarlo igual.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Retirar />);

    await user.click(screen.getByRole('button', { name: 'Retirar postulación' }));
    await user.click(document.body);
    await user.click(screen.getByRole('button', { name: 'Antes', hidden: true }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('Tab queda atrapado dentro del diálogo', async () => {
    const user = userEvent.setup();
    render(<Retirar />);

    await user.click(screen.getByRole('button', { name: 'Retirar postulación' }));
    const dialogo = screen.getByRole('dialog');
    await user.tab();
    expect(within(dialogo).getByRole('button', { name: 'Retirar postulación' })).toHaveFocus();
    await user.tab();
    expect(within(dialogo).getByRole('button', { name: 'Mantener postulación' })).toHaveFocus();
  });

  test('mientras envía no se puede cerrar y, al terminar bien, se cierra', async () => {
    const user = userEvent.setup();
    const envio = diferida();
    const onConfirmar = vi.fn(() => envio.promesa);
    render(<Retirar onConfirmar={onConfirmar} />);
    const abrir = screen.getByRole('button', { name: 'Retirar postulación' });

    await user.click(abrir);
    const dialogo = screen.getByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Retirar postulación' }));

    const confirmar = within(dialogo).getByRole('button', { name: 'Retirando…' });
    expect(confirmar).toHaveAttribute('aria-disabled', 'true');
    expect(confirmar).toHaveAttribute('aria-busy', 'true');
    expect(within(dialogo).getByRole('button', { name: 'Mantener postulación' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );

    await user.click(confirmar);
    await user.keyboard('{Escape}');
    await user.click(within(dialogo).getByRole('button', { name: 'Mantener postulación' }));
    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await act(async () => envio.resolver());

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(abrir).toHaveFocus();
  });

  test('si el envío falla, el error se muestra adentro y el diálogo sigue abierto', async () => {
    const user = userEvent.setup();
    const onConfirmar = vi.fn(() => Promise.reject(new Error('red')));
    render(<Retirar onConfirmar={onConfirmar} />);

    await user.click(screen.getByRole('button', { name: 'Retirar postulación' }));
    const dialogo = screen.getByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Retirar postulación' }));

    const alerta = await within(dialogo).findByRole('alert');
    expect(alerta).toHaveTextContent('No sabemos si se completó');
    const confirmar = within(dialogo).getByRole('button', { name: 'Retirar postulación' });
    expect(confirmar).not.toHaveAttribute('aria-disabled');
    expect(confirmar).toHaveFocus();
  });

  test('muestra el error que decide la pantalla', async () => {
    const user = userEvent.setup();
    render(<Retirar error="No pudimos retirar la postulación. Revisá tu conexión." />);

    await user.click(screen.getByRole('button', { name: 'Retirar postulación' }));

    expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
      'No pudimos retirar la postulación. Revisá tu conexión.'
    );
  });

  test('si el disparador desaparece al confirmar, el foco va a focoAlCerrar', async () => {
    function ConItem() {
      const [retirada, setRetirada] = useState(false);
      const [abierto, setAbierto] = useState(false);
      const estadoRef = useRef(null);
      return (
        <main>
          <h2 tabIndex={-1} ref={estadoRef}>
            {retirada ? 'Retirada' : 'Pendiente'}
          </h2>
          {!retirada && (
            <button type="button" onClick={() => setAbierto(true)}>
              Retirar postulación
            </button>
          )}
          <ConfirmDialog
            abierto={abierto}
            onAbiertoChange={setAbierto}
            titulo="¿Retirar tu postulación?"
            textoConfirmar="Sí, retirar"
            onConfirmar={() => setRetirada(true)}
            focoAlCerrar={estadoRef}
          />
        </main>
      );
    }
    const user = userEvent.setup();
    render(<ConItem />);

    await user.click(screen.getByRole('button', { name: 'Retirar postulación' }));
    expect(screen.getByRole('dialog', { name: '¿Retirar tu postulación?' })).not.toHaveAttribute(
      'aria-describedby'
    );
    await user.click(screen.getByRole('button', { name: 'Sí, retirar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Retirada' })).toHaveFocus();
  });

  test('controlado: avisa los cambios y respeta la prop abierto', async () => {
    function Controlado({ onCambio }) {
      const [abierto, setAbierto] = useState(true);
      return (
        <ConfirmDialog
          abierto={abierto}
          onAbiertoChange={(valor) => {
            onCambio(valor);
            setAbierto(valor);
          }}
          titulo="¿Finalizar el proyecto?"
          descripcion="Se cierra la convocatoria."
          textoConfirmar="Sí, finalizar"
          onConfirmar={() => {}}
        />
      );
    }
    const onCambio = vi.fn();
    const user = userEvent.setup();
    render(<Controlado onCambio={onCambio} />);

    expect(screen.getByRole('dialog', { name: '¿Finalizar el proyecto?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sí, finalizar' }));
    expect(onCambio).toHaveBeenCalledWith(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('cada variante del catálogo se monta con su botón para abrir', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { unmount } = render(
        <MemoryRouter>
          <Render />
        </MemoryRouter>
      );
      expect(screen.getAllByRole('button').length).toBeGreaterThan(0);
      unmount();
    }
  });
});

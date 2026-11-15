import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import BottomSheet from './BottomSheet.jsx';
import entrada from './BottomSheet.catalogo.jsx';

function ConDisparador({ children, ...props }) {
  return (
    <main>
      <BottomSheet
        disparador={<button type="button">Ordenar</button>}
        titulo="Ordenar los proyectos"
        {...props}
      >
        {children}
      </BottomSheet>
    </main>
  );
}

describe('BottomSheet', () => {
  test('abre con el título como nombre y el foco en el primer campo', async () => {
    const user = userEvent.setup();
    render(
      <ConDisparador descripcion="Elegí cómo ver la lista.">
        <label>
          Más recientes <input type="radio" name="orden" />
        </label>
      </ConDisparador>
    );

    await user.click(screen.getByRole('button', { name: 'Ordenar' }));

    const hoja = screen.getByRole('dialog', { name: 'Ordenar los proyectos' });
    expect(hoja).toHaveAccessibleDescription('Elegí cómo ver la lista.');
    expect(within(hoja).getByRole('radio', { name: 'Más recientes' })).toHaveFocus();
  });

  test('sin campos, el foco va a Cerrar; Esc cierra y el foco vuelve al disparador', async () => {
    const user = userEvent.setup();
    render(
      <ConDisparador>
        <p>No hay opciones.</p>
      </ConDisparador>
    );
    const abrir = screen.getByRole('button', { name: 'Ordenar' });

    await user.click(abrir);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus();
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(abrir).toHaveFocus();
  });

  test('controlada: avisa cada cierre y muestra el pie', async () => {
    function Controlada({ onCambio }) {
      const [abierta, setAbierta] = useState(true);
      return (
        <BottomSheet
          abierta={abierta}
          onAbiertaChange={(valor) => {
            onCambio(valor);
            setAbierta(valor);
          }}
          titulo="Modalidad"
          pie={<button type="button">Listo</button>}
        >
          <p>Opciones</p>
        </BottomSheet>
      );
    }
    const user = userEvent.setup();
    const onCambio = vi.fn();
    render(<Controlada onCambio={onCambio} />);

    expect(screen.getByRole('button', { name: 'Listo' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(onCambio).toHaveBeenCalledWith(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('el «Listo» del pie cierra la hoja y el foco vuelve al botón que la abrió', async () => {
    function ConListo() {
      const [abierta, setAbierta] = useState(false);
      return (
        <BottomSheet
          abierta={abierta}
          onAbiertaChange={setAbierta}
          disparador={<button type="button">Elegir la modalidad</button>}
          titulo="Modalidad"
          pie={
            <button type="button" onClick={() => setAbierta(false)}>
              Listo
            </button>
          }
        >
          <label>
            <input type="checkbox" /> Presencial
          </label>
        </BottomSheet>
      );
    }
    const user = userEvent.setup();
    render(<ConListo />);
    const abrir = screen.getByRole('button', { name: 'Elegir la modalidad' });

    await user.click(abrir);
    await user.click(screen.getByRole('button', { name: 'Listo' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(abrir).toHaveFocus();
  });

  test('cada variante del catálogo se monta con su botón para abrir', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { unmount } = render(<Render />);
      expect(screen.getAllByRole('button').length).toBeGreaterThan(0);
      unmount();
    }
  });
});

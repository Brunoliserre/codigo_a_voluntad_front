import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { EstadoProyecto, opciones } from '../../lib/enums.js';
import FilterBar from './FilterBar.jsx';
import FilterChip from './FilterChip.jsx';
import entrada from './FilterChip.catalogo.jsx';

const HABILIDADES = [
  { valor: 'react', rotulo: 'Desarrollo web con React' },
  { valor: 'ux', rotulo: 'Diseño UX/UI' },
  { valor: 'testing', rotulo: 'Testing automatizado' },
];

function Pantalla({ modo, onAplicar = () => {}, ...props }) {
  return (
    <main>
      <button type="button">Antes</button>
      <FilterChip
        etiqueta="Habilidades"
        opciones={HABILIDADES}
        modo={modo}
        onAplicar={onAplicar}
        {...props}
      />
    </main>
  );
}

/** Simula el ancho de la ventana para el modo 'auto'. */
function simularAncho(escritorio) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((consulta) => ({
      matches: escritorio,
      media: consulta,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each(['desplegable', 'hoja'])('FilterChip en modo %s', (modo) => {
  test('el chip dice el filtro y abre con el teclado, con el foco en la primera opción', async () => {
    const user = userEvent.setup();
    render(<Pantalla modo={modo} />);
    const chip = screen.getByRole('button', { name: 'Habilidades' });
    expect(chip).toHaveAttribute('aria-expanded', 'false');
    // El chevrón «desplegar» es decorativo: no suma nada al nombre del botón.
    expect(chip.querySelector('svg[data-icono="desplegar"]')).toHaveAttribute(
      'aria-hidden',
      'true'
    );

    await user.tab();
    await user.tab();
    expect(chip).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(chip).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByRole('dialog', { name: 'Habilidades' });
    expect(within(panel).getByRole('checkbox', { name: 'Desarrollo web con React' })).toHaveFocus();
  });

  test('Esc cierra sin aplicar y el foco vuelve al chip', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo={modo} onAplicar={onAplicar} />);
    const chip = screen.getByRole('button', { name: 'Habilidades' });

    await user.click(chip);
    await user.click(screen.getByRole('checkbox', { name: 'Diseño UX/UI' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chip).toHaveFocus();
    expect(chip).toHaveAttribute('aria-expanded', 'false');
    expect(onAplicar).not.toHaveBeenCalled();
    expect(chip).toHaveAccessibleName('Habilidades');
  });

  test('Aplicar llama con los valores en el orden de las opciones, cierra y el chip dice lo elegido', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo={modo} onAplicar={onAplicar} />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    await user.click(screen.getByRole('checkbox', { name: 'Testing automatizado' }));
    await user.click(screen.getByRole('checkbox', { name: 'Desarrollo web con React' }));
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onAplicar).toHaveBeenCalledWith(['react', 'testing']);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const chip = screen.getByRole('button', { name: 'Habilidades: 2 opciones elegidas' });
    expect(chip).toHaveTextContent('Habilidades · 2');
    expect(chip).toHaveFocus();
  });

  test('con una opción aplicada el chip muestra esa opción', async () => {
    render(<Pantalla modo={modo} valoresIniciales={['ux']} />);
    const chip = screen.getByRole('button', { name: 'Habilidades: Diseño UX/UI' });
    expect(chip).toHaveTextContent('Diseño UX/UI');
    expect(chip).not.toHaveTextContent('·');
  });

  test('Limpiar llama con una lista vacía y el chip vuelve a decir solo el filtro', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo={modo} onAplicar={onAplicar} valoresIniciales={['react', 'ux']} />);

    await user.click(screen.getByRole('button', { name: /Habilidades/ }));
    expect(screen.getByRole('checkbox', { name: 'Desarrollo web con React' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Limpiar' }));

    expect(onAplicar).toHaveBeenCalledWith([]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Habilidades' })).toHaveFocus();
  });

  test('una sola opción: botones de opción y la elegida en el chip', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(
      <main>
        <FilterChip
          etiqueta="Estado"
          multiple={false}
          opciones={opciones(EstadoProyecto)}
          modo={modo}
          onAplicar={onAplicar}
        />
      </main>
    );

    await user.click(screen.getByRole('button', { name: 'Estado' }));
    const radios = screen.getAllByRole('radio');
    expect(radios.length).toBe(opciones(EstadoProyecto).length);
    await user.click(radios[1]);
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    const elegida = opciones(EstadoProyecto)[1];
    expect(onAplicar).toHaveBeenCalledWith([elegida.valor]);
    expect(screen.getByRole('button', { name: `Estado: ${elegida.rotulo}` })).toBeInTheDocument();
  });
});

describe('FilterChip', () => {
  test('la hoja es modal: título visible, Cerrar y el resto de la página inerte', async () => {
    const user = userEvent.setup();
    render(<Pantalla modo="hoja" />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));

    const hoja = screen.getByRole('dialog', { name: 'Habilidades' });
    expect(within(hoja).getByRole('heading', { name: 'Habilidades' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Antes' })).not.toBeInTheDocument();

    await user.click(within(hoja).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Habilidades' })).toHaveFocus();
  });

  test('el foco queda atrapado en la hoja', async () => {
    const user = userEvent.setup();
    render(<Pantalla modo="hoja" />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    const hoja = screen.getByRole('dialog', { name: 'Habilidades' });
    for (let i = 0; i < 8; i += 1) {
      await user.tab();
      expect(hoja).toContainElement(document.activeElement);
    }
  });

  test('el desplegable no es modal: el resto de la página sigue a la vista', async () => {
    const user = userEvent.setup();
    render(<Pantalla modo="desplegable" />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));

    expect(screen.getByRole('dialog', { name: 'Habilidades' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Antes' })).toBeInTheDocument();
  });

  test('desplegable: Tab desde el último control cierra y sigue con lo que viene después del chip', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(
      <>
        <Pantalla modo="desplegable" onAplicar={onAplicar} />
        <button type="button">Después</button>
      </>
    );
    const chip = screen.getByRole('button', { name: 'Habilidades' });

    chip.focus();
    await user.keyboard('{Enter}');
    const panel = screen.getByRole('dialog', { name: 'Habilidades' });
    expect(within(panel).getByRole('checkbox', { name: 'Desarrollo web con React' })).toHaveFocus();
    // Tres casillas, «Limpiar» y «Aplicar»: cuatro Tab llegan al último control sin dar la vuelta.
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(within(panel).getByRole('button', { name: 'Aplicar' })).toHaveFocus();

    await user.tab();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chip).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Después' })).toHaveFocus();
    expect(onAplicar).not.toHaveBeenCalled();
  });

  test('desplegable: Shift+Tab desde el primer control cierra y vuelve al chip', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Pantalla modo="desplegable" />
        <button type="button">Después</button>
      </>
    );
    const chip = screen.getByRole('button', { name: 'Habilidades' });

    chip.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('checkbox', { name: 'Desarrollo web con React' })).toHaveFocus();
    await user.tab({ shift: true });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chip).toHaveFocus();
  });

  test('desplegable: sin nada después del chip, Tab desde el último control vuelve al chip', async () => {
    const user = userEvent.setup();
    render(<Pantalla modo="desplegable" />);
    const chip = screen.getByRole('button', { name: 'Habilidades' });

    await user.click(chip);
    screen.getByRole('button', { name: 'Aplicar' }).focus();
    await user.tab();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chip).toHaveFocus();
  });

  test('desplegable: Tab entre controles del medio no cierra', async () => {
    const user = userEvent.setup();
    render(<Pantalla modo="desplegable" />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    screen.getByRole('checkbox', { name: 'Diseño UX/UI' }).focus();
    await user.tab();
    await user.tab({ shift: true });

    expect(screen.getByRole('dialog', { name: 'Habilidades' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Diseño UX/UI' })).toHaveFocus();
  });

  test('modo auto: hoja por debajo del quiebre y desplegable desde el quiebre', async () => {
    const user = userEvent.setup();

    simularAncho(false);
    const { unmount } = render(<Pantalla />);
    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    expect(
      within(screen.getByRole('dialog', { name: 'Habilidades' })).getByRole('button', {
        name: 'Cerrar',
      })
    ).toBeInTheDocument();
    expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 48em)');
    unmount();

    simularAncho(true);
    render(<Pantalla />);
    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    const desplegable = screen.getByRole('dialog', { name: 'Habilidades' });
    expect(within(desplegable).queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Antes' })).toBeInTheDocument();
  });

  test('sin matchMedia (jsdom) usa la hoja', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('matchMedia', undefined);
    render(<Pantalla />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    expect(
      within(screen.getByRole('dialog', { name: 'Habilidades' })).getByRole('button', {
        name: 'Cerrar',
      })
    ).toBeInTheDocument();
  });

  test('controlado: muestra lo que manda la pantalla', async () => {
    function Controlado() {
      const [valores, setValores] = useState(['ux']);
      return (
        <>
          <FilterChip
            etiqueta="Habilidades"
            opciones={HABILIDADES}
            modo="desplegable"
            valores={valores}
            onAplicar={setValores}
          />
          <button type="button" onClick={() => setValores([])}>
            Quitar desde la pantalla
          </button>
        </>
      );
    }
    const user = userEvent.setup();
    render(<Controlado />);

    expect(screen.getByRole('button', { name: 'Habilidades: Diseño UX/UI' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quitar desde la pantalla' }));
    expect(screen.getByRole('button', { name: 'Habilidades' })).toBeInTheDocument();
  });

  test('aplicarAlElegir aplica cada cambio y el pie dice Listo', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo="hoja" aplicarAlElegir onAplicar={onAplicar} />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    await user.click(screen.getByRole('checkbox', { name: 'Diseño UX/UI' }));
    expect(onAplicar).toHaveBeenLastCalledWith(['ux']);
    expect(screen.queryByRole('button', { name: 'Aplicar' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Listo' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Habilidades: Diseño UX/UI' })).toHaveFocus();
  });

  test('cada variante del catálogo se monta con su chip', () => {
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

describe('FilterBar', () => {
  function Barra() {
    const [valores, setValores] = useState(['react']);
    return (
      <FilterBar hayFiltrosActivos={valores.length > 0} onLimpiarFiltros={() => setValores([])}>
        <FilterChip
          etiqueta="Habilidades"
          opciones={HABILIDADES}
          modo="desplegable"
          valores={valores}
          onAplicar={setValores}
        />
      </FilterBar>
    );
  }

  test('«Limpiar filtros» aparece solo con filtros activos y devuelve el foco al primer chip', async () => {
    const user = userEvent.setup();
    render(<Barra />);

    expect(screen.getByRole('group', { name: 'Filtros' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Habilidades' })).toHaveFocus();
  });
});

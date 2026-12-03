import { act, render, screen, within } from '@testing-library/react';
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

  test('con borrador, Esc cierra sin aplicar y el foco vuelve al chip', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo={modo} onAplicar={onAplicar} aplicarAlElegir={false} />);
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

  test('por defecto se aplica al elegir, sin «Aplicar»: cada cambio avisa y Esc deja lo elegido', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo={modo} onAplicar={onAplicar} />);
    const chip = screen.getByRole('button', { name: 'Habilidades' });

    await user.click(chip);
    expect(screen.queryByRole('button', { name: 'Aplicar' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Testing automatizado' }));
    expect(onAplicar).toHaveBeenLastCalledWith(['testing']);
    await user.click(screen.getByRole('checkbox', { name: 'Desarrollo web con React' }));
    expect(onAplicar).toHaveBeenLastCalledWith(['react', 'testing']);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chip).toHaveFocus();
    expect(chip).toHaveTextContent('Habilidades · 2');
    expect(onAplicar).toHaveBeenCalledTimes(2);
  });

  test('con borrador, Aplicar llama con los valores en el orden de las opciones, cierra y el chip dice lo elegido', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo={modo} onAplicar={onAplicar} aplicarAlElegir={false} />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    await user.click(screen.getByRole('checkbox', { name: 'Testing automatizado' }));
    await user.click(screen.getByRole('checkbox', { name: 'Desarrollo web con React' }));
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onAplicar).toHaveBeenCalledTimes(1);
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
    await user.click(screen.getByRole('button', { name: 'Listo' }));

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
    // Tres casillas, «Limpiar» y «Listo»: cuatro Tab llegan al último control sin dar la vuelta.
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(within(panel).getByRole('button', { name: 'Listo' })).toHaveFocus();

    await user.tab();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chip).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Después' })).toHaveFocus();
    expect(onAplicar).not.toHaveBeenCalled();
  });

  test('desplegable: Tab salta lo que no se ve después del chip (display:none, hidden, <details> cerrado)', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Pantalla modo="desplegable" />
        <button type="button" style={{ display: 'none' }}>
          Solo en celular
        </button>
        <div style={{ visibility: 'hidden' }}>
          <button type="button">Invisible</button>
        </div>
        <details>
          <summary>Más</summary>
          <button type="button">Adentro</button>
        </details>
        <button type="button">Después</button>
      </>
    );
    const chip = screen.getByRole('button', { name: 'Habilidades' });

    await user.click(chip);
    screen.getByRole('button', { name: 'Listo' }).focus();
    await user.tab();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // El primer control que se ve es el <summary> del <details> cerrado: no cae en <body>.
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toHaveTextContent('Más');
  });

  test('desplegable: si el control siguiente no acepta el foco, el foco vuelve al chip', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Pantalla modo="desplegable" />
        <button type="button">Después</button>
      </>
    );
    const chip = screen.getByRole('button', { name: 'Habilidades' });
    screen.getByRole('button', { name: 'Después' }).focus = () => {};

    await user.click(chip);
    screen.getByRole('button', { name: 'Listo' }).focus();
    await user.tab();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chip).toHaveFocus();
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
    screen.getByRole('button', { name: 'Listo' }).focus();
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

  test('valores y opciones en null no rompen el chip: cuenta como no controlado y sin opciones', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Pantalla modo="hoja" valores={null} valoresIniciales={['ux']} />);
    expect(screen.getByRole('button', { name: 'Habilidades: Diseño UX/UI' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Habilidades/ }));
    await user.click(screen.getByRole('checkbox', { name: 'Testing automatizado' }));
    await user.click(screen.getByRole('button', { name: 'Listo' }));
    expect(screen.getByRole('button', { name: 'Habilidades: 2 opciones elegidas' })).toBeVisible();

    rerender(<Pantalla modo="hoja" opciones={null} valoresIniciales={null} />);
    expect(screen.getByRole('button', { name: /Habilidades/ })).toBeVisible();
  });

  test('con borrador y valores controlados, «Aplicar» avisa y la pantalla manda', async () => {
    function Controlado() {
      const [valores, setValores] = useState([]);
      return (
        <FilterChip
          etiqueta="Habilidades"
          opciones={HABILIDADES}
          modo="desplegable"
          aplicarAlElegir={false}
          valores={valores}
          onAplicar={setValores}
        />
      );
    }
    const user = userEvent.setup();
    render(<Controlado />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    await user.click(screen.getByRole('checkbox', { name: 'Diseño UX/UI' }));
    expect(screen.getByRole('button', { name: 'Habilidades' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(screen.getByRole('button', { name: 'Habilidades: Diseño UX/UI' })).toBeInTheDocument();
  });

  test('el pie por defecto es «Limpiar» y «Listo»: Listo solo cierra', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo="hoja" onAplicar={onAplicar} />);

    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    await user.click(screen.getByRole('checkbox', { name: 'Diseño UX/UI' }));
    expect(onAplicar).toHaveBeenLastCalledWith(['ux']);
    expect(screen.queryByRole('button', { name: 'Aplicar' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Listo' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Habilidades: Diseño UX/UI' })).toHaveFocus();
  });

  test('con ayuda, el panel la dice y la conecta como descripción (hoja y desplegable)', async () => {
    const user = userEvent.setup();
    const AYUDA = 'Incluye a los colectivos de alcance nacional.';
    for (const modo of ['hoja', 'desplegable']) {
      const { unmount } = render(<Pantalla modo={modo} ayuda={AYUDA} />);
      await user.click(screen.getByRole('button', { name: 'Habilidades' }));
      const panel = screen.getByRole('dialog', { name: 'Habilidades' });
      expect(within(panel).getByText(AYUDA)).toBeVisible();
      expect(panel).toHaveAccessibleDescription(AYUDA);
      await user.keyboard('{Escape}');
      unmount();
    }
  });

  test('sin ayuda, el panel no dibuja descripción', async () => {
    const user = userEvent.setup();
    for (const modo of ['hoja', 'desplegable']) {
      const { unmount } = render(<Pantalla modo={modo} />);
      await user.click(screen.getByRole('button', { name: 'Habilidades' }));
      expect(screen.getByRole('dialog', { name: 'Habilidades' })).not.toHaveAccessibleDescription();
      await user.keyboard('{Escape}');
      unmount();
    }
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

  test('con limpiarEnCelular en false, el botón de la barra se marca para ocultarse en el celular', () => {
    render(
      <FilterBar hayFiltrosActivos onLimpiarFiltros={() => {}} limpiarEnCelular={false}>
        <FilterChip etiqueta="Habilidades" opciones={HABILIDADES} modo="desplegable" />
      </FilterBar>
    );
    expect(screen.getByRole('button', { name: 'Limpiar filtros', hidden: true })).toHaveAttribute(
      'data-solo-escritorio'
    );
  });

  test('por defecto, «Limpiar filtros» se ve en todos los anchos', () => {
    render(<Barra />);
    expect(screen.getByRole('button', { name: 'Limpiar filtros' })).not.toHaveAttribute(
      'data-solo-escritorio'
    );
  });
  describe('con la fila que se desliza', () => {
    afterEach(() => {
      delete Element.prototype.scrollIntoView;
    });

    function conBarra() {
      render(
        <FilterBar>
          <FilterChip etiqueta="Habilidades" opciones={HABILIDADES} modo="desplegable" />
          <FilterChip etiqueta="Estado" opciones={HABILIDADES} modo="desplegable" />
          <label>
            <input type="checkbox" />
            Solo los que reciben postulaciones
          </label>
        </FilterBar>
      );
    }

    test('al llegar con Tab, cada control se trae a la vista entero', async () => {
      const user = userEvent.setup();
      const traer = vi.fn(function traer() {});
      Element.prototype.scrollIntoView = traer;
      conBarra();

      await user.tab();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Estado' })).toHaveFocus();
      expect(traer.mock.contexts.at(-1)).toBe(screen.getByRole('button', { name: 'Estado' }));
      expect(traer).toHaveBeenLastCalledWith({ block: 'nearest', inline: 'nearest' });
    });

    test('la casilla se trae con su etiqueta, no solo el cuadrito', async () => {
      const user = userEvent.setup();
      const traer = vi.fn(function traer() {});
      Element.prototype.scrollIntoView = traer;
      conBarra();

      await user.tab();
      await user.tab();
      await user.tab();
      const casilla = screen.getByRole('checkbox');
      expect(casilla).toHaveFocus();
      expect(traer.mock.contexts.at(-1)).toBe(casilla.closest('label'));
    });

    // jsdom da por :focus-visible cualquier foco: para probar el clic y el foco programático se simula lo que hace un
    // navegador (false), y para probar el navegador que no lo entiende, que matches lance.
    function conFocusVisible(respuesta) {
      const original = Element.prototype.matches;
      return vi.spyOn(Element.prototype, 'matches').mockImplementation(function matches(selector) {
        if (selector === ':focus-visible') return respuesta();
        return original.call(this, selector);
      });
    }

    test('con el clic del puntero la fila no se mueve (solo con el foco de teclado)', async () => {
      const user = userEvent.setup();
      const traer = vi.fn(function traer() {});
      Element.prototype.scrollIntoView = traer;
      conBarra();
      const casilla = screen.getByRole('checkbox');
      const matches = conFocusVisible(() => false);
      try {
        await user.click(casilla);
        expect(casilla).toHaveFocus();
        expect(traer).not.toHaveBeenCalled();
      } finally {
        matches.mockRestore();
      }
    });

    test('el foco programático tampoco mueve la fila', () => {
      const traer = vi.fn(function traer() {});
      Element.prototype.scrollIntoView = traer;
      conBarra();
      const chip = screen.getByRole('button', { name: 'Estado' });
      const matches = conFocusVisible(() => false);
      try {
        act(() => chip.focus());
        expect(chip).toHaveFocus();
        expect(traer).not.toHaveBeenCalled();
      } finally {
        matches.mockRestore();
      }
    });

    test('si el navegador no entiende :focus-visible, lo trae igual (lo seguro)', () => {
      const traer = vi.fn(function traer() {});
      Element.prototype.scrollIntoView = traer;
      conBarra();
      const chip = screen.getByRole('button', { name: 'Estado' });
      const matches = conFocusVisible(() => {
        throw new SyntaxError('selector no soportado');
      });
      try {
        act(() => chip.focus());
        expect(chip).toHaveFocus();
        expect(traer).toHaveBeenCalledTimes(1);
      } finally {
        matches.mockRestore();
      }
    });

    test('el foco dentro del desplegable no mueve la fila', async () => {
      const user = userEvent.setup();
      const traer = vi.fn(function traer() {});
      Element.prototype.scrollIntoView = traer;
      conBarra();

      await user.click(screen.getByRole('button', { name: 'Habilidades' }));
      expect(await screen.findByRole('checkbox', { name: /React/ })).toHaveFocus();
      expect(
        traer.mock.contexts.every((c) => c.closest('[role="group"][aria-label="Filtros"]'))
      ).toBe(true);
    });
  });
});

describe.each(['desplegable', 'hoja'])('FilterChip con atajo, en modo %s', (modo) => {
  const ATAJO = {
    // 'no_esta' no es una opción: no cuenta ni se aplica
    valores: ['testing', 'no_esta', 'react'],
    textoMarcar: 'Marcar mis habilidades',
    textoQuitar: 'Quitar mis habilidades',
  };

  test('marca exactamente los valores del atajo, en el orden de las opciones, y el mismo botón los quita', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo={modo} onAplicar={onAplicar} atajo={ATAJO} valoresIniciales={['ux']} />);
    await user.click(screen.getByRole('button', { name: 'Habilidades: Diseño UX/UI' }));
    const panel = screen.getByRole('dialog', { name: 'Habilidades' });
    // El foco va a la primera opción, no al atajo; el atajo queda antes, dentro del mismo grupo
    expect(within(panel).getByRole('checkbox', { name: 'Desarrollo web con React' })).toHaveFocus();
    const grupo = within(panel).getByRole('group', { name: 'Habilidades' });
    await user.click(within(grupo).getByRole('button', { name: 'Marcar mis habilidades (2)' }));
    expect(onAplicar).toHaveBeenLastCalledWith(['react', 'testing']);
    expect(within(panel).getByRole('checkbox', { name: 'Diseño UX/UI' })).not.toBeChecked();
    // Con todos marcados, quita solo los del atajo: lo que se sumó después queda
    await user.click(within(panel).getByRole('checkbox', { name: 'Diseño UX/UI' }));
    await user.click(within(panel).getByRole('button', { name: 'Quitar mis habilidades (2)' }));
    expect(onAplicar).toHaveBeenLastCalledWith(['ux']);
    expect(
      within(panel).getByRole('button', { name: 'Marcar mis habilidades (2)' })
    ).toBeInTheDocument();
  });

  test('usar el atajo se anuncia en una región viva del panel, cada vez', async () => {
    const user = userEvent.setup();
    render(
      <Pantalla
        modo={modo}
        atajo={{
          ...ATAJO,
          anuncioMarcar: (n) => `Marcadas tus ${n} habilidades`,
          anuncioQuitar: (n) => `Quitadas tus ${n} habilidades`,
        }}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    const panel = screen.getByRole('dialog', { name: 'Habilidades' });
    const region = within(panel).getByRole('status');
    expect(region).toBeEmptyDOMElement();

    await user.click(within(panel).getByRole('button', { name: 'Marcar mis habilidades (2)' }));
    expect(region).toHaveTextContent('Marcadas tus 2 habilidades');
    await user.click(within(panel).getByRole('button', { name: 'Quitar mis habilidades (2)' }));
    expect(region).toHaveTextContent('Quitadas tus 2 habilidades');
    // El mismo texto otra vez es un nodo nuevo: el lector lo repite
    const anterior = region.firstElementChild;
    await user.click(within(panel).getByRole('button', { name: 'Marcar mis habilidades (2)' }));
    await user.click(within(panel).getByRole('button', { name: 'Quitar mis habilidades (2)' }));
    expect(region).toHaveTextContent('Quitadas tus 2 habilidades');
    expect(region.firstElementChild).not.toBe(anterior);
  });

  test('sin textos propios, el anuncio cuenta las opciones', async () => {
    const user = userEvent.setup();
    render(<Pantalla modo={modo} atajo={ATAJO} />);
    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    const panel = screen.getByRole('dialog', { name: 'Habilidades' });
    await user.click(within(panel).getByRole('button', { name: 'Marcar mis habilidades (2)' }));
    expect(within(panel).getByRole('status')).toHaveTextContent('Marcadas 2 opciones');
  });

  test('sin textos propios y con una sola opción, el anuncio va en singular', async () => {
    const user = userEvent.setup();
    render(<Pantalla modo={modo} atajo={{ ...ATAJO, valores: ['testing'] }} />);
    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    const panel = screen.getByRole('dialog', { name: 'Habilidades' });
    await user.click(within(panel).getByRole('button', { name: 'Marcar mis habilidades (1)' }));
    expect(within(panel).getByRole('status')).toHaveTextContent('Marcada 1 opción');
    await user.click(within(panel).getByRole('button', { name: 'Quitar mis habilidades (1)' }));
    expect(within(panel).getByRole('status')).toHaveTextContent('Quitada 1 opción');
  });

  test('mientras carga, su texto de espera en lugar del botón', async () => {
    const user = userEvent.setup();
    render(
      <Pantalla
        modo={modo}
        atajo={{ ...ATAJO, valores: undefined, cargando: true, textoCargando: 'Buscando…' }}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    const panel = screen.getByRole('dialog', { name: 'Habilidades' });
    expect(within(panel).getByText('Buscando…')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /mis habilidades/ })).toBeNull();
  });

  test('sin valores que estén entre las opciones, dibuja `sinValores` y no el botón', async () => {
    const user = userEvent.setup();
    render(
      <Pantalla
        modo={modo}
        atajo={{ ...ATAJO, valores: ['no_esta'], sinValores: <p>No cargaste ninguna.</p> }}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    const panel = screen.getByRole('dialog', { name: 'Habilidades' });
    expect(within(panel).getByText('No cargaste ninguna.')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /mis habilidades/ })).toBeNull();
  });

  test('con borrador, el atajo cambia el borrador y se aplica con «Aplicar»', async () => {
    const user = userEvent.setup();
    const onAplicar = vi.fn();
    render(<Pantalla modo={modo} onAplicar={onAplicar} atajo={ATAJO} aplicarAlElegir={false} />);
    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    await user.click(screen.getByRole('button', { name: 'Marcar mis habilidades (2)' }));
    expect(onAplicar).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(onAplicar).toHaveBeenLastCalledWith(['react', 'testing']);
  });

  test('con una sola opción (multiple en false) no se dibuja', async () => {
    const user = userEvent.setup();
    render(<Pantalla modo={modo} multiple={false} atajo={ATAJO} />);
    await user.click(screen.getByRole('button', { name: 'Habilidades' }));
    expect(screen.queryByRole('button', { name: /mis habilidades/ })).toBeNull();
  });
});

describe('FilterChip con atajo: teclado en el desplegable', () => {
  test('Shift+Tab desde la primera opción va al atajo y desde el atajo vuelve al chip', async () => {
    const user = userEvent.setup();
    render(
      <Pantalla
        modo="desplegable"
        atajo={{ valores: ['ux'], textoMarcar: 'Marcar mis habilidades', textoQuitar: 'Quitar' }}
      />
    );
    const chip = screen.getByRole('button', { name: 'Habilidades' });
    await user.click(chip);
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Marcar mis habilidades (1)' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(chip).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

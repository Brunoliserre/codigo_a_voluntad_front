import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import useToast from '../components/Toast/useToast.js';
import { Rol } from '../lib/enums.js';
import { usuarios } from '../mocks/fixtures/usuarios.js';
import SesionProvider from '../sesion/SesionProvider.jsx';
import Layout from './Layout.jsx';
import entrada from './Layout.catalogo.jsx';

const colaboradora = { ...usuarios.find((u) => u.rol === Rol.COLABORADORA), nombre: 'anadev' };
const colectivo = { ...usuarios.find((u) => u.rol === Rol.COLECTIVO), nombre: 'Comedor Alegre' };

function Avisar() {
  const { mostrar } = useToast();
  return (
    <>
      <h1>Página de prueba</h1>
      <button type="button" onClick={() => mostrar('Guardaste los cambios')}>
        Guardar cambios
      </button>
    </>
  );
}

function montar({ usuario = null, sinLeer, ruta = '/' } = {}) {
  const router = createMemoryRouter(
    [
      {
        element: <Layout sinLeer={sinLeer} />,
        children: [{ path: '*', element: <Avisar /> }],
      },
    ],
    { initialEntries: [ruta] }
  );
  render(
    <SesionProvider usuario={usuario}>
      <RouterProvider router={router} />
    </SesionProvider>
  );
  return router;
}

beforeAll(() => {
  window.scrollTo = vi.fn();
});

describe('Layout', () => {
  test('«Saltar al contenido» es el primer foco y lleva el foco al <main>', async () => {
    const user = userEvent.setup();
    montar();

    await user.tab();
    const salto = screen.getByRole('link', { name: 'Saltar al contenido' });
    expect(salto).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido');

    // El siguiente Tab sigue desde el contenido, no desde la cabecera.
    await user.tab();
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toHaveFocus();
  });

  test('tiene cabecera, contenido y pie como regiones', () => {
    montar();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Código a Voluntad');
  });

  test('cabecera, contenido, pie y barra inferior van en ese orden dentro del mismo marco', () => {
    // El pie baja al fondo en páginas cortas porque el contenido crece dentro del marco: las cuatro piezas tienen que
    // ser hermanas, y la barra ir después del pie (con texto grande deja de ser fija y queda al final, decisión 63).
    montar();
    const cabecera = screen.getByRole('banner');
    const contenido = screen.getByRole('main');
    const pie = screen.getByRole('contentinfo');
    const barra = screen
      .getAllByRole('navigation', { name: 'Principal' })
      .find((nav) => !cabecera.contains(nav));
    const marco = contenido.parentElement;

    expect(cabecera.parentElement).toBe(marco);
    expect(pie.parentElement).toBe(marco);
    expect(marco).toContainElement(barra);
    const orden = [cabecera, contenido, pie, barra];
    for (let i = 1; i < orden.length; i += 1) {
      expect(
        orden[i - 1].compareDocumentPosition(orden[i]) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    }
  });

  test('sin sesión también hay barra inferior, sin menú de cuenta (decisión 61)', () => {
    montar();
    const cabecera = screen.getByRole('banner');
    const navegaciones = screen.getAllByRole('navigation', { name: 'Principal' });
    expect(navegaciones).toHaveLength(2);
    const barra = navegaciones.find((nav) => !cabecera.contains(nav));
    expect(
      within(barra)
        .getAllByRole('link')
        .map((enlace) => enlace.textContent)
    ).toEqual(['Explorar', 'Ingresar', 'Crear cuenta']);
    expect(screen.queryByRole('button', { name: /^Cuenta de/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Menú' })).not.toBeInTheDocument();
    // La reserva de la barra (aire al final del pie y --reserva-nav-inferior en el marco) también va sin sesión.
    expect(screen.getByRole('contentinfo').className).toMatch(/conBarra/);
    expect(screen.getByRole('main').parentElement.className).toMatch(/conBarra/);
  });

  test('con sesión la cuenta se ve en la cabecera y en la barra inferior', () => {
    montar({ usuario: colaboradora });
    const cabecera = screen.getByRole('banner');
    expect(within(cabecera).getByRole('button', { name: 'Cuenta de anadev' })).toBeInTheDocument();

    const navegaciones = screen.getAllByRole('navigation', { name: 'Principal' });
    const barra = navegaciones.find((nav) => !cabecera.contains(nav));
    expect(within(barra).getByRole('button', { name: 'Cuenta de anadev' })).toBeInTheDocument();
  });

  test('la barra de la persona colaboradora tiene Mensajes con un contador que se lee', () => {
    montar({ usuario: colaboradora, sinLeer: 3 });
    const cabecera = screen.getByRole('banner');
    const barra = screen
      .getAllByRole('navigation', { name: 'Principal' })
      .find((nav) => !cabecera.contains(nav));

    const nombres = within(barra)
      .getAllByRole('link')
      .map((enlace) => enlace.textContent);
    expect(nombres).toHaveLength(3);
    expect(within(barra).getByRole('link', { name: 'Mensajes, 3 sin leer' })).toHaveAttribute(
      'href',
      '/mensajes'
    );
    // En la cabecera de escritorio, el mismo contador.
    expect(
      within(cabecera).getByRole('link', { name: 'Mensajes, 3 sin leer' })
    ).toBeInTheDocument();
  });

  test('la barra del colectivo no tiene Mensajes', () => {
    montar({ usuario: colectivo });
    const cabecera = screen.getByRole('banner');
    const barra = screen
      .getAllByRole('navigation', { name: 'Principal' })
      .find((nav) => !cabecera.contains(nav));

    expect(within(barra).getByRole('link', { name: 'Mis proyectos' })).toBeInTheDocument();
    expect(within(barra).getByRole('link', { name: 'Personas' })).toBeInTheDocument();
    expect(within(barra).queryByRole('link', { name: /Mensajes/ })).not.toBeInTheDocument();
    expect(within(cabecera).queryByRole('link', { name: /Mensajes/ })).not.toBeInTheDocument();
  });

  test('monta los avisos: un Toast se anuncia sin robar el foco', async () => {
    const user = userEvent.setup();
    montar({ usuario: colaboradora });

    const boton = screen.getByRole('button', { name: 'Guardar cambios' });
    await user.click(boton);
    expect(screen.getByRole('status')).toHaveTextContent('Guardaste los cambios');
    expect(boton).toHaveFocus();
  });

  test('las muestras del catálogo dibujan sin romperse', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const router = createMemoryRouter([{ path: '*', element: <Render /> }]);
      const { unmount } = render(<RouterProvider router={router} />);
      // En la cabecera: el pie también lleva la marca con el mismo enlace
      expect(
        within(screen.getByRole('banner')).getByRole('link', { name: 'Código a Voluntad, inicio' })
      ).toBeInTheDocument();
      unmount();
    }
  });

  test('publica el alto medido de la cabecera en <html> y lo saca al desmontar', () => {
    const observados = [];
    class ResizeObserverFalso {
      constructor(aviso) {
        this.aviso = aviso;
      }
      observe(elemento) {
        observados.push(elemento);
      }
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverFalso);
    const alto = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ height: 112 });
    try {
      const router = createMemoryRouter(
        [{ element: <Layout />, children: [{ path: '*', element: <Avisar /> }] }],
        { initialEntries: ['/'] }
      );
      const { unmount } = render(
        <SesionProvider usuario={null}>
          <RouterProvider router={router} />
        </SesionProvider>
      );
      expect(observados[0]?.tagName).toBe('HEADER');
      expect(document.documentElement.style.getPropertyValue('--cabecera-alto')).toBe('112px');
      unmount();
      expect(document.documentElement.style.getPropertyValue('--cabecera-alto')).toBe('');
    } finally {
      alto.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

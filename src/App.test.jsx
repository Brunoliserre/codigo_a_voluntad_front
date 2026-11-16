import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { useState } from 'react';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import ProveedorDeConsultas from './api/ProveedorDeConsultas.jsx';
import { crearQueryClientDePrueba } from './api/queryClient.js';
import App from './App.jsx';
import { FRASES } from './lib/errores.js';
import { Rol } from './lib/enums.js';
import { ID } from './mocks/fixtures/ids.js';
import { usuarios } from './mocks/fixtures/usuarios.js';
import { rutas } from './rutas.jsx';
import SesionProvider from './sesion/SesionProvider.jsx';

const colaboradora = { ...usuarios.find((u) => u.rol === Rol.COLABORADORA), nombre: 'anadev' };
const colectivo = { ...usuarios.find((u) => u.rol === Rol.COLECTIVO), nombre: 'Comedor Alegre' };
const admin = usuarios.find((u) => u.rol === Rol.ADMIN);

function montar(ruta, usuario = null) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  render(
    <ProveedorDeConsultas client={crearQueryClientDePrueba()}>
      <SesionProvider usuario={usuario}>
        <RouterProvider router={router} />
      </SesionProvider>
    </ProveedorDeConsultas>
  );
  return router;
}

// ScrollRestoration lleva la vista arriba al navegar; jsdom no implementa window.scrollTo.
beforeAll(() => {
  window.scrollTo = vi.fn();
});

// Todas las rutas de docs/ux/mapa-sitio.md, con parámetros de ejemplo, y el <h1> de su página provisoria.
// Las privadas se prueban con la sesión del rol que las ve (RutaPrivada deja pasar solo a ese rol).
const MAPA = [
  ['/', 'Una red que junta causas con quienes saben programar.', null],
  ['/proyectos', 'Explorar proyectos', null],
  // La página de proyecto pide el proyecto: se usa uno de los fixtures y se espera a que llegue.
  [`/proyectos/${ID.proyecto.turnos}`, 'Sistema de turnos para el comedor', null],
  ['/ingresar', 'Ingresar', null],
  ['/registro', 'Elegir rol', null],
  ['/registro/colaboradora', 'Crear mi cuenta para colaborar', null],
  ['/registro/colectivo', 'Sumar mi colectivo', null],
  // El <h1> es el de ErrorPage; la pestaña dice «Sesión vencida» (nombre del mapa del sitio).
  ['/sesion-vencida', 'Tu sesión venció', null],
  ['/mi-actividad/postulaciones', 'Mis postulaciones', colaboradora],
  ['/mi-actividad/colaboraciones', 'Mis colaboraciones', colaboradora],
  ['/proyectos/7/postular/3', 'Confirmación de postulación', colaboradora],
  ['/perfil', 'Mi perfil', colaboradora],
  ['/mensajes', 'Mensajes', colaboradora],
  ['/mis-proyectos', 'Mis proyectos', colectivo],
  ['/mis-proyectos/nuevo', 'Nuevo proyecto', colectivo],
  ['/mis-proyectos/7/postulaciones', 'Postulaciones recibidas', colectivo],
  ['/mis-proyectos/7/perfiles', 'Perfiles y búsquedas', colectivo],
  ['/mis-proyectos/7/equipo', 'Equipo y contactos', colectivo],
  ['/mis-proyectos/7/avance', 'Avance y logros', colectivo],
  ['/mis-proyectos/7/editar', 'Editar proyecto', colectivo],
  ['/colaboradoras', 'Buscar personas', colectivo],
  // El perfil público pide la persona: se usa una de los fixtures y se espera a que llegue.
  [`/colaboradoras/${ID.colaboradora.ana}`, 'anadev', colectivo],
  [`/colaboradoras/${ID.colaboradora.ana}/mensaje`, 'Escribirle a anadev', colectivo],
  ['/organizacion', 'Mi organización', colectivo],
  ['/admin', 'Administración', admin],
];

describe('mapa de rutas', () => {
  test.each(MAPA)('%s muestra «%s» dentro del <main>', async (ruta, titulo, usuario) => {
    montar(ruta, usuario);
    const main = screen.getByRole('main');
    expect(
      await within(main).findByRole('heading', { level: 1, name: titulo })
    ).toBeInTheDocument();
  });

  test('cada página pone su título de pestaña', () => {
    montar('/mi-actividad/postulaciones', colaboradora);
    expect(document.title).toBe('Mis postulaciones · Código a Voluntad');
  });

  test('una ruta inexistente muestra la 404 con caminos de vuelta', () => {
    montar('/no-existe/para-nada');
    expect(
      screen.getByRole('heading', { level: 1, name: 'No encontramos esta página' })
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Explorar proyectos' })
    ).toHaveAttribute('href', '/proyectos');
    expect(document.title).toBe('No encontramos esta página · Código a Voluntad');
  });

  test('un rol de registro que no existe es una 404', () => {
    montar('/registro/admin');
    expect(
      screen.getByRole('heading', { level: 1, name: 'No encontramos esta página' })
    ).toBeInTheDocument();
  });

  test('con sesión, la 404 lleva al inicio del rol y la cuenta sigue a la vista', () => {
    montar('/cualquier-cosa', colectivo);
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'href',
      '/mis-proyectos'
    );
    expect(
      within(screen.getByRole('banner')).getByRole('button', {
        name: 'Cuenta de Comedor Alegre',
      })
    ).toBeInTheDocument();
  });

  test('/admin es el inicio provisorio de la administración y lo dice', () => {
    montar('/admin', admin);
    expect(
      screen.getByText(
        'Pantalla provisoria: la administración queda fuera del alcance de la Entrega 3.'
      )
    ).toBeInTheDocument();
    expect(document.title).toBe('Administración · Código a Voluntad');
  });

  test('con sesión de administración, la 404 lleva a /admin', () => {
    montar('/cualquier-cosa', admin);
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/admin');
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: `Cuenta de ${admin.email}` })
    ).toBeInTheDocument();
  });

  test('/mi-actividad lleva a Mis postulaciones (inicio de la persona colaboradora, D28)', () => {
    const router = montar('/mi-actividad', colaboradora);
    expect(router.state.location.pathname).toBe('/mi-actividad/postulaciones');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Mis postulaciones' })
    ).toBeInTheDocument();
  });

  test('/mis-proyectos/:id lleva a sus postulaciones recibidas (D28)', () => {
    const router = montar('/mis-proyectos/7', colectivo);
    expect(router.state.location.pathname).toBe('/mis-proyectos/7/postulaciones');
  });
});

describe('navegación', () => {
  test('«atrás» vuelve a la página anterior', async () => {
    const user = userEvent.setup();
    const router = montar('/proyectos');

    // Sin sesión «Ingresar» está en la cabecera y en la barra inferior (decisión 61): va el de la cabecera.
    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Ingresar' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeInTheDocument();

    await act(() => router.navigate(-1));
    expect(router.state.location.pathname).toBe('/proyectos');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Explorar proyectos' })
    ).toBeInTheDocument();
  });

  test('el registro lee el paso de la URL (?paso=N) y sin paso, o con uno inválido, es el 1', () => {
    for (const [ruta, texto] of [
      ['/registro/colaboradora', 'Paso 1 de 3'],
      ['/registro/colaboradora?paso=2', 'Paso 2 de 3'],
      ['/registro/colectivo?paso=3', 'Paso 3 de 3'],
      ['/registro/colectivo?paso=9', 'Paso 1 de 3'],
      ['/registro/colectivo?paso=dos', 'Paso 1 de 3'],
    ]) {
      const vista = render(
        <SesionProvider usuario={null}>
          <RouterProvider router={createMemoryRouter(rutas, { initialEntries: [ruta] })} />
        </SesionProvider>
      );
      expect(within(screen.getByRole('main')).getByText(texto)).toBeInTheDocument();
      vista.unmount();
    }
  });

  test('en el registro, «atrás» vuelve al paso anterior', async () => {
    const router = montar('/registro/colaboradora?paso=1');
    await act(() => router.navigate('/registro/colaboradora?paso=2'));
    expect(screen.getByText('Paso 2 de 3')).toBeInTheDocument();

    await act(() => router.navigate(-1));
    expect(router.state.location.search).toBe('?paso=1');
    expect(screen.getByText('Paso 1 de 3')).toBeInTheDocument();
  });

  test('«atrás» funciona entre las secciones de Mi actividad, que son rutas', async () => {
    const user = userEvent.setup();
    const router = montar('/mi-actividad/postulaciones', colaboradora);
    const secciones = screen.getByRole('navigation', { name: 'Secciones de Mi actividad' });

    await user.click(within(secciones).getByRole('link', { name: 'Mis colaboraciones' }));
    expect(within(secciones).getByRole('link', { name: 'Mis colaboraciones' })).toHaveAttribute(
      'aria-current',
      'page'
    );

    await act(() => router.navigate(-1));
    expect(within(secciones).getByRole('link', { name: 'Mis postulaciones' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  test('al cambiar de página el foco va al <h1> de la página nueva', async () => {
    const user = userEvent.setup();
    montar('/');

    await user.click(screen.getByRole('link', { name: 'Explorar proyectos' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Explorar proyectos' })).toHaveFocus();
    expect(document.title).toBe('Explorar proyectos · Código a Voluntad');
  });

  test('al cargar la primera página el foco no se mueve', () => {
    montar('/proyectos');
    expect(document.body).toHaveFocus();
  });
});

/** Sesión que se puede cerrar de verdad: «Salir» deja `usuario` en null, como hará la sesión real (X-09). */
function montarConSalida(ruta, usuarioInicial) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  function ConSesion() {
    const [usuario, setUsuario] = useState(usuarioInicial);
    return (
      <SesionProvider usuario={usuario} salir={async () => setUsuario(null)}>
        <RouterProvider router={router} />
      </SesionProvider>
    );
  }
  render(
    <ProveedorDeConsultas client={crearQueryClientDePrueba()}>
      <ConSesion />
    </ProveedorDeConsultas>
  );
  return router;
}

describe('foco al navegar desde el menú de cuenta', () => {
  test('«Mi perfil» deja el foco en el h1 «Mi perfil», no en el disparador', async () => {
    const user = userEvent.setup();
    const router = montar('/proyectos', colaboradora);
    const disparador = within(screen.getByRole('banner')).getByRole('button', {
      name: 'Cuenta de anadev',
    });

    disparador.focus();
    await user.keyboard('{Enter}');
    const perfil = await screen.findByRole('menuitem', { name: 'Mi perfil' });
    await waitFor(() => expect(perfil).toHaveFocus());
    await user.keyboard('{Enter}');

    await waitFor(() => expect(router.state.location.pathname).toBe('/perfil'));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    // Radix devuelve el foco en un setTimeout posterior: se espera a que pase.
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.getByRole('heading', { level: 1, name: 'Mi perfil' })).toHaveFocus();
  });

  test('«Salir» estando en la portada deja el foco en el h1 de la portada', async () => {
    const user = userEvent.setup();
    const router = montarConSalida('/', colectivo);

    await user.click(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Cuenta de Comedor Alegre' })
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Salir' }));

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Cuenta de/ })).not.toBeInTheDocument()
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(router.state.location.pathname).toBe('/');
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Una red que junta causas con quienes saben programar.',
      })
    ).toHaveFocus();
  });
});

describe('errores al dibujar', () => {
  function Rompe() {
    throw new Error('falla de prueba');
  }

  test('si una página falla, se ve el error en español dentro del marco, con la cuenta', () => {
    const silenciar = vi.spyOn(console, 'error').mockImplementation(() => {});
    const [conLayout] = rutas;
    const router = createMemoryRouter(
      [{ ...conLayout, children: [{ path: 'rompe', element: <Rompe /> }] }],
      { initialEntries: ['/rompe'] }
    );
    render(
      <SesionProvider usuario={colectivo}>
        <RouterProvider router={router} />
      </SesionProvider>
    );

    const main = screen.getByRole('main');
    expect(
      within(main).getByRole('heading', { level: 1, name: 'Algo salió mal' })
    ).toBeInTheDocument();
    expect(within(main).getByText(FRASES.INESPERADO)).toBeInTheDocument();
    expect(within(main).getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'href',
      '/mis-proyectos'
    );
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Cuenta de Comedor Alegre' })
    ).toBeInTheDocument();
    expect(screen.queryByText(/Unexpected Application Error/)).not.toBeInTheDocument();
    expect(document.title).toBe('Algo salió mal · Código a Voluntad');
    silenciar.mockRestore();
  });

  test('si falla la carga de /catalogo, se ve el error en español en un <main>', async () => {
    const silenciar = vi.spyOn(console, 'error').mockImplementation(() => {});
    const catalogo = rutas.find((ruta) => ruta.path === '/catalogo/*');
    expect(catalogo.HydrateFallback).toBeTypeOf('function');
    const router = createMemoryRouter(
      [
        {
          ...catalogo,
          lazy: () => Promise.reject(new Error('no cargó')),
        },
      ],
      { initialEntries: ['/catalogo'] }
    );
    render(<RouterProvider router={router} />);

    const titulo = await screen.findByRole('heading', { level: 1, name: 'Algo salió mal' });
    expect(within(screen.getByRole('main')).getByText(FRASES.INESPERADO)).toBeInTheDocument();
    expect(titulo).toBeInTheDocument();
    silenciar.mockRestore();
  });
});

describe('sesión vencida', () => {
  test('pasa a Ingresar la ruta de origen si es interna', () => {
    montar(`/sesion-vencida?volver=${encodeURIComponent('/mis-proyectos/7/equipo')}`);
    expect(screen.getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent('/mis-proyectos/7/equipo')}`
    );
    expect(document.title).toBe('Sesión vencida · Código a Voluntad');
  });

  test.each(['//sitio-malo.example', '/\\sitio-malo.example', 'https://sitio-malo.example'])(
    'ignora un volver que no es una ruta interna (%s)',
    (volver) => {
      montar(`/sesion-vencida?volver=${encodeURIComponent(volver)}`);
      expect(screen.getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
        'href',
        '/ingresar'
      );
    }
  );
});

describe('App', () => {
  test('arranca sin sesión, con la cabecera de Ingresar y Crear cuenta', () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    const cabecera = screen.getByRole('banner');
    expect(within(cabecera).getByRole('link', { name: 'Ingresar' })).toBeInTheDocument();
    expect(within(cabecera).getByRole('link', { name: 'Crear cuenta' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Cuenta de/ })).not.toBeInTheDocument();
  });
});

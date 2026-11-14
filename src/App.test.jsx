import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import App from './App.jsx';
import { Rol } from './lib/enums.js';
import { usuarios } from './mocks/fixtures/usuarios.js';
import { rutas } from './rutas.jsx';
import SesionProvider from './sesion/SesionProvider.jsx';

const colaboradora = { ...usuarios.find((u) => u.rol === Rol.COLABORADORA), nombre: 'anadev' };
const colectivo = { ...usuarios.find((u) => u.rol === Rol.COLECTIVO), nombre: 'Comedor Alegre' };
const admin = usuarios.find((u) => u.rol === Rol.ADMIN);

function montar(ruta, usuario = null) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  render(
    <SesionProvider usuario={usuario}>
      <RouterProvider router={router} />
    </SesionProvider>
  );
  return router;
}

// ScrollRestoration lleva la vista arriba al navegar; jsdom no implementa window.scrollTo.
beforeAll(() => {
  window.scrollTo = vi.fn();
});

// Todas las rutas de docs/ux/mapa-sitio.md, con parámetros de ejemplo, y el <h1> de su página provisoria.
// Las privadas se prueban con la sesión del rol que las ve (hoy RutaPrivada todavía no protege: X-09).
const MAPA = [
  ['/', 'Código a Voluntad', null],
  ['/proyectos', 'Explorar proyectos', null],
  ['/proyectos/7', 'Página de proyecto', null],
  ['/ingresar', 'Ingresar', null],
  ['/registro', 'Crear una cuenta', null],
  ['/registro/colaboradora', 'Crear mi cuenta para colaborar', null],
  ['/registro/colectivo', 'Sumar mi colectivo', null],
  ['/sesion-vencida', 'Tu sesión venció', null],
  ['/mi-actividad/postulaciones', 'Mis postulaciones', colaboradora],
  ['/mi-actividad/colaboraciones', 'Mis colaboraciones', colaboradora],
  ['/proyectos/7/postular/3', 'Confirmar postulación', colaboradora],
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
  ['/colaboradoras/4', 'Perfil de la persona', colectivo],
  ['/colaboradoras/4/mensaje', 'Enviar un mensaje', colectivo],
  ['/organizacion', 'Mi organización', colectivo],
  ['/admin', 'Administración', admin],
];

describe('mapa de rutas', () => {
  test.each(MAPA)('%s muestra «%s» dentro del <main>', (ruta, titulo, usuario) => {
    montar(ruta, usuario);
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: titulo })).toBeInTheDocument();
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

    await user.click(screen.getByRole('link', { name: 'Ingresar' }));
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

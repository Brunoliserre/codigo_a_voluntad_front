import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../components/Toast/ToastProvider.jsx';
import { entrarComo, escenarios } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import Admin from './Admin.jsx';
import { MENSAJES } from './habilidad.js';

beforeAll(() => {
  window.scrollTo = vi.fn();
});

/** La pantalla en `url` con la sesión de administración (la del front y la de MSW). */
function montar(url = '/admin') {
  const usuario = entrarComo('admin');
  const router = createMemoryRouter(
    [
      {
        path: '/admin',
        element: (
          <ToastProvider>
            <Admin />
          </ToastProvider>
        ),
      },
      { path: '/ingresar', element: <p>Ingresar</p> },
    ],
    { initialEntries: [url] }
  );
  renderConQuery(<RouterProvider router={router} />, { usuario });
  return router;
}

const parametros = (router) => new URLSearchParams(router.state.location.search);
const navegacion = () => screen.getByRole('navigation', { name: 'Secciones de administración' });
const seccion = (nombre) => screen.getByRole('region', { name: nombre });
const titulosEn = (region, nivel) =>
  within(region)
    .queryAllByRole('heading', { level: nivel })
    .map((titulo) => titulo.textContent);

describe('Administración: colectivos', () => {
  test('sin ?seccion= abre Colectivos con todos los registrados', async () => {
    montar();
    const total = db.colectivos.length;

    expect(screen.getByRole('heading', { level: 1, name: 'Administración' })).toBeInTheDocument();
    expect(document.title).toBe('Administración · Código a Voluntad');
    expect(within(navegacion()).getByRole('link', { name: 'Colectivos' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(
      await screen.findByText(`Mostrando 1 a ${total} de ${total} colectivos`)
    ).toBeInTheDocument();
    expect(titulosEn(seccion('Colectivos'), 3)).toHaveLength(total);
  });

  test('pagina de a 10 con los parámetros de la API y el paginador lleva a la página siguiente', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCantidad('/api/colectivos', 25));
    const router = montar();

    expect(await screen.findByText('Mostrando 1 a 10 de 25 colectivos')).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: 'Página siguiente' })[0]);

    expect(await screen.findByText('Mostrando 11 a 20 de 25 colectivos')).toBeInTheDocument();
    expect(parametros(router).get('pagina')).toBe('2');
  });

  test('sin colectivos muestra el vacío', async () => {
    server.use(escenarios.vacio('/api/colectivos'));
    montar();
    expect(await screen.findByText('Todavía no hay colectivos registrados')).toBeInTheDocument();
  });

  test('con la red caída avisa con «Reintentar» y la navegación sigue a la vista', async () => {
    server.use(escenarios.errorDeRed('/api/colectivos'));
    montar();

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(navegacion()).toBeInTheDocument();
  });

  test('un 403 reemplaza la pantalla por la de sin permiso', async () => {
    server.use(escenarios.sinPermiso('/api/colectivos'));
    montar();

    expect(await screen.findByRole('heading', { level: 1, name: /permiso/ })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Secciones de administración' })).toBeNull();
  });

  test('una sección que no existe abre Colectivos', async () => {
    montar('/admin?seccion=otra');
    expect(await screen.findByText(/de \d+ colectivos$/)).toBeInTheDocument();
  });
});

describe('Administración: personas', () => {
  test('la navegación lleva a las personas registradas para colaborar, sin acciones', async () => {
    const user = userEvent.setup();
    const router = montar('/admin?pagina=2');
    const total = db.colaboradoras.length;

    await user.click(within(navegacion()).getByRole('link', { name: 'Personas' }));

    expect(parametros(router).get('seccion')).toBe('personas');
    // Cambiar de sección vuelve a la página 1
    expect(parametros(router).get('pagina')).toBeNull();
    expect(
      await screen.findByText(`Mostrando 1 a ${total} de ${total} personas`)
    ).toBeInTheDocument();
    const region = seccion('Personas registradas para colaborar');
    expect(within(region).getAllByRole('article')).toHaveLength(total);
    expect(within(region).queryByRole('link', { name: /Ver perfil|Enviar mensaje/ })).toBeNull();
  });
});

describe('Administración: habilidades', () => {
  const ordenadas = () =>
    db.habilidades.map((h) => h.titulo).sort((a, b) => a.localeCompare(b, 'es'));

  test('lista todas las habilidades en orden alfabético', async () => {
    montar('/admin?seccion=habilidades');
    const lista = await screen.findByRole('region', { name: 'Habilidades cargadas' });

    await waitFor(() => expect(titulosEn(lista, 4)).toEqual(ordenadas()));
    expect(
      screen.getByText(`${db.habilidades.length} habilidades, en orden alfabético`)
    ).toBeInTheDocument();
  });

  test('sin datos, cada campo dice qué falta y el foco va al primero', async () => {
    const user = userEvent.setup();
    montar('/admin?seccion=habilidades');

    await user.click(screen.getByRole('button', { name: 'Agregar habilidad' }));

    expect(await screen.findByText(MENSAJES.titulo)).toBeInTheDocument();
    expect(screen.getByText(MENSAJES.descripcion)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Nombre/ })).toHaveFocus();
  });

  test('crea la habilidad, lo confirma con un aviso y el listado la muestra', async () => {
    const user = userEvent.setup();
    montar('/admin?seccion=habilidades');
    const lista = await screen.findByRole('region', { name: 'Habilidades cargadas' });
    await waitFor(() => expect(titulosEn(lista, 4)).toHaveLength(db.habilidades.length));
    const antes = db.habilidades.length;

    await user.type(screen.getByRole('textbox', { name: /Nombre/ }), '  Testing con Cypress ');
    await user.type(
      screen.getByRole('textbox', { name: /Qué abarca/ }),
      'Pruebas de punta a punta.'
    );
    await user.click(screen.getByRole('button', { name: 'Agregar habilidad' }));

    // El aviso va en la región viva (lo anuncia el lector) y en el Toast visible
    await waitFor(() =>
      expect(
        screen.getAllByText('Agregaste la habilidad «Testing con Cypress».').length
      ).toBeGreaterThan(0)
    );
    await waitFor(() => expect(titulosEn(lista, 4)).toContain('Testing con Cypress'));
    expect(titulosEn(lista, 4)).toHaveLength(antes + 1);
    expect(screen.getByRole('textbox', { name: /Nombre/ })).toHaveValue('');
  });

  test('si ya existe, lo dice junto al nombre y no borra lo escrito', async () => {
    const user = userEvent.setup();
    montar('/admin?seccion=habilidades');

    const nombre = screen.getByRole('textbox', { name: /Nombre/ });
    await user.type(nombre, 'DESARROLLO WEB CON REACT');
    await user.type(screen.getByRole('textbox', { name: /Qué abarca/ }), 'Otra vez.');
    await user.click(screen.getByRole('button', { name: 'Agregar habilidad' }));

    expect(await screen.findByText(MENSAJES.duplicada)).toBeInTheDocument();
    expect(nombre).toHaveAttribute('aria-invalid', 'true');
    expect(nombre).toHaveValue('DESARROLLO WEB CON REACT');
    expect(nombre).toHaveFocus();
  });

  test('si la lista no carga, el alta sigue a la vista', async () => {
    server.use(escenarios.errorDeRed('/api/habilidades'));
    montar('/admin?seccion=habilidades');

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agregar habilidad' })).toBeInTheDocument();
  });
});

import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import { entrarComo, escenarios, ID } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { colaboradoraDTO } from '../../mocks/serializadores.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import CollaboratorProfile from './CollaboratorProfile.jsx';

beforeAll(() => {
  window.scrollTo = vi.fn();
});

/** El perfil en /colaboradoras/:id con la sesión de un colectivo. */
function montar(id = ID.colaboradora.ana) {
  const usuario = entrarComo('colectivo');
  const router = createMemoryRouter(
    [
      { path: '/colaboradoras', element: <p>Buscar personas</p> },
      { path: '/colaboradoras/:id', element: <CollaboratorProfile /> },
      { path: '/colaboradoras/:id/mensaje', element: <p>Enviar mensaje</p> },
    ],
    { initialEntries: [`/colaboradoras/${id}`] }
  );
  renderConQuery(<RouterProvider router={router} />, { usuario });
  return router;
}

const seccion = (nombre) => screen.getByRole('region', { name: nombre });

describe('Perfil público: con datos', () => {
  test('muestra el nombre, los pronombres, la presentación y las habilidades', async () => {
    montar();

    expect(await screen.findByRole('heading', { level: 1, name: 'anadev' })).toBeInTheDocument();
    expect(document.title).toBe('anadev · Código a Voluntad');
    expect(screen.getByText('Ella')).toBeInTheDocument();
    expect(within(seccion('Presentación')).getByText(/interfaces claras/)).toBeInTheDocument();
    expect(
      within(seccion('Habilidades')).getByRole('list', { name: 'Habilidades de anadev' })
    ).toBeInTheDocument();
  });

  test('la miga de pan vuelve a Personas', async () => {
    montar();

    const migas = await screen.findByRole('navigation', { name: /migas|ubicación|Estás en/i });
    expect(within(migas).getByRole('link', { name: 'Personas' })).toHaveAttribute(
      'href',
      '/colaboradoras'
    );
  });

  test('arma el enlace a GitHub con el usuario y dice a dónde va', async () => {
    montar();

    const enlace = await screen.findByRole('link', { name: /perfil de GitHub de anadev/ });
    expect(enlace).toHaveAttribute('href', 'https://github.com/anadev');
    expect(enlace).toHaveAccessibleName(/abre otro sitio/);
  });

  test('«Dónde participó» pone primero la actual y después la pasada, con el estado en palabras', async () => {
    montar();

    const lista = within(await screen.findByRole('region', { name: 'Dónde participó' })).getByRole(
      'list'
    );
    const renglones = within(lista).getAllByRole('listitem');
    expect(renglones).toHaveLength(2);
    expect(renglones[0]).toHaveTextContent('Sistema de turnos para el comedor');
    expect(renglones[0]).toHaveTextContent(
      /^.*En el equipo, como .+ · desde el 10 de agosto de 2026/
    );
    expect(renglones[1]).toHaveTextContent('Portal de la cooperativa');
    expect(renglones[1]).toHaveTextContent(
      /Colaboró como .+ · del 9 de marzo de 2026 al 30 de julio de 2026/
    );
    expect(within(renglones[0]).getByRole('link')).toHaveAttribute(
      'href',
      `/proyectos/${ID.proyecto.turnos}`
    );
  });

  test('una participación anónima no aparece', async () => {
    // Lucía está en Turnos de forma anónima: el backend no la manda en su perfil
    montar(ID.colaboradora.lucia);

    const region = await screen.findByRole('region', { name: 'Dónde participó' });
    expect(within(region).queryByText('Sistema de turnos para el comedor')).not.toBeInTheDocument();
  });

  test('«Escribirle a ‹nombre›» lleva a Enviar mensaje', async () => {
    montar();

    expect(await screen.findByRole('link', { name: 'Escribirle a anadev' })).toHaveAttribute(
      'href',
      `/colaboradoras/${ID.colaboradora.ana}/mensaje`
    );
  });
});

describe('Perfil público: vacíos y deshabilitado', () => {
  test('sin presentación, habilidades ni participaciones lo dice en texto, y sin cuentas no hay sección', async () => {
    const ana = colaboradoraDTO(db.colaboradoras.find((c) => c.id === ID.colaboradora.ana));
    server.use(
      http.get('/api/colaboradoras/:id', () =>
        HttpResponse.json({
          ...ana,
          presentacion: null,
          habilidades: [],
          colaboraciones: [],
          cuentaGithub: null,
          cuentaGitlab: null,
        })
      )
    );
    montar();

    await screen.findByRole('heading', { level: 1, name: 'anadev' });
    expect(screen.getByText('Todavía no escribió una presentación.')).toBeInTheDocument();
    expect(screen.getByText('Todavía no cargó habilidades.')).toBeInTheDocument();
    expect(
      screen.getByText('Todavía no participó en proyectos de Código a Voluntad.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Cuentas' })).not.toBeInTheDocument();
  });

  test('si la persona no recibe mensajes, el botón queda inactivo con el motivo', async () => {
    const tomas = db.colaboradoras.find((c) => c.id === ID.colaboradora.tomas);
    montar(tomas.id);

    const boton = await screen.findByRole('button', { name: /^Escribirle a / });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    expect(boton).toHaveAccessibleDescription(/no recibe mensajes por la plataforma\./);
  });

  test('sin proyecto activo, el botón queda inactivo y ofrece «Nuevo proyecto»', async () => {
    server.use(escenarios.vacio('/api/colectivos/:id/proyectos'));
    montar();

    const boton = await screen.findByRole('button', { name: 'Escribirle a anadev' });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    expect(boton).toHaveAccessibleDescription(/necesitás un proyecto activo/);
    expect(screen.getByRole('link', { name: 'Nuevo proyecto' })).toHaveAttribute(
      'href',
      '/mis-proyectos/nuevo'
    );
  });
});

describe('Perfil público: errores', () => {
  test('una persona que no existe es la 404 con «Volver a Buscar personas»', async () => {
    montar(ID.inexistente);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos a esta persona' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a Buscar personas' })).toHaveAttribute(
      'href',
      '/colaboradoras'
    );
  });

  test('un id mal formado también es la 404', async () => {
    montar('no-es-un-uuid');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos a esta persona' })
    ).toBeInTheDocument();
  });

  test('la red caída ofrece reintentar', async () => {
    server.use(escenarios.errorDeRed('/api/colaboradoras/:id'));
    montar();

    expect(await screen.findByText('No pudimos cargar este perfil')).toBeInTheDocument();
    expect(screen.getByText(FRASES.RED)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

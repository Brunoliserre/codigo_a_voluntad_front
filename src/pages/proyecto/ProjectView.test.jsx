import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import { entrarComo, escenarios, ID } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import ProjectPage from '../ProjectPage.jsx';

// Test de integración de la página de proyecto (N-203) con MSW: los handlers de base responden con los fixtures
// (src/mocks/fixtures) y cada escenario cambia solo la respuesta de GET /api/proyectos/:id.

const RUTA_DETALLE = '/api/proyectos/:id';

function montar(id, { usuario = null, hash = '' } = {}) {
  const router = createMemoryRouter(
    [
      { path: '/proyectos/:id', element: <ProjectPage /> },
      { path: '/proyectos/:id/postular/:perfilId', element: <h1>Confirmación de postulación</h1> },
      { path: '/proyectos', element: <h1>Explorar proyectos</h1> },
      { path: '/mis-proyectos/:id', element: <h1>Gestión del proyecto</h1> },
    ],
    { initialEntries: [`/proyectos/${id}${hash}`] }
  );
  renderConQuery(<RouterProvider router={router} />, { usuario });
  return router;
}

const titulo = (nombre) => screen.findByRole('heading', { level: 1, name: nombre });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('página de proyecto: camino feliz', () => {
  test('muestra la cabecera, los perfiles con su estado y el botón solo donde se puede postular', async () => {
    const user = userEvent.setup();
    const router = montar(ID.proyecto.turnos);

    // Mientras carga, la pantalla ya tiene su <h1> (Layout le pasa el foco al navegar)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Cargando el proyecto' })
    ).toBeInTheDocument();

    await titulo('Sistema de turnos para el comedor');
    expect(document.title).toBe('Sistema de turnos para el comedor · Código a Voluntad');
    expect(screen.getByText('Comedor Alegre')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ver el código fuente/ })).toHaveAttribute(
      'href',
      'https://github.com/comedor-alegre/turnos'
    );
    expect(screen.getByText('Todavía no hay un sitio en producción.')).toBeInTheDocument();

    // Perfil con lugar libre: botón que lleva a la confirmación (D8)
    const postularme = screen.getByRole('link', {
      name: 'Postularme a Desarrollo de la interfaz de reserva con React',
    });
    expect(postularme).toHaveAttribute(
      'href',
      `/proyectos/${ID.proyecto.turnos}/postular/${ID.perfil.turnosFrontend}`
    );

    // Perfil con el cupo lleno: sin botón, con el estado en palabras y el motivo
    expect(
      screen.queryByRole('link', { name: /Postularme a API de turnos/ })
    ).not.toBeInTheDocument();
    const lleno = screen
      .getByRole('heading', { name: 'API de turnos y de padrón de familias' })
      .closest('li');
    expect(within(lleno).getByText('Cupo completo')).toBeInTheDocument();
    expect(
      within(lleno).getByText(/El único lugar de este perfil está ocupado/)
    ).toBeInTheDocument();
    // El cupo no repite «cupo completo»: ya lo dicen la píldora y el motivo
    expect(within(lleno).getByText('1 de 1 lugar ocupado').closest('p')).toHaveTextContent(
      /^1 de 1 lugar ocupado$/
    );
    // El perfil que sí recibe postulaciones dice cuántos lugares quedan
    const conLugar = postularme.closest('li');
    expect(within(conLugar).getByText('1 de 2 lugares ocupados').closest('p')).toHaveTextContent(
      '1 de 2 lugares ocupados · 1 libre'
    );

    // Las habilidades de cada perfil van en listas con nombre (SkillList), las opcionales aparte
    expect(
      screen.getAllByRole('list', { name: /^Habilidades que pide para / }).length
    ).toBeGreaterThan(0);

    // Sin sesión se avisa que hace falta una cuenta
    expect(screen.getByText(/Para postularte hace falta una cuenta/)).toBeInTheDocument();

    await user.click(postularme);
    expect(router.state.location.pathname).toBe(
      `/proyectos/${ID.proyecto.turnos}/postular/${ID.perfil.turnosFrontend}`
    );
  });

  test('en el celular, las secciones son pestañas con el hash: Equipo y Avance y logros', async () => {
    const user = userEvent.setup();
    const router = montar(ID.proyecto.turnos);
    await titulo('Sistema de turnos para el comedor');

    // Una sección por vez: la de entrada es Perfiles. Su título repite la pestaña: queda solo para lectores de
    // pantalla, igual que el de «El proyecto en marcha», que en el celular es solo la barra de avance.
    expect(screen.getByRole('heading', { level: 2, name: 'Perfiles' })).toHaveClass(
      'visually-hidden'
    );
    expect(screen.getByRole('heading', { level: 2, name: 'El proyecto en marcha' })).toHaveClass(
      'visually-hidden'
    );
    expect(screen.getByText('De qué se trata y enlaces')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Equipo' })).not.toBeInTheDocument();

    const secciones = screen.getByRole('navigation', { name: 'Secciones del proyecto' });
    await user.click(within(secciones).getByRole('link', { name: 'Equipo' }));
    expect(router.state.location.hash).toBe('#equipo');
    const equipo = screen.getByRole('region', { name: 'Equipo' });
    // D7: la anónima ocupa su lugar sin nombre; la que tiene nombre visible aparece con él
    expect(within(equipo).getByText('Persona anónima')).toBeInTheDocument();
    expect(within(equipo).getByText('anadev')).toBeInTheDocument();
    expect(within(equipo).queryByText(/Lucía/)).not.toBeInTheDocument();
    expect(within(equipo).getByText('Lugar libre')).toBeInTheDocument();
    expect(within(equipo).getByText('Participaron')).toBeInTheDocument();
    expect(within(equipo).getByText(/2 personas en el equipo/)).toBeInTheDocument();

    await user.click(within(secciones).getByRole('link', { name: 'Avance y logros' }));
    expect(router.state.location.hash).toBe('#avance');
    const avance = screen.getByRole('region', { name: 'Avance y logros' });
    expect(
      within(avance).getByText('Alta de familias y padrón en funcionamiento')
    ).toBeInTheDocument();
    expect(within(avance).getAllByText(/45/).length).toBeGreaterThan(0);
  });

  test('en escritorio se ven las tres secciones a la vez, con el índice de anclas', async () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));
    montar(ID.proyecto.turnos);
    await titulo('Sistema de turnos para el comedor');
    for (const nombre of ['Perfiles', 'Equipo', 'Avance y logros', 'El proyecto en marcha']) {
      expect(screen.getByRole('heading', { level: 2, name: nombre })).not.toHaveClass(
        'visually-hidden'
      );
    }
    expect(screen.queryByText('De qué se trata y enlaces')).not.toBeInTheDocument();
  });
});

describe('página de proyecto: sin botón cuando no recibe postulaciones', () => {
  test('con la búsqueda cerrada, cada perfil dice «Búsqueda cerrada» y el motivo', async () => {
    montar(ID.proyecto.catalogoBibliotecas);
    await titulo('Catálogo compartido de bibliotecas populares');
    expect(screen.queryByRole('link', { name: /Postularme/ })).not.toBeInTheDocument();
    expect(screen.getByText('Búsqueda cerrada')).toBeInTheDocument();
    expect(screen.getByText(/El colectivo cerró la búsqueda/)).toBeInTheDocument();
    // Un lugar libre no se ofrece como abierto: el cupo no dice «libre»
    const perfiles = screen.getByRole('region', { name: 'Perfiles' });
    expect(within(perfiles).getAllByText(/de \d+ lugar(es)? ocupados?/).length).toBeGreaterThan(0);
    expect(within(perfiles).queryByText(/libres?$/)).not.toBeInTheDocument();
    // Colectivo de alcance nacional (ubicacion null)
    expect(screen.getByText('Alcance nacional')).toBeInTheDocument();
  });

  test('con la fecha de cierre vencida, dice cuándo cerró', async () => {
    montar(ID.proyecto.donaciones);
    await titulo('Registro de donaciones');
    expect(screen.queryByRole('link', { name: /Postularme/ })).not.toBeInTheDocument();
    expect(screen.getByText(/La búsqueda cerró el 31 de marzo de 2026/)).toBeInTheDocument();
  });

  test('un proyecto finalizado no ofrece postularse', async () => {
    montar(ID.proyecto.portalCooperativas);
    await titulo('Portal de la cooperativa');
    expect(screen.queryByRole('link', { name: /Postularme/ })).not.toBeInTheDocument();
    expect(screen.getAllByText('Proyecto finalizado').length).toBe(2);
    expect(screen.getAllByText(/El proyecto finalizó/).length).toBe(2);
  });

  test('el colectivo dueño ve «Gestionar el proyecto» y no el botón de postularse', async () => {
    const usuario = entrarComo('colectivo');
    montar(ID.proyecto.turnos, { usuario });
    await titulo('Sistema de turnos para el comedor');
    expect(screen.getByRole('link', { name: 'Gestionar el proyecto' })).toHaveAttribute(
      'href',
      `/mis-proyectos/${ID.proyecto.turnos}`
    );
    expect(screen.queryByRole('link', { name: /Postularme/ })).not.toBeInTheDocument();
    expect(
      screen.getByText('Solo las cuentas para colaborar pueden postularse a un perfil.')
    ).toBeInTheDocument();
  });

  test('una persona colaboradora con sesión ve el botón y qué se comparte', async () => {
    const usuario = entrarComo('colaboradora');
    montar(ID.proyecto.turnos, { usuario });
    await titulo('Sistema de turnos para el comedor');
    expect(
      screen.getByRole('link', {
        name: 'Postularme a Desarrollo de la interfaz de reserva con React',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Tu contacto lo ve el colectivo recién cuando acepta tu postulación.')
    ).toBeInTheDocument();
  });
});

describe('página de proyecto: vacíos y datos incompletos', () => {
  test('sin perfiles, sin equipo y sin logros, cada sección dice qué significa', async () => {
    const user = userEvent.setup();
    const proyecto = db.proyectos.find((p) => p.id === ID.proyecto.feriaVendimia);
    server.use(
      http.get(RUTA_DETALLE, () => HttpResponse.json({ ...proyectoDTO(proyecto), perfiles: [] }))
    );
    montar(ID.proyecto.feriaVendimia);
    await titulo('Tablero de la feria de la vendimia');
    expect(screen.getByText('Este proyecto todavía no tiene perfiles')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explorar otros proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
    const secciones = screen.getByRole('navigation', { name: 'Secciones del proyecto' });
    await user.click(within(secciones).getByRole('link', { name: 'Equipo' }));
    expect(screen.getByText('Todavía no hay nadie en el equipo')).toBeInTheDocument();
    await user.click(within(secciones).getByRole('link', { name: 'Avance y logros' }));
    expect(screen.getByText('Todavía no hay logros cargados')).toBeInTheDocument();
  });

  test('tolera el nombre del colectivo y de una persona en null', async () => {
    const user = userEvent.setup();
    const proyecto = db.proyectos.find((p) => p.id === ID.proyecto.turnos);
    const dto = proyectoDTO(proyecto);
    server.use(
      http.get(RUTA_DETALLE, () =>
        HttpResponse.json({
          ...dto,
          colectivo: { ...dto.colectivo, nombre: null },
          colaboraciones: dto.colaboraciones.map((c) =>
            c.colaboradora ? { ...c, colaboradora: { ...c.colaboradora, nombreVisible: null } } : c
          ),
        })
      )
    );
    montar(ID.proyecto.turnos, { hash: '#equipo' });
    await titulo('Sistema de turnos para el comedor');
    expect(screen.queryByText('Comedor Alegre')).not.toBeInTheDocument();
    expect(screen.getByText(/Liniers/)).toBeInTheDocument();
    const equipo = screen.getByRole('region', { name: 'Equipo' });
    expect(within(equipo).getAllByText('Persona del equipo').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('link', { name: 'Perfiles' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Perfiles' })).toBeInTheDocument();
  });
});

describe('página de proyecto: errores', () => {
  test('un proyecto que no existe muestra la 404 con el camino a Explorar', async () => {
    montar(ID.inexistente);
    await titulo('No encontramos este proyecto');
    expect(document.title).toBe('No encontramos este proyecto · Código a Voluntad');
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
  });

  test('un id con forma inválida también es «no existe»', async () => {
    montar('7');
    await titulo('No encontramos este proyecto');
  });

  test('sin permiso (403) muestra la página de error con un camino de vuelta', async () => {
    server.use(escenarios.sinPermiso(RUTA_DETALLE));
    montar(ID.proyecto.turnos);
    await titulo('No tenés permiso para ver este proyecto');
    expect(screen.getByText(/Tu cuenta no tiene acceso a este proyecto/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toBeInTheDocument();
  });

  test('con la red caída, avisa con un banner y «Reintentar» vuelve a pedir el proyecto', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed(RUTA_DETALLE));
    montar(ID.proyecto.turnos);
    const aviso = await screen.findByRole('alert', { name: 'No pudimos cargar el proyecto' });
    expect(within(aviso).getByText(FRASES.RED)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Página del proyecto' })
    ).toBeInTheDocument();
    expect(document.title).toBe('No pudimos cargar el proyecto · Código a Voluntad');

    server.resetHandlers();
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Sistema de turnos para el comedor' })
      ).toBeInTheDocument()
    );
  });
});

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import { entrarComo, escenarios, ID } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { paginar } from '../../mocks/respuestas.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import entrada from './MyProjects.catalogo.jsx';
import MyProjects from './MyProjects.jsx';

// Integración de Mis proyectos (ficha bruno-mis-proyectos.md): la pantalla con los hooks de src/api y MSW con los
// fixtures de src/mocks. El Comedor Alegre tiene un proyecto (turnos) con 2 postulaciones pendientes; la Huerta, uno
// (mapa de huertas) con 1.

const API = '/api/colectivos/:id/proyectos';

beforeAll(() => {
  window.scrollTo = vi.fn();
});

/** La pantalla en /mis-proyectos con la sesión (del front y de los mocks) del colectivo `quien`. */
function montar(url = '/mis-proyectos', quien = 'colectivo') {
  const usuario = entrarComo(quien);
  const router = createMemoryRouter(
    [
      { path: '/mis-proyectos', element: <MyProjects /> },
      { path: '/mis-proyectos/:id/postulaciones', element: <p>Postulaciones</p> },
      { path: '/mis-proyectos/nuevo', element: <p>Nuevo proyecto</p> },
    ],
    { initialEntries: [url] }
  );
  renderConQuery(<RouterProvider router={router} />, { usuario });
  return router;
}

const parametros = (router) => new URLSearchParams(router.state.location.search);
const lista = () => screen.getByRole('region', { name: 'Tus proyectos' });
const tarjetas = () =>
  within(lista())
    .queryAllByRole('article')
    .map((tarjeta) => within(tarjeta).getByRole('heading', { level: 3 }).textContent);

/** GET de los proyectos del colectivo con `cantidad` proyectos propios, paginados como el backend. */
function conMuchos(cantidad, { pendientes = 1 } = {}) {
  const base = proyectoDTO(db.proyectos.find((p) => p.id === ID.proyecto.turnos));
  const proyectos = Array.from({ length: cantidad }, (_, i) => ({
    ...base,
    id: `copia-${i + 1}`,
    titulo: `Proyecto número ${i + 1}`,
    ...(pendientes === null ? {} : { pendientes }),
  }));
  const pedidos = [];
  server.use(
    http.get(API, ({ request }) => {
      const url = new URL(request.url);
      pedidos.push(url.searchParams);
      const pagina = Number(url.searchParams.get('pagina') ?? 1);
      const limite = Number(url.searchParams.get('limite') ?? 10);
      return HttpResponse.json(paginar(proyectos, { pagina, limite }));
    })
  );
  return pedidos;
}

describe('Mis proyectos: con datos', () => {
  test('muestra el título, el botón para publicar y una tarjeta por proyecto con sus pendientes', async () => {
    montar();

    expect(screen.getByRole('heading', { level: 1, name: 'Mis proyectos' })).toBeInTheDocument();
    expect(document.title).toBe('Mis proyectos · Código a Voluntad');
    expect(screen.getByRole('link', { name: 'Nuevo proyecto' })).toHaveAttribute(
      'href',
      '/mis-proyectos/nuevo'
    );

    expect(await screen.findByText('Mostrando 1 a 1 de 1 proyecto')).toBeInTheDocument();
    const tarjeta = within(lista()).getByRole('article', {
      name: 'Sistema de turnos para el comedor',
    });
    expect(within(tarjeta).getByText('2 postulaciones pendientes')).toBeInTheDocument();
    // Con un solo proyecto no hay qué ordenar ni paginar
    expect(screen.queryByRole('combobox', { name: 'Ordenar por' })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
  });

  test('el título de la tarjeta lleva a la gestión del proyecto, a sus postulaciones', async () => {
    const user = userEvent.setup();
    const router = montar();

    const enlace = await screen.findByRole('link', { name: 'Sistema de turnos para el comedor' });
    expect(enlace).toHaveAttribute('href', `/mis-proyectos/${ID.proyecto.turnos}/postulaciones`);
    await user.click(enlace);

    expect(router.state.location.pathname).toBe(
      `/mis-proyectos/${ID.proyecto.turnos}/postulaciones`
    );
  });

  test('cada colectivo ve las pendientes de sus proyectos, en singular si es una', async () => {
    montar('/mis-proyectos', 'otroColectivo');

    const tarjeta = await screen.findByRole('article', { name: 'Mapa de huertas comunitarias' });
    expect(within(tarjeta).getByText('1 postulación pendiente')).toBeInTheDocument();
  });

  test('un proyecto sin pendientes dice «Sin pendientes»', async () => {
    conMuchos(1, { pendientes: 0 });
    montar();

    expect(await screen.findByText('Sin pendientes')).toBeInTheDocument();
  });

  test('si el backend no trae el campo, la tarjeta no dice nada de pendientes', async () => {
    conMuchos(2, { pendientes: null });
    montar();

    await screen.findByText('Mostrando 1 a 2 de 2 proyectos');
    expect(screen.queryByText(/pendiente/i)).not.toBeInTheDocument();
  });
});

describe('Mis proyectos: paginado, orden y estado en la URL', () => {
  test('con varias páginas, el contador es de tramo y el paginador cambia de página', async () => {
    const user = userEvent.setup();
    conMuchos(14);
    const router = montar();
    expect(await screen.findByText('Mostrando 1 a 10 de 14 proyectos')).toBeInTheDocument();
    expect(tarjetas()).toHaveLength(10);

    const paginacion = screen.getByRole('navigation', { name: 'Paginación' });
    await user.click(within(paginacion).getByRole('link', { name: 'Página 2' }));

    expect(await screen.findByText('Mostrando 11 a 14 de 14 proyectos')).toBeInTheDocument();
    expect(parametros(router).get('pagina')).toBe('2');
    expect(screen.getByRole('heading', { level: 2, name: 'Tus proyectos' })).toHaveFocus();
  });

  test('una página más allá de la última muestra la última y corrige la URL sin sumar historial', async () => {
    conMuchos(14);
    const router = montar('/mis-proyectos?pagina=9');

    expect(await screen.findByText('Mostrando 11 a 14 de 14 proyectos')).toBeInTheDocument();
    expect(parametros(router).get('pagina')).toBe('2');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  test('el orden va en la URL y al pedir, y volver a «Más recientes» lo quita', async () => {
    const user = userEvent.setup();
    const pedidos = conMuchos(14);
    const router = montar('/mis-proyectos?pagina=2');
    await screen.findByText('Mostrando 11 a 14 de 14 proyectos');

    const orden = screen.getByRole('combobox', { name: 'Ordenar por' });
    expect(
      within(orden)
        .getAllByRole('option')
        .map((opcion) => opcion.textContent)
    ).toEqual([
      'Más recientes',
      'Más antiguos',
      'Título (A a Z)',
      'Mayor avance',
      'Cierre más próximo',
    ]);

    await user.selectOptions(orden, 'titulo');
    expect(parametros(router).get('orden')).toBe('titulo');
    expect(parametros(router).has('pagina')).toBe(false); // cambiar el orden vuelve a la página 1
    await screen.findByText('Mostrando 1 a 10 de 14 proyectos');
    expect(pedidos.at(-1).get('orden')).toBe('titulo');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Ordenar por' }), 'recientes');
    expect(parametros(router).has('orden')).toBe(false);
    await waitFor(() => expect(pedidos.at(-1).has('orden')).toBe(false));
  });

  test('recargar con el orden y el estado en la URL los conserva y los manda al backend', async () => {
    const pedidos = conMuchos(3);
    montar('/mis-proyectos?estado=ACTIVO&orden=avance');

    await screen.findByText('Mostrando 1 a 3 de 3 proyectos');
    expect(pedidos[0].get('estado')).toBe('ACTIVO');
    expect(pedidos[0].get('orden')).toBe('avance');
    expect(pedidos[0].get('limite')).toBe('10');
    expect(screen.getByRole('button', { name: 'Estado: Activo' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Ordenar por' })).toHaveValue('avance');
  });

  test('un estado o un orden que no existen en la URL se ignoran y no viajan al backend', async () => {
    const pedidos = conMuchos(3);
    montar('/mis-proyectos?estado=ENCENDIDO&orden=al_azar');

    await screen.findByText('Mostrando 1 a 3 de 3 proyectos');
    expect(pedidos[0].has('estado')).toBe(false);
    expect(pedidos[0].has('orden')).toBe(false);
    expect(screen.getByRole('button', { name: 'Estado' })).toBeInTheDocument();
  });

  test('el chip de estado filtra y «Ver todos mis proyectos» lo quita', async () => {
    const user = userEvent.setup();
    const router = montar();
    await screen.findByText('Mostrando 1 a 1 de 1 proyecto');

    await user.click(screen.getByRole('button', { name: 'Estado' }));
    const hoja = await screen.findByRole('dialog', { name: 'Estado del proyecto' });
    await user.click(within(hoja).getByRole('radio', { name: 'Finalizado' }));
    expect(parametros(router).get('estado')).toBe('FINALIZADO');
    await user.click(within(hoja).getByRole('button', { name: 'Listo' }));

    // El Comedor solo tiene un proyecto activo: sin finalizados, el vacío filtrado
    expect(
      await screen.findByRole('heading', { name: 'No tenés proyectos finalizados' })
    ).toBeInTheDocument();
    await user.click(within(lista()).getByRole('button', { name: 'Ver todos mis proyectos' }));

    expect(parametros(router).has('estado')).toBe(false);
    expect(await screen.findByText('Mostrando 1 a 1 de 1 proyecto')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Tus proyectos' })).toHaveFocus();
  });
});

describe('Mis proyectos: estados', () => {
  test('sin proyectos: invita a publicar el primero', async () => {
    server.use(http.get(API, () => HttpResponse.json(paginar([], { pagina: 1, limite: 10 }))));
    montar();

    expect(
      await screen.findByRole('heading', { name: 'Todavía no publicaste ningún proyecto' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Contá qué necesita tu colectivo y recibí postulaciones de personas que programan.'
      )
    ).toBeInTheDocument();
    // El de la cabecera y el del vacío
    for (const enlace of screen.getAllByRole('link', { name: 'Nuevo proyecto' })) {
      expect(enlace).toHaveAttribute('href', '/mis-proyectos/nuevo');
    }
    expect(screen.getAllByRole('link', { name: 'Nuevo proyecto' })).toHaveLength(2);
  });

  test('cargando: el esqueleto, con el título a la vista', async () => {
    server.use(http.get(API, () => new Promise(() => {})));
    montar();

    expect(screen.getByRole('heading', { level: 1, name: 'Mis proyectos' })).toBeInTheDocument();
    expect(await screen.findByText('Cargando tus proyectos…')).toBeInTheDocument();
  });

  test('error de red: aviso con la frase de la red y «Reintentar», que vuelve a pedir', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed(API));
    montar();

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos cargar tus proyectos')).toBeInTheDocument();
    expect(within(aviso).getByText(FRASES.RED)).toBeInTheDocument();
    // Los filtros y el botón para publicar siguen a la vista
    expect(screen.getByRole('button', { name: 'Estado' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nuevo proyecto' })).toBeInTheDocument();
    expect(document.title).toBe('Mis proyectos · Código a Voluntad');

    server.resetHandlers();
    entrarComo('colectivo');
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Mostrando 1 a 1 de 1 proyecto')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('un 5xx también va en el aviso, con «Reintentar»', async () => {
    server.use(escenarios.errorDelServidor(API));
    montar();

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  test('sin permiso (403) reemplaza la pantalla con un camino de vuelta', async () => {
    server.use(escenarios.sinPermiso(API));
    montar();

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'No tenés permiso para ver esta página',
      })
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mis proyectos' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toBeInTheDocument();
  });

  test('no existe (404) reemplaza la pantalla con un camino de vuelta', async () => {
    server.use(escenarios.noEncontrado(API));
    montar();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos esta página' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mis proyectos' })).not.toBeInTheDocument();
  });
});

describe('vista de estados en /catalogo', () => {
  // Lo que tiene que verse en cada variante. Todas juntas en la misma página, como en /catalogo, dentro del router
  // de la app: cada una con su URL y su caché, sin pedir nada a la red.
  const ESPERADO = {
    'Con datos': '3 postulaciones pendientes',
    'Con el estado y el orden en la URL': 'Mostrando 1 a 3 de 3 proyectos',
    'Varias páginas': 'Mostrando 11 a 20 de 25 proyectos',
    'Más allá de la última página': 'Mostrando 21 a 25 de 25 proyectos',
    'Sin proyectos publicados': 'Todavía no publicaste ningún proyecto',
    'Sin proyectos con ese estado': 'No tenés proyectos finalizados',
    Cargando: 'Mis proyectos',
    'Error de red': FRASES.RED,
    'Error del servidor': FRASES.INESPERADO,
    'Sin permiso (403)': 'No tenés permiso para ver esta página',
    'No existe (404)': 'No encontramos esta página',
  };

  test('es una entrada de «Pantallas» con una variante por estado', () => {
    expect(entrada.grupo).toBe('Pantallas');
    expect(entrada.variantes.map((v) => v.nombre)).toEqual(Object.keys(ESPERADO));
  });

  test('todas las variantes a la vez muestran su estado, sin red y sin tocar la URL del catálogo', async () => {
    const pedidos = [];
    const anotar = ({ request }) => pedidos.push(request.url);
    server.events.on('request:start', anotar);
    const catalogo = createMemoryRouter(
      [
        {
          path: '/catalogo/:id',
          element: (
            <main>
              {entrada.variantes.map(({ nombre, render: Render }) => (
                <section key={nombre} aria-label={nombre}>
                  <Render />
                </section>
              ))}
            </main>
          ),
        },
      ],
      { initialEntries: ['/catalogo/my-projects'] }
    );
    render(<RouterProvider router={catalogo} />);

    for (const [nombre, texto] of Object.entries(ESPERADO)) {
      const seccion = screen.getByRole('region', { name: nombre });
      expect(await within(seccion).findAllByText(texto)).not.toHaveLength(0);
    }
    // «Más allá de la última página» corrigió su propia URL, no la del catálogo
    expect(catalogo.state.location.pathname).toBe('/catalogo/my-projects');
    expect(catalogo.state.location.search).toBe('');
    // Convención común (enMuestra.js): cada muestra baja dos niveles, así que empieza en <h3>
    expect(screen.queryAllByRole('heading', { level: 1 })).toHaveLength(0);
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
    const conDatos = screen.getByRole('region', { name: 'Con datos' });
    expect(
      within(conDatos).getByRole('heading', { level: 3, name: 'Mis proyectos' })
    ).toBeInTheDocument();
    expect(
      within(conDatos).getByRole('heading', { level: 4, name: 'Tus proyectos' })
    ).toBeInTheDocument();
    // Las tarjetas quedan en <h4> (ProjectCard acepta del 2 al 4) y cuentan sus pendientes en texto
    const tarjeta = within(conDatos).getAllByRole('article')[0];
    expect(within(tarjeta).getByRole('heading', { level: 4 })).toBeInTheDocument();
    expect(within(conDatos).getByText('1 postulación pendiente')).toBeInTheDocument();
    expect(within(conDatos).getAllByText('Sin pendientes')).toHaveLength(2);
    expect(pedidos).toEqual([]);
    server.events.removeListener('request:start', anotar);
  });
});

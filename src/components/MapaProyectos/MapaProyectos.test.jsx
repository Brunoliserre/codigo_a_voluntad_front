import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import L from 'leaflet';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { escenarios } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { filtrarProyectos } from '../../mocks/handlers/proyectos.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import { CENTROIDES } from '../../lib/centroides.js';
import MapaProyectos from './MapaProyectos.jsx';
import entrada from './MapaProyectos.catalogo.jsx';

afterEach(() => {
  vi.restoreAllMocks();
  delete window.matchMedia;
});

const destinoDe = (id) => `/proyectos?provincia=${id}`;

/** El mapa en /proyectos?vista=mapa con un router de memoria: `router.state.location` dice adónde llevó cada enlace. */
function montar(props = {}) {
  const alVerLista = vi.fn();
  const alLimpiar = vi.fn();
  const router = createMemoryRouter(
    [
      {
        path: '/proyectos',
        element: (
          <MapaProyectos
            filtros={{}}
            destinoDe={destinoDe}
            onVerLista={alVerLista}
            onLimpiarFiltros={alLimpiar}
            {...props}
          />
        ),
      },
    ],
    { initialEntries: ['/proyectos?vista=mapa'] }
  );
  renderConQuery(<RouterProvider router={router} />);
  return { router, alVerLista, alLimpiar };
}

/** Lo que respondería la API para cada provincia, con los fixtures y el mismo filtro que el handler de MSW. */
const totalDe = (provinciaId, filtros = {}) =>
  filtrarProyectos(db.proyectos, { ...filtros, provincia: provinciaId }).length;

const lista = () => screen.getByRole('region', { name: 'Proyectos por provincia' });
const mapa = () => screen.findByRole('region', { name: 'Mapa de proyectos por provincia' });
const textoCantidad = (n) => `${n} ${n === 1 ? 'proyecto' : 'proyectos'}`;

describe('MapaProyectos: la lista equivalente', () => {
  test('una fila por provincia de GET /provincias, con la cantidad de la API en texto', async () => {
    montar();
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    const filas = within(lista()).getAllByRole('listitem');
    expect(filas).toHaveLength(db.provincias.length);

    const cordoba = totalDe('14');
    expect(cordoba).toBeGreaterThan(0);
    const enlace = within(lista()).getByRole('link', {
      name: `Córdoba: ${textoCantidad(cordoba)}`,
    });
    expect(enlace).toHaveAttribute('href', '/proyectos?provincia=14');
  });

  test('dice que los de alcance nacional cuentan en todas las provincias', async () => {
    montar();
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    expect(
      within(lista()).getByText(/también los de colectivos que trabajan en todo el país/)
    ).toBeInTheDocument();
  });

  test('una provincia sin proyectos se nombra con su cantidad, sin enlace', async () => {
    server.use(
      http.get('/api/proyectos', ({ request }) => {
        const provincia = new URL(request.url).searchParams.get('provincia');
        const total = provincia === '14' ? 3 : 0;
        return HttpResponse.json({
          resultados: [],
          pagina: 1,
          limite: 1,
          total,
          totalPaginas: total,
        });
      })
    );
    montar();
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    expect(within(lista()).getAllByRole('link')).toHaveLength(1);
    expect(within(lista()).getByText('Catamarca').closest('p')).toHaveTextContent(
      'Catamarca: 0 proyectos'
    );
  });

  test('cada cantidad respeta los demás filtros y pide solo el total (limite=1), sin orden ni página', async () => {
    const pedidos = [];
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname === '/api/proyectos') pedidos.push(url.searchParams);
    });
    montar({
      filtros: { estado: 'ACTIVO', orden: 'titulo', pagina: 3, limite: 12, provincia: '02' },
    });
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    server.events.removeAllListeners();

    expect(pedidos).toHaveLength(db.provincias.length);
    for (const parametros of pedidos) {
      expect(parametros.get('estado')).toBe('ACTIVO');
      expect(parametros.get('limite')).toBe('1');
      expect(parametros.has('orden')).toBe(false);
      expect(parametros.has('pagina')).toBe(false);
    }
    expect(pedidos.map((p) => p.get('provincia')).sort()).toEqual(
      db.provincias.map((p) => p.id).sort()
    );
    const cordoba = totalDe('14', { estado: 'ACTIVO' });
    expect(
      within(lista()).getByRole('link', { name: `Córdoba: ${textoCantidad(cordoba)}` })
    ).toBeInTheDocument();
  });

  test('la provincia del filtro se marca con texto, no solo con color', async () => {
    montar({ provinciaElegida: '14' });
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    const fila = within(lista()).getByText('Córdoba').closest('li');
    expect(within(fila).getByText('Provincia del filtro')).toBeInTheDocument();
    expect(within(fila).getByRole('link')).toHaveAttribute('aria-current', 'true');
  });
});

describe('MapaProyectos: el mapa de Leaflet', () => {
  test('un marcador por provincia con proyectos, con la cantidad en texto y nombre accesible', async () => {
    montar();
    const region = await mapa();
    const conProyectos = db.provincias.filter((p) => totalDe(p.id) > 0 && CENTROIDES[p.id]);
    await waitFor(() =>
      expect(within(region).getAllByRole('link', { name: /proyecto/ })).toHaveLength(
        conProyectos.length
      )
    );
    const cordoba = totalDe('14');
    const marcador = within(region).getByRole('link', {
      name: `Córdoba: ${textoCantidad(cordoba)}`,
    });
    // El número se ve dentro del marcador, no solo el color o el tamaño
    expect(marcador).toHaveTextContent(String(cordoba));
    expect(marcador).toHaveAttribute('href', '/proyectos?provincia=14');
    // Una sola parada de foco por marcador: Leaflet no le pone su tabindex ni role al ícono
    expect(marcador.closest('.leaflet-marker-icon')).not.toHaveAttribute('tabindex');
    expect(marcador.closest('.leaflet-marker-icon')).not.toHaveAttribute('role');
  });

  test('se llega a un marcador con Tab y Enter lleva a la lista filtrada por esa provincia', async () => {
    const user = userEvent.setup();
    const { router } = montar();
    const region = await mapa();
    const cordoba = await within(region).findByRole('link', { name: /^Córdoba:/ });

    // Tab hasta el marcador (el contenedor del mapa y los botones de zoom van antes)
    for (let i = 0; i < 40 && document.activeElement !== cordoba; i += 1) await user.tab();
    expect(cordoba).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(router.state.location.search).toBe('?provincia=14');
  });

  test('el clic en un marcador navega con el enrutador, sin recargar', async () => {
    const user = userEvent.setup();
    const { router } = montar();
    const region = await mapa();
    await user.click(await within(region).findByRole('link', { name: /^Córdoba:/ }));
    expect(router.state.location.search).toBe('?provincia=14');
  });

  test('los botones de zoom dicen qué hacen, en español', async () => {
    montar();
    const region = await mapa();
    expect(within(region).getByRole('button', { name: 'Acercar el mapa' })).toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Alejar el mapa' })).toBeInTheDocument();
    expect(within(region).queryByRole('button', { name: /Zoom/ })).not.toBeInTheDocument();
  });

  test('la atribución de los teselados se ve', async () => {
    montar();
    const region = await mapa();
    expect(within(region).getByRole('link', { name: /OpenStreetMap/ })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/copyright'
    );
  });

  test('con «reducir movimiento» el mapa no anima el zoom ni el paneo', async () => {
    // jsdom no trae matchMedia
    window.matchMedia = vi.fn((consulta) => ({
      matches: consulta.includes('prefers-reduced-motion'),
      media: consulta,
      addEventListener() {},
      removeEventListener() {},
    }));
    const crear = vi.spyOn(L, 'map');
    montar();
    await mapa();
    expect(crear).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({
        zoomAnimation: false,
        fadeAnimation: false,
        markerZoomAnimation: false,
        inertia: false,
      })
    );
  });

  test('si el mapa no carga, queda un aviso y la lista equivalente sigue', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    montar({ cargarMapa: () => Promise.reject(new Error('Sin red')) });
    expect(await screen.findByText('No pudimos mostrar el mapa')).toBeInTheDocument();
    expect(
      within(lista()).getByRole('link', { name: `Córdoba: ${textoCantidad(totalDe('14'))}` })
    ).toBeInTheDocument();
  });
});

describe('MapaProyectos: estados', () => {
  test('cargando: la región está ocupada y anuncia qué carga', async () => {
    server.use(escenarios.cargando('/api/proyectos'));
    montar();
    expect(
      await screen.findByText('Cargando los proyectos por provincia…', {}, { timeout: 1000 })
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Proyectos por provincia' })).toBeNull();
  });

  test('vacío con filtros: ofrece limpiarlos', async () => {
    const user = userEvent.setup();
    server.use(escenarios.vacio('/api/proyectos'));
    const { alLimpiar } = montar({ conFiltros: true, textoLimpiar: 'Limpiar búsqueda y filtros' });
    expect(
      await screen.findByRole('heading', {
        name: 'Ninguna provincia tiene proyectos con estos filtros',
      })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda y filtros' }));
    expect(alLimpiar).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('mapa-leaflet')).toBeNull();
  });

  test('vacío sin filtros: todavía no hay proyectos', async () => {
    server.use(escenarios.vacio('/api/proyectos'));
    montar();
    expect(
      await screen.findByRole('heading', { name: 'Todavía no hay proyectos publicados' })
    ).toBeInTheDocument();
  });

  test('error de red: aviso con «Reintentar» y la salida a la lista', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/proyectos'));
    const { alVerLista } = montar();
    const aviso = await screen.findByRole('alert', {
      name: 'No pudimos cargar los proyectos por provincia',
    });
    expect(within(aviso).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    await user.click(within(aviso).getByRole('button', { name: 'Ver la lista de proyectos' }));
    expect(alVerLista).toHaveBeenCalledTimes(1);
  });

  test('si fallan las provincias, también avisa y «Reintentar» las vuelve a pedir', async () => {
    const user = userEvent.setup();
    server.use(http.get('/api/provincias', () => HttpResponse.error(), { once: true }));
    montar();
    const aviso = await screen.findByRole('alert', {
      name: 'No pudimos cargar los proyectos por provincia',
    });
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));
    expect(
      await screen.findByRole('region', { name: 'Proyectos por provincia' })
    ).toBeInTheDocument();
  });

  test('sin habilitar no pide las cantidades', async () => {
    const pedidos = [];
    server.events.on('request:start', ({ request }) => {
      if (new URL(request.url).pathname === '/api/proyectos') pedidos.push(request.url);
    });
    montar({ habilitado: false });
    await waitFor(() =>
      expect(screen.getByText('Cargando los proyectos por provincia…')).toBeInTheDocument()
    );
    server.events.removeAllListeners();
    expect(pedidos).toHaveLength(0);
  });
});

describe('MapaProyectos en /catalogo', () => {
  test('es una entrada de «Componentes»', () => {
    expect(entrada.grupo).toBe('Componentes');
  });

  test('cada variante muestra su estado, sin red', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const pedidos = [];
    const anotar = ({ request }) => pedidos.push(request.url);
    server.events.on('request:start', anotar);
    const ESPERADO = {
      'Con datos': 'Proyectos por provincia',
      'Provincia elegida': 'Provincia del filtro',
      Cargando: 'Cargando los proyectos por provincia…',
      'Vacío con filtros': 'Ninguna provincia tiene proyectos con estos filtros',
      'Sin proyectos publicados': 'Todavía no hay proyectos publicados',
      'Error de red': 'No pudimos cargar los proyectos por provincia',
      'El mapa no carga': 'No pudimos mostrar el mapa',
    };
    expect(entrada.variantes.map((v) => v.nombre)).toEqual(Object.keys(ESPERADO));
    render(
      <main>
        {entrada.variantes.map(({ nombre, render: Render }) => (
          <section key={nombre} aria-label={nombre}>
            <Render />
          </section>
        ))}
      </main>
    );
    for (const [nombre, texto] of Object.entries(ESPERADO)) {
      const seccion = screen.getByRole('region', { name: nombre });
      expect(
        await within(seccion).findAllByText(texto, {}, { timeout: 2000 }),
        nombre
      ).not.toHaveLength(0);
    }
    expect(pedidos).toEqual([]);
    server.events.removeListener('request:start', anotar);
  });
});

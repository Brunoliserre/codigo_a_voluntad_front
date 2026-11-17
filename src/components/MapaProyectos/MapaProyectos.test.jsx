import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import L from 'leaflet';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider, useSearchParams } from 'react-router-dom';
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
  const pantalla = renderConQuery(<RouterProvider router={router} />);
  return { router, alVerLista, alLimpiar, unmount: pantalla.unmount };
}

/** El mapa con el `estado` de la URL como filtro, como lo usa Explorar: navegar cambia los filtros sin mover el foco. */
function MapaConFiltrosDeLaUrl(props) {
  const [parametros] = useSearchParams();
  const estado = parametros.get('estado');
  return (
    <MapaProyectos
      filtros={estado ? { estado } : {}}
      destinoDe={destinoDe}
      onVerLista={() => {}}
      onLimpiarFiltros={() => {}}
      {...props}
    />
  );
}

function montarConFiltrosDeLaUrl(props = {}) {
  const router = createMemoryRouter(
    [{ path: '/proyectos', element: <MapaConFiltrosDeLaUrl {...props} /> }],
    { initialEntries: ['/proyectos?vista=mapa'] }
  );
  renderConQuery(<RouterProvider router={router} />);
  return router;
}

/**
 * Córdoba (14) con 3 proyectos sin filtro y 2 con `estado`; Mendoza (50) con 1. Las respuestas con `estado` esperan a
 * `soltar()`: mientras tanto se ve lo que queda montado.
 */
function cantidadesQueCambianConElEstado() {
  let soltar;
  const espera = new Promise((resolver) => {
    soltar = resolver;
  });
  server.use(
    http.get('/api/proyectos', async ({ request }) => {
      const parametros = new URL(request.url).searchParams;
      const conEstado = parametros.has('estado');
      if (conEstado) await espera;
      const total = { 14: conEstado ? 2 : 3, 50: 1 }[parametros.get('provincia')] ?? 0;
      return HttpResponse.json({
        resultados: [],
        pagina: 1,
        limite: 1,
        total,
        totalPaginas: total,
      });
    })
  );
  return () => soltar();
}

/** Lo que respondería la API para cada provincia, con los fixtures y el mismo filtro que el handler de MSW. */
const totalDe = (provinciaId, filtros = {}) =>
  filtrarProyectos(db.proyectos, { ...filtros, provincia: provinciaId }).length;

const lista = () => screen.getByRole('region', { name: 'Proyectos por provincia' });
const mapa = () => screen.findByRole('region', { name: 'Mapa de proyectos por provincia' });
const textoCantidad = (n) => `${n} ${n === 1 ? 'proyecto' : 'proyectos'}`;

describe('MapaProyectos: la lista equivalente', () => {
  test('una fila por provincia con proyectos, en el orden de GET /provincias, con la cantidad en texto', async () => {
    montar();
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    const filas = within(lista()).getAllByRole('listitem');
    const conProyectos = db.provincias.filter((p) => totalDe(p.id) > 0);
    expect(filas.map((fila) => fila.textContent)).toEqual(
      conProyectos.map((p) => `${p.nombre}: ${textoCantidad(totalDe(p.id))}`)
    );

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

  /** Solo Córdoba (14) y Mendoza (50) tienen proyectos. */
  function soloDosProvincias() {
    server.use(
      http.get('/api/proyectos', ({ request }) => {
        const provincia = new URL(request.url).searchParams.get('provincia');
        const total = { 14: 3, 50: 1 }[provincia] ?? 0;
        return HttpResponse.json({
          resultados: [],
          pagina: 1,
          limite: 1,
          total,
          totalPaginas: total,
        });
      })
    );
  }
  const nombresEnCero = () =>
    db.provincias.filter((p) => !['14', '50'].includes(p.id)).map((p) => p.nombre);
  const enumerar = (nombres) => new Intl.ListFormat('es', { type: 'conjunction' }).format(nombres);

  test('las provincias sin proyectos van al final, en una línea de texto y sin enlace', async () => {
    soloDosProvincias();
    montar();
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    expect(
      within(lista())
        .getAllByRole('link')
        .map((enlace) => enlace.textContent)
    ).toEqual(['Córdoba: 3 proyectos', 'Mendoza: 1 proyecto']);
    const linea = within(lista()).getByText(/^Sin proyectos: /);
    expect(linea.tagName).toBe('P');
    expect(linea).toHaveTextContent(`Sin proyectos: ${enumerar(nombresEnCero())}.`);
    // La línea va después de la lista de enlaces
    expect(
      within(lista()).getByRole('list').compareDocumentPosition(linea) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  test('con filtros, la línea dice que son las de 0 con estos filtros; la provincia del filtro se nombra', async () => {
    soloDosProvincias();
    montar({ conFiltros: true, provinciaElegida: '10' });
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    const linea = within(lista()).getByText(/^Sin proyectos con estos filtros: /);
    const nombres = nombresEnCero().map((nombre) =>
      nombre === 'Catamarca' ? 'Catamarca (provincia del filtro)' : nombre
    );
    expect(linea).toHaveTextContent(`Sin proyectos con estos filtros: ${enumerar(nombres)}.`);
  });

  test('avisa cuántas provincias tienen proyectos (onResumen), y null mientras carga', async () => {
    soloDosProvincias();
    const onResumen = vi.fn();
    montar({ onResumen });
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    await waitFor(() => expect(onResumen).toHaveBeenLastCalledWith(2));
    expect(onResumen).toHaveBeenCalledWith(null);
  });

  test('al desmontarse avisa null: al volver al mapa, Explorar no anuncia la cifra vieja', async () => {
    soloDosProvincias();
    const onResumen = vi.fn();
    const { unmount } = montar({ onResumen });
    await waitFor(() => expect(onResumen).toHaveBeenLastCalledWith(2));
    unmount();
    expect(onResumen).toHaveBeenLastCalledWith(null);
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

describe('MapaProyectos: al cambiar los filtros', () => {
  test('el mapa y la lista siguen montados con las cantidades anteriores y aria-busy hasta que llegan las nuevas', async () => {
    const soltar = cantidadesQueCambianConElEstado();
    const crear = vi.spyOn(L, 'map');
    const router = montarConFiltrosDeLaUrl();
    const region = await mapa();
    await within(region).findByRole('link', { name: 'Córdoba: 3 proyectos' });
    const titulo = within(lista()).getByRole('heading', { name: 'Proyectos por provincia' });
    // El contenedor de los dos bloques: el que lleva aria-busy
    const vista = lista().parentElement;
    expect(crear).toHaveBeenCalledTimes(1);

    await act(() => router.navigate('/proyectos?vista=mapa&estado=ACTIVO'));
    // Mientras llegan las nuevas: el mismo nodo del mapa, la lista con su título y la región ocupada
    expect(screen.getByRole('region', { name: 'Mapa de proyectos por provincia' })).toBe(region);
    expect(titulo).toBeInTheDocument();
    expect(screen.queryByText('Cargando los proyectos por provincia…')).toBeNull();
    expect(vista).toHaveAttribute('aria-busy', 'true');
    expect(within(lista()).getByRole('link', { name: 'Córdoba: 3 proyectos' })).toBeInTheDocument();

    soltar();
    expect(
      await within(region).findByRole('link', { name: 'Córdoba: 2 proyectos' })
    ).toBeInTheDocument();
    expect(within(lista()).getByRole('link', { name: 'Córdoba: 2 proyectos' })).toBeInTheDocument();
    expect(vista).not.toHaveAttribute('aria-busy');
    expect(screen.getByRole('region', { name: 'Mapa de proyectos por provincia' })).toBe(region);
    expect(crear).toHaveBeenCalledTimes(1);
  });

  test('si el foco estaba en un marcador, pasa al marcador nuevo de la misma provincia', async () => {
    const soltar = cantidadesQueCambianConElEstado();
    const router = montarConFiltrosDeLaUrl();
    const region = await mapa();
    const antes = await within(region).findByRole('link', { name: 'Córdoba: 3 proyectos' });
    act(() => antes.focus());
    expect(antes).toHaveFocus();

    await act(() => router.navigate('/proyectos?vista=mapa&estado=ACTIVO'));
    soltar();
    const despues = await within(region).findByRole('link', { name: 'Córdoba: 2 proyectos' });
    expect(despues).not.toBe(antes);
    expect(despues).toHaveFocus();
  });
});

describe('MapaProyectos: orden de la lista y el mapa', () => {
  /** Simula el ancho: `escritorio` hace coincidir (min-width: 48em). */
  function conAncho(escritorio) {
    window.matchMedia = vi.fn((consulta) => ({
      matches: escritorio && consulta.includes('min-width: 48em'),
      media: consulta,
      addEventListener() {},
      removeEventListener() {},
    }));
  }
  const antes = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

  test('en el celular la lista equivalente va antes que el mapa y no hay enlace de salto', async () => {
    conAncho(false);
    montar();
    const region = await mapa();
    expect(antes(lista(), region)).toBe(true);
    expect(screen.queryByRole('link', { name: 'Ir a la lista de provincias' })).toBeNull();
  });

  test('al cruzar 48em con el foco en la lista, el foco vuelve al mismo enlace aunque el navegador lo saque', async () => {
    let escritorio = false;
    const oyentes = new Set();
    window.matchMedia = vi.fn((consulta) => ({
      get matches() {
        return escritorio && consulta.includes('min-width: 48em');
      },
      media: consulta,
      addEventListener: (_tipo, oyente) => oyentes.add(oyente),
      removeEventListener: (_tipo, oyente) => oyentes.delete(oyente),
    }));
    const cruzar = (valor) => {
      escritorio = valor;
      act(() => oyentes.forEach((oyente) => oyente()));
    };
    // jsdom deja el foco en un nodo que se mueve; el navegador no: lo saca y cae en <body>. Se imita eso, y React
    // (restoreSelection, al cerrar el commit) se lo devuelve al elemento que lo tenía.
    for (const metodo of ['insertBefore', 'appendChild']) {
      const original = Node.prototype[metodo];
      vi.spyOn(Node.prototype, metodo).mockImplementation(function (nodo, ...resto) {
        if (nodo.isConnected && nodo.contains(document.activeElement))
          document.activeElement.blur();
        return original.call(this, nodo, ...resto);
      });
    }
    montar();
    const region = await mapa();
    const cordoba = within(lista()).getByRole('link', { name: /^Córdoba:/ });
    act(() => cordoba.focus());

    cruzar(true);
    expect(antes(region, lista())).toBe(true);
    expect(cordoba).toHaveFocus();

    cruzar(false);
    expect(antes(lista(), region)).toBe(true);
    expect(cordoba).toHaveFocus();
  });

  test('en escritorio el mapa va primero, con un enlace de salto que lleva el foco a la lista', async () => {
    const user = userEvent.setup();
    conAncho(true);
    montar();
    const region = await mapa();
    expect(antes(region, lista())).toBe(true);
    const salto = screen.getByRole('link', { name: 'Ir a la lista de provincias' });
    expect(antes(salto, region)).toBe(true);

    // Es la primera parada de foco de la vista
    await user.tab();
    expect(salto).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(within(lista()).getByRole('heading', { name: 'Proyectos por provincia' })).toHaveFocus();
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

  test('si el contenedor cambia de tamaño (el mapa flota y sigue al alto de la pantalla), Leaflet lo recalcula', async () => {
    const avisos = [];
    const observados = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(aviso) {
          avisos.push(aviso);
        }
        observe(elemento) {
          observados.push(elemento);
        }
        disconnect() {}
      }
    );
    const recalcular = vi.spyOn(L.Map.prototype, 'invalidateSize');
    try {
      montar();
      const lienzo = await mapa();
      expect(observados).toContain(lienzo);
      recalcular.mockClear();
      act(() => avisos.at(-1)());
      expect(recalcular).toHaveBeenCalledWith({ animate: false });
    } finally {
      vi.unstubAllGlobals();
    }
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

  test('vacío con filtros: sugiere otras palabras solo si hay texto buscado', async () => {
    server.use(escenarios.vacio('/api/proyectos'));
    montar({ conFiltros: true, filtros: { estado: 'PAUSADO' } });
    expect(
      await screen.findByText('Quitá algún filtro para ver más proyectos en el mapa.')
    ).toBeInTheDocument();
    expect(screen.queryByText(/otras palabras/)).toBeNull();
  });

  test('vacío con búsqueda: sugiere probar con otras palabras', async () => {
    server.use(escenarios.vacio('/api/proyectos'));
    montar({ conFiltros: true, filtros: { q: 'planetario' } });
    expect(
      await screen.findByText(
        'Probá con otras palabras o quitá algún filtro para ver más proyectos en el mapa.'
      )
    ).toBeInTheDocument();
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
      'Vacío con búsqueda':
        'Probá con otras palabras o quitá algún filtro para ver más proyectos en el mapa.',
      'Vacío solo con filtros': 'Quitá algún filtro para ver más proyectos en el mapa.',
      'Con provincias en 0': /^Sin proyectos con estos filtros: /,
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

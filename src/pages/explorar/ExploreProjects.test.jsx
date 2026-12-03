import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import { entrarComo, escenarios, ID } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { filtrarProyectos } from '../../mocks/handlers/proyectos.js';
import { paginar } from '../../mocks/respuestas.js';
import { colaboradoraDTO, proyectoDTO } from '../../mocks/serializadores.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import ExploreProjects, { ESPERA_BUSQUEDA_MS } from './ExploreProjects.jsx';
import entrada from './ExploreProjects.catalogo.jsx';

beforeAll(() => {
  window.scrollTo = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const DESDE_48EM = '(min-width: 48em)';

/**
 * Simula el ancho de la pantalla para useEscritorio: `true` desde 48em. Sin esto, jsdom no tiene matchMedia y la
 * pantalla se comporta como en el celular. Devuelve una función para cambiar el ancho con la página abierta.
 */
function conAncho(escritorio) {
  let actual = escritorio;
  const avisos = new Set();
  vi.stubGlobal('matchMedia', (consulta) => ({
    media: consulta,
    get matches() {
      return consulta === DESDE_48EM ? actual : false;
    },
    addEventListener: (_, avisar) => consulta === DESDE_48EM && avisos.add(avisar),
    removeEventListener: (_, avisar) => avisos.delete(avisar),
  }));
  return (siguiente) =>
    act(() => {
      actual = siguiente;
      avisos.forEach((avisar) => avisar());
    });
}

/**
 * La pantalla en /proyectos con un router de memoria: `router.state.location` es la URL. Con una lista de URL, el
 * historial empieza en la última. Sin `vista`, Explorar abre en la vista del ancho (decisión 74): en jsdom, sin
 * matchMedia, es el celular y abre en la lista. Las pruebas de la lista llevan igual `?vista=lista` y las del mapa
 * `?vista=mapa`; las de la vista por defecto simulan el ancho con conAncho.
 */
function montar(url = '/proyectos?vista=lista', { usuario } = {}) {
  const entradas = Array.isArray(url) ? url : [url];
  const router = createMemoryRouter(
    [
      { path: '/proyectos', element: <ExploreProjects /> },
      { path: '/proyectos/:id', element: <p>Página del proyecto</p> },
      { path: '/perfil', element: <h1>Mi perfil</h1> },
    ],
    { initialEntries: entradas, initialIndex: entradas.length - 1 }
  );
  renderConQuery(<RouterProvider router={router} />, { usuario });
  return router;
}

const parametros = (router) => new URLSearchParams(router.state.location.search);
const tarjetas = () =>
  within(screen.getByRole('region', { name: 'Proyectos' }))
    .queryAllByRole('article')
    .map((tarjeta) => within(tarjeta).getByRole('heading', { level: 3 }).textContent);

/** GET /api/proyectos con `cantidad` proyectos (copias de los fixtures), paginados como el backend. */
function conMuchosProyectos(cantidad) {
  const base = db.proyectos.map(proyectoDTO);
  const lista = Array.from({ length: cantidad }, (_, i) => ({
    ...base[i % base.length],
    id: `copia-${i + 1}`,
    titulo: `Proyecto número ${i + 1}`,
  }));
  const pedidos = [];
  server.use(
    http.get('/api/proyectos', ({ request }) => {
      const url = new URL(request.url);
      pedidos.push(url.searchParams);
      const pagina = Number(url.searchParams.get('pagina') ?? 1);
      const limite = Number(url.searchParams.get('limite') ?? 10);
      return HttpResponse.json(paginar(lista, { pagina, limite }));
    })
  );
  return pedidos;
}

describe('Explorar proyectos: camino feliz', () => {
  test('muestra el título, el contador de tramo con el sustantivo y una tarjeta por proyecto', async () => {
    montar();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Explorar proyectos' })
    ).toBeInTheDocument();
    expect(document.title).toBe('Explorar proyectos · Código a Voluntad');
    expect(await screen.findByText('Mostrando 1 a 8 de 8 proyectos')).toBeInTheDocument();
    expect(tarjetas()).toHaveLength(8);
    // 8 proyectos con 12 por página: no hay paginador ni «Limpiar filtros»
    expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Limpiar/ })).not.toBeInTheDocument();
  });

  test('la búsqueda se aplica sola al dejar de escribir, queda en la URL y vuelve a la página 1', async () => {
    const user = userEvent.setup();
    const router = montar('/proyectos?vista=lista&pagina=1');
    await screen.findByText('Mostrando 1 a 8 de 8 proyectos');

    await user.type(screen.getByRole('searchbox', { name: 'Buscar proyectos' }), 'huertas');
    await waitFor(() => expect(parametros(router).get('q')).toBe('huertas'));
    expect(parametros(router).has('pagina')).toBe(false);
    expect(await screen.findByText('Mostrando 1 a 1 de 1 proyecto')).toBeInTheDocument();
    expect(tarjetas()).toEqual(['Mapa de huertas comunitarias']);
  });

  test('un chip aplica su filtro al elegir, sin «Aplicar», y «Limpiar filtros» lo quita', async () => {
    const user = userEvent.setup();
    const router = montar();
    await screen.findByText('Mostrando 1 a 8 de 8 proyectos');

    await user.click(screen.getByRole('button', { name: 'Estado' }));
    const hoja = await screen.findByRole('dialog', { name: 'Estado del proyecto' });
    await user.click(within(hoja).getByRole('radio', { name: 'Pausado' }));
    expect(parametros(router).get('estado')).toBe('PAUSADO');
    expect(within(hoja).queryByRole('button', { name: 'Aplicar' })).not.toBeInTheDocument();
    await user.click(within(hoja).getByRole('button', { name: 'Listo' }));

    expect(await screen.findByText('Mostrando 1 a 1 de 1 proyecto')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Estado: Pausado' })).toBeInTheDocument();

    // Dos «Limpiar filtros» en el HTML, uno por ancho (decisión 10): el de la fila de chips solo desde 48em
    // (data-solo-escritorio, limpiarEnCelular={false}) y el del contador solo en el celular. jsdom no aplica el CSS.
    const limpiar = screen.getAllByRole('button', { name: 'Limpiar filtros' });
    expect(limpiar).toHaveLength(2);
    expect(limpiar.filter((boton) => boton.hasAttribute('data-solo-escritorio'))).toHaveLength(1);
    await user.click(limpiar[0]);
    expect(parametros(router).has('estado')).toBe(false);
    expect(await screen.findByText('Mostrando 1 a 8 de 8 proyectos')).toBeInTheDocument();
  });

  test('recargar con filtros en la URL los conserva: chips, casilla, orden y provincia', async () => {
    const user = userEvent.setup();
    const pedidos = conMuchosProyectos(3);
    montar(
      '/proyectos?vista=lista&habilidades=diseno_ux_ui&aceptaPostulaciones=true&provincia=14&orden=antiguos&q=mapa'
    );
    await screen.findByText('Mostrando 1 a 3 de 3 proyectos');

    expect(screen.getByRole('searchbox', { name: 'Buscar proyectos' })).toHaveValue('mapa');
    expect(screen.getByRole('button', { name: 'Habilidades: Diseño UX/UI' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Provincia: Córdoba' })).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'Solo los que reciben postulaciones' })
    ).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Ordenar por' })).toHaveValue('antiguos');

    // La aclaración de la provincia va como ayuda dentro del panel del chip (la descripción de la hoja)
    await user.click(screen.getByRole('button', { name: 'Provincia: Córdoba' }));
    const hoja = await screen.findByRole('dialog', {
      name: 'Provincia donde trabaja el colectivo',
    });
    expect(hoja).toHaveAccessibleDescription(
      'Incluye los proyectos de colectivos que trabajan en todo el país.'
    );

    // Lo que viaja al backend: la forma de src/api/consulta.js
    const ultimo = pedidos.at(-1);
    expect(ultimo.get('habilidades')).toBe('["diseno_ux_ui"]');
    expect(ultimo.get('aceptaPostulaciones')).toBe('true');
    expect(ultimo.get('provincia')).toBe('14');
    expect(ultimo.get('orden')).toBe('antiguos');
    expect(ultimo.get('limite')).toBe('12');
  });

  test('el paginador conserva los filtros y cambiar el orden vuelve a la página 1', async () => {
    const user = userEvent.setup();
    conMuchosProyectos(30);
    const router = montar('/proyectos?vista=lista&estado=ACTIVO&pagina=2');
    expect(await screen.findByText('Mostrando 13 a 24 de 30 proyectos')).toBeInTheDocument();

    const paginacion = screen.getByRole('navigation', { name: 'Paginación' });
    expect(within(paginacion).getByRole('link', { name: 'Página 3' })).toHaveAttribute(
      'href',
      '/proyectos?vista=lista&estado=ACTIVO&pagina=3'
    );
    await user.click(within(paginacion).getByRole('link', { name: 'Página 3' }));
    expect(await screen.findByText('Mostrando 25 a 30 de 30 proyectos')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Proyectos' })).toHaveFocus();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Ordenar por' }), 'antiguos');
    expect(parametros(router).get('orden')).toBe('antiguos');
    expect(parametros(router).has('pagina')).toBe(false);
    expect(parametros(router).get('estado')).toBe('ACTIVO');
  });

  test('una página más allá de la última muestra la última y corrige la URL sin sumar historial', async () => {
    conMuchosProyectos(30);
    const router = montar('/proyectos?vista=lista&pagina=9');
    expect(await screen.findByText('Mostrando 25 a 30 de 30 proyectos')).toBeInTheDocument();
    expect(parametros(router).get('pagina')).toBe('3');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  test('?pagina=9 con 3 páginas: mientras corrige nunca se ve una lista vacía con paginación', async () => {
    const base = db.proyectos.map(proyectoDTO);
    const lista = Array.from({ length: 30 }, (_, i) => ({
      ...base[i % base.length],
      id: `copia-${i + 1}`,
      titulo: `Proyecto número ${i + 1}`,
    }));
    // La página corregida tarda: mientras tanto la caché muestra el sobre de la 9 como placeholder
    let soltar;
    const espera = new Promise((resolver) => (soltar = resolver));
    server.use(
      http.get('/api/proyectos', async ({ request }) => {
        const url = new URL(request.url);
        const pagina = Number(url.searchParams.get('pagina') ?? 1);
        if (pagina === 3) await espera;
        return HttpResponse.json(paginar(lista, { pagina, limite: 12 }));
      })
    );
    let listaVaciaConPaginacion = false;
    let seVioElVacio = false;
    const observador = new MutationObserver(() => {
      const region = document.querySelector('nav[aria-label="Paginación"]');
      if (region && document.querySelectorAll('article').length === 0) {
        listaVaciaConPaginacion = true;
      }
      // Tampoco el vacío: hay proyectos, solo que no en la página 9
      if (document.body.textContent.includes('Todavía no hay proyectos publicados')) {
        seVioElVacio = true;
      }
    });
    observador.observe(document.body, { childList: true, subtree: true });
    try {
      const router = montar('/proyectos?vista=lista&pagina=9');
      await waitFor(() => expect(parametros(router).get('pagina')).toBe('3'));
      // Corrigiendo: el esqueleto, sin paginador ni contador
      expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
      // El esqueleto ocupa la lista (su región está ocupada)
      expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
      expect(screen.queryByText(/^Mostrando/)).not.toBeInTheDocument();

      soltar();
      expect(await screen.findByText('Mostrando 25 a 30 de 30 proyectos')).toBeInTheDocument();
      expect(tarjetas()).toHaveLength(6);
      expect(listaVaciaConPaginacion).toBe(false);
      expect(seVioElVacio).toBe(false);
    } finally {
      observador.disconnect();
    }
  });
});

describe('Explorar proyectos: vacíos', () => {
  test('sin resultados con filtros ofrece quitarlos', async () => {
    const user = userEvent.setup();
    const router = montar('/proyectos?vista=lista&q=nada-que-coincida');
    expect(
      await screen.findByRole('heading', {
        name: 'No hay proyectos con esta búsqueda y estos filtros',
      })
    ).toBeInTheDocument();
    const region = screen.getByRole('region', {
      name: 'No hay proyectos con esta búsqueda y estos filtros',
    });
    await user.click(within(region).getByRole('button', { name: 'Limpiar búsqueda y filtros' }));
    expect(parametros(router).has('q')).toBe(false);
    expect(await screen.findByText('Mostrando 1 a 8 de 8 proyectos')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar proyectos' })).toHaveValue('');
    // El botón del vacío desapareció: el foco quedó en el título de la lista, no en el <body>
    expect(screen.getByRole('heading', { level: 2, name: 'Proyectos' })).toHaveFocus();
  });

  test('con 0 resultados y ?pagina=5 muestra el vacío y borra la página de la URL con replace', async () => {
    server.use(escenarios.vacio('/api/proyectos'));
    const router = montar('/proyectos?vista=lista&orden=antiguos&pagina=5');
    expect(
      await screen.findByRole('heading', { name: 'Todavía no hay proyectos publicados' })
    ).toBeInTheDocument();
    await waitFor(() => expect(parametros(router).has('pagina')).toBe(false));
    expect(parametros(router).get('orden')).toBe('antiguos');
    expect(router.state.historyAction).toBe('REPLACE');
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  test('sin proyectos publicados lo dice y, sin sesión, invita a sumar un colectivo', async () => {
    server.use(escenarios.vacio('/api/proyectos'));
    montar();
    expect(
      await screen.findByRole('heading', { name: 'Todavía no hay proyectos publicados' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sumar mi colectivo' })).toHaveAttribute(
      'href',
      '/registro/colectivo'
    );
  });
});

describe('Explorar proyectos: un sobre de la página pedida sin resultados', () => {
  test('con total > 0 y resultados [] muestra el vacío, no se queda cargando', async () => {
    server.use(
      http.get('/api/proyectos', () =>
        HttpResponse.json({ resultados: [], pagina: 1, limite: 12, total: 5, totalPaginas: 1 })
      )
    );
    montar();
    expect(
      await screen.findByRole('heading', { name: 'Todavía no hay proyectos publicados' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
  });
});

describe('Explorar proyectos: foco, búsqueda y habilidades desconocidas', () => {
  test('«Limpiar filtros» del contador deja el foco en el título de la lista', async () => {
    const user = userEvent.setup();
    const router = montar('/proyectos?vista=lista&estado=PAUSADO');
    await screen.findByText('Mostrando 1 a 1 de 1 proyecto');

    const delContador = screen
      .getAllByRole('button', { name: 'Limpiar filtros' })
      .find((boton) => !boton.hasAttribute('data-solo-escritorio'));
    await user.click(delContador);
    expect(parametros(router).has('estado')).toBe(false);
    expect(await screen.findByText('Mostrando 1 a 8 de 8 proyectos')).toBeInTheDocument();
    expect(delContador).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Proyectos' })).toHaveFocus();
  });

  test('una búsqueda pendiente no pisa un «atrás»', async () => {
    const user = userEvent.setup();
    const router = montar(['/proyectos?vista=lista&q=huertas', '/proyectos?vista=lista&q=turnos']);
    const campo = screen.getByRole('searchbox', { name: 'Buscar proyectos' });
    expect(campo).toHaveValue('turnos');

    await user.type(campo, ' y más');
    await act(() => router.navigate(-1));
    expect(parametros(router).get('q')).toBe('huertas');
    expect(campo).toHaveValue('huertas');

    // Pasado el tiempo de espera, la búsqueda que había quedado pendiente no se aplica
    await act(() => new Promise((listo) => setTimeout(listo, ESPERA_BUSQUEDA_MS + 200)));
    expect(parametros(router).get('q')).toBe('huertas');
    expect(campo).toHaveValue('huertas');
  });

  test('un código de habilidad que no está en el catálogo no cuenta como filtro ni viaja a la API', async () => {
    const pedidos = conMuchosProyectos(3);
    montar('/proyectos?vista=lista&habilidades=no_existe');
    expect(await screen.findByText('Mostrando 1 a 3 de 3 proyectos')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Habilidades' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Limpiar/ })).not.toBeInTheDocument();
    expect(pedidos.length).toBeGreaterThan(0);
    for (const pedido of pedidos) expect(pedido.has('habilidades')).toBe(false);
  });

  test('con habilidades en la URL, la lista espera al catálogo y manda solo los códigos conocidos', async () => {
    const pedidos = conMuchosProyectos(3);
    server.use(escenarios.cargando('/api/habilidades', { ms: 150 }));
    montar('/proyectos?vista=lista&habilidades=no_existe&habilidades=diseno_ux_ui');
    expect(await screen.findByText('Mostrando 1 a 3 de 3 proyectos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Habilidades: Diseño UX/UI' })).toBeInTheDocument();
    expect(pedidos.map((pedido) => pedido.get('habilidades'))).toEqual(['["diseno_ux_ui"]']);
  });

  test('si el catálogo de habilidades falla, las de la URL no se mandan ni cuentan como filtro', async () => {
    const pedidos = conMuchosProyectos(3);
    server.use(escenarios.errorDeRed('/api/habilidades'));
    montar('/proyectos?vista=lista&habilidades=diseno_ux_ui');
    expect(await screen.findByText('Mostrando 1 a 3 de 3 proyectos')).toBeInTheDocument();
    expect(
      await screen.findByRole('status', {
        name: 'No pudimos cargar todas las opciones de los filtros',
      })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Limpiar/ })).not.toBeInTheDocument();
    for (const pedido of pedidos) expect(pedido.has('habilidades')).toBe(false);
  });
});

describe('Explorar proyectos: errores', () => {
  test('con la red caída muestra un banner con la frase y «Reintentar», sin perder el título ni los filtros', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/proyectos'));
    montar('/proyectos?vista=lista&estado=ACTIVO');

    const banner = await screen.findByRole('alert', { name: 'No pudimos cargar los proyectos' });
    expect(within(banner).getByText(FRASES.RED)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Explorar proyectos' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Estado: Activo' })).toBeInTheDocument();

    // Vuelve la red: «Reintentar» trae la lista
    server.resetHandlers();
    await user.click(within(banner).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText(/^Mostrando 1 a \d+ de \d+ proyectos?$/)).toBeInTheDocument();
  });

  test('«Reintentar» con el teclado no pierde el foco: ni mientras reintenta ni al llegar la lista', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/proyectos'));
    montar();
    const banner = await screen.findByRole('alert', { name: 'No pudimos cargar los proyectos' });
    const boton = within(banner).getByRole('button', { name: 'Reintentar' });

    // Vuelve la red, pero la respuesta espera: se ve el estado «reintentando»
    let soltar;
    const respuesta = new Promise((resolver) => (soltar = resolver));
    server.use(
      http.get('/api/proyectos', async () => {
        await respuesta;
        return HttpResponse.json(paginar(db.proyectos.map(proyectoDTO), { pagina: 1, limite: 12 }));
      })
    );
    boton.focus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(boton).toHaveAttribute('aria-busy', 'true'));
    expect(boton).toBeInTheDocument();
    expect(boton).toHaveFocus();

    soltar();
    expect(await screen.findByText(/^Mostrando 1 a \d+ de \d+ proyectos?$/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Proyectos' })).toHaveFocus();
  });

  test('si el reintento vuelve a fallar, el aviso y el botón siguen, con el foco', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/proyectos'));
    montar();
    const banner = await screen.findByRole('alert', { name: 'No pudimos cargar los proyectos' });
    const boton = within(banner).getByRole('button', { name: 'Reintentar' });
    let pedidos = 0;
    server.use(
      http.get('/api/proyectos', () => {
        pedidos += 1;
        return HttpResponse.error();
      })
    );
    boton.focus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(pedidos).toBe(1));
    await waitFor(() => expect(boton).not.toHaveAttribute('aria-busy'));
    expect(boton).toBeInTheDocument();
    expect(boton).toHaveFocus();
    expect(screen.getByRole('alert', { name: 'No pudimos cargar los proyectos' })).toBe(banner);

    // El aviso no cambió, así que la falla repetida se dice en una región aria-live aparte, sin mover el foco
    const anuncio = `Seguimos sin poder cargar los proyectos. ${FRASES.RED}`;
    const region = screen.getByTestId('falla-repetida');
    expect(region).toHaveTextContent(anuncio);
    const primerAnuncio = region.firstElementChild;

    // Otra falla: el texto es el mismo, pero el nodo es nuevo para que se vuelva a anunciar
    await user.keyboard('{Enter}');
    await waitFor(() => expect(pedidos).toBe(2));
    await waitFor(() => expect(region.firstElementChild).not.toBeNull());
    await waitFor(() => expect(boton).not.toHaveAttribute('aria-busy'));
    expect(region).toHaveTextContent(anuncio);
    expect(region.firstElementChild).not.toBe(primerAnuncio);
    expect(boton).toHaveFocus();
    expect(screen.getByRole('alert', { name: 'No pudimos cargar los proyectos' })).toBe(banner);
  });

  test('un 404 muestra la página de «no existe» con su camino de vuelta', async () => {
    server.use(escenarios.noEncontrado('/api/proyectos'));
    montar();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos esta página' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
  });

  test('un 403 muestra la página de «sin permiso»', async () => {
    server.use(escenarios.sinPermiso('/api/proyectos'));
    montar();
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'No tenés permiso para ver esta página',
      })
    ).toBeInTheDocument();
    expect(document.title).toBe('Sin permiso · Código a Voluntad');
  });

  test('un 401 muestra «Tu sesión venció» y el ingreso vuelve a la misma URL, con su página', async () => {
    conMuchosProyectos(30);
    server.use(escenarios.sinSesion('/api/proyectos'));
    montar('/proyectos?vista=lista&estado=ACTIVO&pagina=2');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tu sesión venció' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent('/proyectos?vista=lista&estado=ACTIVO&pagina=2')}`
    );
    expect(document.title).toBe('Sesión vencida · Código a Voluntad');
  });

  test('un 500 va en el aviso de la lista, no reemplaza la pantalla', async () => {
    server.use(escenarios.errorDelServidor('/api/proyectos'));
    montar();
    expect(
      await screen.findByRole('alert', { name: 'No pudimos cargar los proyectos' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Explorar proyectos' })
    ).toBeInTheDocument();
    expect(document.title).toBe('Explorar proyectos · Código a Voluntad');
  });

  test('si fallan las opciones de los filtros, la lista sigue y se puede reintentar', async () => {
    server.use(escenarios.errorDeRed('/api/habilidades'));
    montar();
    expect(await screen.findByText('Mostrando 1 a 8 de 8 proyectos')).toBeInTheDocument();
    expect(
      await screen.findByRole('status', {
        name: 'No pudimos cargar todas las opciones de los filtros',
      })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Habilidades' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Estado' })).toBeInTheDocument();
  });
});

describe('Explorar: vista Mapa o Lista (N-403, decisiones 65 y 74)', () => {
  const selector = () => screen.getByRole('group', { name: 'Forma de ver los resultados' });

  test('desde 48em, sin ?vista abre en el mapa, con «Mapa» primero; «Lista» la escribe en la URL con los filtros y la página', async () => {
    const user = userEvent.setup();
    conAncho(true);
    const router = montar('/proyectos?estado=ACTIVO&pagina=2');
    expect(
      within(selector())
        .getAllByRole('button')
        .map((boton) => boton.textContent)
    ).toEqual(['Mapa', 'Lista']);
    const mapa = within(selector()).getByRole('button', { name: 'Mapa' });
    const lista = within(selector()).getByRole('button', { name: 'Lista' });
    expect(mapa).toHaveAttribute('aria-pressed', 'true');
    expect(lista).toHaveAttribute('aria-pressed', 'false');
    expect(document.title).toBe('Explorar proyectos · Código a Voluntad');
    expect(
      await screen.findByRole('region', { name: 'Proyectos por provincia' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Ordenar por' })).not.toBeInTheDocument();
    expect(screen.queryByText(/^Mostrando/)).not.toBeInTheDocument();
    expect(tarjetas()).toHaveLength(0);

    conMuchosProyectos(30);
    await user.click(lista);
    expect(parametros(router).get('vista')).toBe('lista');
    expect(parametros(router).get('estado')).toBe('ACTIVO');
    expect(parametros(router).get('pagina')).toBe('2');
    expect(lista).toHaveAttribute('aria-pressed', 'true');
    expect(lista).toHaveFocus();
    // La página que quedó en la URL vale en la lista
    expect(await screen.findByText('Mostrando 13 a 24 de 30 proyectos')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Ordenar por' })).toBeInTheDocument();
    expect(document.title).toBe('Explorar proyectos · Código a Voluntad');

    // «atrás» vuelve al mapa
    await act(() => router.navigate(-1));
    expect(parametros(router).has('vista')).toBe(false);
    expect(
      await screen.findByRole('region', { name: 'Proyectos por provincia' })
    ).toBeInTheDocument();
  });

  test('en el celular, sin ?vista abre en la lista; «Mapa» escribe ?vista=mapa y «atrás» vuelve a la lista', async () => {
    const user = userEvent.setup();
    conAncho(false);
    const router = montar('/proyectos?estado=ACTIVO');
    const mapa = within(selector()).getByRole('button', { name: 'Mapa' });
    const lista = within(selector()).getByRole('button', { name: 'Lista' });
    expect(lista).toHaveAttribute('aria-pressed', 'true');
    expect(mapa).toHaveAttribute('aria-pressed', 'false');
    expect(await screen.findByText(/^Mostrando 1 a/)).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Proyectos por provincia' })
    ).not.toBeInTheDocument();

    await user.click(mapa);
    expect(parametros(router).get('vista')).toBe('mapa');
    expect(parametros(router).get('estado')).toBe('ACTIVO');
    expect(mapa).toHaveAttribute('aria-pressed', 'true');
    expect(mapa).toHaveFocus();
    expect(
      await screen.findByRole('region', { name: 'Proyectos por provincia' })
    ).toBeInTheDocument();

    await act(() => router.navigate(-1));
    expect(parametros(router).has('vista')).toBe(false);
    expect(lista).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByText(/^Mostrando 1 a/)).toBeInTheDocument();
  });

  test('?vista=lista y ?vista=mapa valen igual en cualquier ancho', async () => {
    conAncho(true);
    montar('/proyectos?vista=lista');
    expect(within(selector()).getByRole('button', { name: 'Lista' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(await screen.findByText('Mostrando 1 a 8 de 8 proyectos')).toBeInTheDocument();
  });

  test('si el ancho cambia sin ?vista, la vista lo sigue con un solo pedido nuevo y sin mover el foco que no estaba en nada', async () => {
    const pedidos = [];
    const anotar = ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname === '/api/proyectos' && !url.searchParams.has('provincia')) {
        pedidos.push(url.searchParams);
      }
    };
    server.events.on('request:start', anotar);
    const cambiarAncho = conAncho(true);
    const router = montar('/proyectos');
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^Proyectos en/));
    expect(pedidos.map((p) => p.get('limite'))).toEqual(['1']);

    await cambiarAncho(false);
    expect(await screen.findByText('Mostrando 1 a 8 de 8 proyectos')).toBeInTheDocument();
    server.events.removeListener('request:start', anotar);
    expect(pedidos.map((p) => p.get('limite'))).toEqual(['1', '12']);
    // La URL no se toca: sin `vista` sigue valiendo la del ancho
    expect(router.state.location.search).toBe('');
    expect(document.body).toHaveFocus();
  });

  test('si el ancho cambia con el foco en algo que se desmonta, el foco va al título de la lista', async () => {
    const cambiarAncho = conAncho(false);
    montar('/proyectos');
    await screen.findByText('Mostrando 1 a 8 de 8 proyectos');
    screen.getByRole('combobox', { name: 'Ordenar por' }).focus();

    await cambiarAncho(true);
    expect(
      await screen.findByRole('region', { name: 'Proyectos por provincia' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Ordenar por' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Proyectos' })).toHaveFocus();
  });

  test('al pasar al mapa, el contador dice en cuántas provincias hay proyectos, sin sumarlos', async () => {
    const user = userEvent.setup();
    const router = montar('/proyectos?vista=lista&estado=ACTIVO');
    await screen.findByText(/^Mostrando/);
    await user.click(within(selector()).getByRole('button', { name: 'Mapa' }));
    expect(parametros(router).get('vista')).toBe('mapa');
    const conProyectos = db.provincias.filter(
      (p) => filtrarProyectos(db.proyectos, { estado: 'ACTIVO', provincia: p.id }).length > 0
    ).length;
    expect(conProyectos).toBeGreaterThan(1);
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        `Proyectos en ${conProyectos} provincias`
      )
    );
  });

  test('tocar la vista que ya está elegida no suma una entrada al historial, pero la deja escrita en la URL', async () => {
    const user = userEvent.setup();
    conAncho(true);
    const router = montar('/proyectos');
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    expect(parametros(router).get('vista')).toBeNull();

    await user.click(within(selector()).getByRole('button', { name: 'Mapa' }));

    // Elegir una vista la deja explícita (decisión 74), reemplazando la entrada: «atrás» no vuelve al mismo mapa
    expect(parametros(router).get('vista')).toBe('mapa');
    expect(router.state.historyAction).toBe('REPLACE');

    // Con la vista ya escrita, tocarla otra vez no navega
    const antes = router.state.location.key;
    await user.click(within(selector()).getByRole('button', { name: 'Mapa' }));
    expect(router.state.location.key).toBe(antes);
  });

  test('un enlace con ?vista=mapa abre el mapa también en el celular', async () => {
    montar('/proyectos?vista=mapa');
    expect(within(selector()).getByRole('button', { name: 'Mapa' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(
      await screen.findByRole('region', { name: 'Proyectos por provincia' })
    ).toBeInTheDocument();
  });

  test('recargar el mapa conserva los filtros: las cantidades usan los mismos filtros', async () => {
    const pedidos = [];
    const anotar = ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname === '/api/proyectos' && url.searchParams.has('provincia')) {
        pedidos.push(url.searchParams);
      }
    };
    server.events.on('request:start', anotar);
    montar('/proyectos?vista=mapa&estado=PAUSADO');
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    server.events.removeListener('request:start', anotar);
    expect(pedidos).toHaveLength(db.provincias.length);
    expect(pedidos.every((p) => p.get('estado') === 'PAUSADO' && p.get('limite') === '1')).toBe(
      true
    );
  });

  test('una provincia de la lista equivalente lleva a la lista filtrada por esa provincia, con los demás filtros', async () => {
    const user = userEvent.setup();
    const router = montar('/proyectos?vista=mapa&aceptaPostulaciones=true');
    const provincias = await screen.findByRole('region', { name: 'Proyectos por provincia' });
    await user.click(within(provincias).getByRole('link', { name: /^Córdoba:/ }));

    expect(parametros(router).get('provincia')).toBe('14');
    expect(parametros(router).get('aceptaPostulaciones')).toBe('true');
    expect(parametros(router).get('vista')).toBe('lista');
    expect(within(selector()).getByRole('button', { name: 'Lista' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    // El enlace se desmontó: el foco no queda en <body>, va al título de la lista
    expect(screen.getByRole('heading', { level: 2, name: 'Proyectos' })).toHaveFocus();
    expect(await screen.findByRole('button', { name: /^Provincia/ })).toBeInTheDocument();
  });

  test('en el mapa, el pedido de la pantalla trae solo el total: limite=1, sin orden ni página', async () => {
    const pedidos = [];
    const anotar = ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname === '/api/proyectos' && !url.searchParams.has('provincia')) {
        pedidos.push(url.searchParams);
      }
    };
    server.events.on('request:start', anotar);
    montar('/proyectos?vista=mapa&estado=ACTIVO&orden=titulo&pagina=2');
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    server.events.removeListener('request:start', anotar);
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].get('limite')).toBe('1');
    expect(pedidos[0].get('estado')).toBe('ACTIVO');
    expect(pedidos[0].has('orden')).toBe(false);
    expect(pedidos[0].has('pagina')).toBe(false);
  });

  test('en el mapa, un 403 de /proyectos sigue reemplazando la pantalla', async () => {
    server.use(escenarios.sinPermiso('/api/proyectos'));
    montar('/proyectos?vista=mapa');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'No tenés permiso para ver esta página',
      })
    ).toBeInTheDocument();
  });

  test('al pasar del mapa a la lista no se ve el sobre del mapa (una sola tarjeta) mientras llega la página', async () => {
    const user = userEvent.setup();
    let soltar;
    const espera = new Promise((resolver) => {
      soltar = resolver;
    });
    let totalesDelMapa = 0;
    server.use(
      http.get('/api/proyectos', async ({ request }) => {
        const parametros = new URL(request.url).searchParams;
        if (parametros.has('provincia')) return undefined;
        if (parametros.get('limite') === '1') {
          totalesDelMapa += 1;
          return undefined;
        }
        await espera;
        return undefined;
      })
    );
    montar('/proyectos?vista=mapa');
    await screen.findByRole('region', { name: 'Proyectos por provincia' });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^Proyectos en/));
    expect(totalesDelMapa).toBe(1);

    await user.click(within(selector()).getByRole('button', { name: 'Lista' }));
    expect(screen.queryByText(/^Mostrando 1 a 1 de/)).not.toBeInTheDocument();
    expect(tarjetas()).toHaveLength(0);

    soltar();
    expect(await screen.findByText('Mostrando 1 a 8 de 8 proyectos')).toBeInTheDocument();
  });

  test('si fallan las cantidades, «Ver la lista de proyectos» pasa a la lista', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/proyectos', ({ request }) =>
        new URL(request.url).searchParams.has('provincia') ? HttpResponse.error() : undefined
      )
    );
    const router = montar('/proyectos?vista=mapa');
    const aviso = await screen.findByRole('alert', {
      name: 'No pudimos cargar los proyectos por provincia',
    });
    await user.click(within(aviso).getByRole('button', { name: 'Ver la lista de proyectos' }));
    expect(parametros(router).get('vista')).toBe('lista');
    expect(await screen.findByText('Mostrando 1 a 8 de 8 proyectos')).toBeInTheDocument();
  });
});

describe('vista de estados en /catalogo', () => {
  // Lo que tiene que verse en cada variante. Todas juntas en la misma página, como en /catalogo, dentro del router
  // de la app: cada una con su URL y su caché, sin pedir nada a la red.
  const ESPERADO = {
    'Vista de mapa': /^Proyectos en \d+ provincias$/,
    'Con datos': 'Mostrando 1 a 8 de 8 proyectos',
    'Con filtros en la URL': 'Mostrando 1 a 1 de 1 proyecto',
    'Con sesión de colaboradora': 'Mostrando 1 a 8 de 8 proyectos',
    'Varias páginas': 'Mostrando 13 a 24 de 30 proyectos',
    'Más allá de la última página': 'Mostrando 25 a 30 de 30 proyectos',
    'Sin resultados con filtros': 'No hay proyectos con esta búsqueda y estos filtros',
    'Sin proyectos publicados': 'Todavía no hay proyectos publicados',
    'Sin proyectos publicados, con sesión': 'Todavía no hay proyectos publicados',
    Cargando: 'Explorar proyectos',
    'Error de red': FRASES.RED,
    'Sin permiso (403)': 'No tenés permiso para ver esta página',
    'No existe (404)': 'No encontramos esta página',
    'Opciones de filtros sin cargar': 'No pudimos cargar todas las opciones de los filtros',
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
      { initialEntries: ['/catalogo/explore-projects'] }
    );
    render(<RouterProvider router={catalogo} />);

    for (const [nombre, texto] of Object.entries(ESPERADO)) {
      const seccion = screen.getByRole('region', { name: nombre });
      expect(await within(seccion).findAllByText(texto)).not.toHaveLength(0);
    }
    // «Más allá de la última página» corrigió su propia URL, no la del catálogo
    expect(catalogo.state.location.pathname).toBe('/catalogo/explore-projects');
    expect(catalogo.state.location.search).toBe('');
    // Convención común (enMuestra.js): cada muestra baja dos niveles, así que empieza en <h3>
    expect(screen.queryAllByRole('heading', { level: 1 })).toHaveLength(0);
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
    const conDatos = screen.getByRole('region', { name: 'Con datos' });
    expect(
      within(conDatos).getByRole('heading', { level: 3, name: 'Explorar proyectos' })
    ).toBeInTheDocument();
    expect(
      within(conDatos).getByRole('heading', { level: 4, name: 'Proyectos' })
    ).toBeInTheDocument();
    // Las tarjetas quedan en <h4> (ProjectCard acepta del 2 al 4)
    const tarjeta = within(conDatos).getAllByRole('article')[0];
    expect(within(tarjeta).getByRole('heading', { level: 4 })).toBeInTheDocument();
    expect(pedidos).toEqual([]);
    server.events.removeListener('request:start', anotar);
  });
});

// Pedido de Nico (paso 4): buscador y filtros flotantes debajo de la cabecera, y el mapa fijo al lado de la lista.
describe('Explorar: buscador, filtros y mapa flotantes', () => {
  test('los chips quedan fuera del formulario de búsqueda, en su grupo, y el aviso de opciones no flota', async () => {
    montar();
    const busqueda = screen.getByRole('search', { name: 'Buscar proyectos' });
    expect(
      within(busqueda).getByRole('searchbox', { name: 'Buscar proyectos' })
    ).toBeInTheDocument();
    const filtros = await screen.findByRole('group', { name: 'Filtros' });
    expect(busqueda).not.toContainElement(filtros);
  });

  test('publica la reserva de lo que flota en la pantalla y la quita al desmontar', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      }
    );
    try {
      const router = createMemoryRouter([{ path: '/proyectos', element: <ExploreProjects /> }], {
        initialEntries: ['/proyectos?vista=lista'],
      });
      const { container, unmount } = renderConQuery(<RouterProvider router={router} />);
      const pantalla = container.firstElementChild;
      // jsdom no aplica el CSS: nada queda pegado y la reserva es 0px (el alto real lo mide C2 con Cypress)
      expect(pantalla.style.getPropertyValue('--reserva-filtros')).toBe('0px');
      expect(document.documentElement.style.getPropertyValue('--reserva-filtros')).toBe('');
      unmount();
      expect(pantalla.style.getPropertyValue('--reserva-filtros')).toBe('');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

// Pedido de Nico (segunda iteración): con sesión de colaboradora, el chip «Habilidades» ofrece marcar las del perfil.
describe('Explorar: «Marcar mis habilidades»', () => {
  // Los códigos de Ana en el orden del catálogo (el de las opciones del chip)
  const codigosDeAna = () => {
    const ana = db.colaboradoras.find((c) => c.id === ID.colaboradora.ana);
    return db.habilidades.filter((h) => ana.habilidadIds.includes(h.id)).map((h) => h.codigo);
  };

  /** Pedidos a GET /api/colaboradoras/:id (el perfil), para ver que sin sesión de colaboradora no se piden. */
  function anotarPerfiles() {
    const pedidos = [];
    const anotar = ({ request }) => {
      if (/\/api\/colaboradoras\/[^/]+$/.test(new URL(request.url).pathname))
        pedidos.push(request.url);
    };
    server.events.on('request:start', anotar);
    return { pedidos, dejar: () => server.events.removeListener('request:start', anotar) };
  }

  async function abrirHabilidades(user) {
    await user.click(await screen.findByRole('button', { name: 'Habilidades' }));
    return screen.findByRole('dialog', { name: 'Habilidades que busca el proyecto' });
  }

  test('marca exactamente las habilidades del perfil, queda en la URL y el mismo botón las quita', async () => {
    const user = userEvent.setup();
    const usuario = entrarComo('colaboradora');
    const router = montar('/proyectos?vista=lista&habilidades=diseno_ux_ui', { usuario });
    await user.click(await screen.findByRole('button', { name: 'Habilidades: Diseño UX/UI' }));
    const panel = await screen.findByRole('dialog', { name: 'Habilidades que busca el proyecto' });
    // La ayuda dice la semántica de la API: alcanza con una
    expect(panel).toHaveAccessibleDescription(
      'Muestra los proyectos que piden al menos una de las habilidades elegidas.'
    );
    // El foco sigue yendo a la primera opción; el atajo está antes
    const opciones = within(panel).getAllByRole('checkbox');
    expect(opciones[0]).toHaveFocus();
    const marcar = await within(panel).findByRole('button', { name: 'Marcar mis habilidades (3)' });
    await user.click(marcar);
    // Reemplaza lo elegido: sale Diseño UX/UI, que Ana no tiene
    expect(parametros(router).getAll('habilidades')).toEqual(codigosDeAna());
    const marcadas = within(panel)
      .getAllByRole('checkbox', { checked: true })
      .map((casilla) => casilla.value);
    expect(marcadas).toEqual(codigosDeAna());
    const quitar = within(panel).getByRole('button', { name: 'Quitar mis habilidades (3)' });
    expect(quitar).toHaveFocus();
    // El foco queda en el botón: la región viva del panel dice qué pasó
    expect(within(panel).getByRole('status')).toHaveTextContent('Marcadas tus 3 habilidades');
    await user.click(quitar);
    expect(parametros(router).getAll('habilidades')).toEqual([]);
    expect(within(panel).getByRole('status')).toHaveTextContent('Quitadas tus 3 habilidades');
    expect(within(panel).queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
    expect(
      within(panel).getByRole('button', { name: 'Marcar mis habilidades (3)' })
    ).toBeInTheDocument();
  });

  test('la lista se pide con las habilidades del perfil, como cualquier selección', async () => {
    const user = userEvent.setup();
    const pedidos = conMuchosProyectos(3);
    const usuario = entrarComo('colaboradora');
    montar('/proyectos?vista=lista', { usuario });
    const panel = await abrirHabilidades(user);
    await user.click(
      await within(panel).findByRole('button', { name: 'Marcar mis habilidades (3)' })
    );
    await waitFor(() =>
      expect(pedidos.at(-1).get('habilidades')).toBe(JSON.stringify(codigosDeAna()))
    );
  });

  test('funciona igual en la vista Mapa: el filtro es común y la vista no cambia', async () => {
    const user = userEvent.setup();
    const usuario = entrarComo('colaboradora');
    const router = montar('/proyectos?vista=mapa', { usuario });
    const panel = await abrirHabilidades(user);
    await user.click(
      await within(panel).findByRole('button', { name: 'Marcar mis habilidades (3)' })
    );
    expect(parametros(router).getAll('habilidades')).toEqual(codigosDeAna());
    expect(parametros(router).get('vista')).toBe('mapa');
  });

  test('mientras llega el perfil, una línea de espera ocupa el lugar del botón', async () => {
    const user = userEvent.setup();
    server.use(escenarios.cargando('/api/colaboradoras/:id'));
    const usuario = entrarComo('colaboradora');
    montar('/proyectos?vista=lista', { usuario });
    const panel = await abrirHabilidades(user);
    expect(within(panel).getByText('Buscando las habilidades de tu perfil…')).toBeInTheDocument();
    expect(
      within(panel).queryByRole('button', { name: /mis habilidades/ })
    ).not.toBeInTheDocument();
  });

  test('sin habilidades cargadas, en lugar del botón va un aviso con el enlace a Mi perfil', async () => {
    const user = userEvent.setup();
    const ana = db.colaboradoras.find((c) => c.id === ID.colaboradora.ana);
    server.use(
      http.get('/api/colaboradoras/:id', () =>
        HttpResponse.json(colaboradoraDTO({ ...ana, habilidadIds: [] }))
      )
    );
    const usuario = entrarComo('colaboradora');
    const router = montar('/proyectos?vista=lista', { usuario });
    const panel = await abrirHabilidades(user);
    expect(
      await within(panel).findByText(/Todavía no cargaste habilidades en tu perfil\./)
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole('button', { name: /mis habilidades/ })
    ).not.toBeInTheDocument();
    await user.click(within(panel).getByRole('link', { name: 'Cargalas en Mi perfil' }));
    expect(router.state.location.pathname).toBe('/perfil');
  });

  test('si el perfil no llega, no hay atajo y el filtro sigue igual', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/colaboradoras/:id'));
    const usuario = entrarComo('colaboradora');
    montar('/proyectos?vista=lista', { usuario });
    const panel = await abrirHabilidades(user);
    await waitFor(() =>
      expect(within(panel).queryByText('Buscando las habilidades de tu perfil…')).toBeNull()
    );
    expect(
      within(panel).queryByRole('button', { name: /mis habilidades/ })
    ).not.toBeInTheDocument();
    expect(within(panel).getAllByRole('checkbox').length).toBeGreaterThan(0);
  });

  test.each([
    ['sin sesión', () => null],
    ['con sesión de colectivo', () => entrarComo('colectivo')],
  ])('%s no aparece ni se pide ningún perfil', async (_, sesion) => {
    const user = userEvent.setup();
    const { pedidos, dejar } = anotarPerfiles();
    try {
      montar('/proyectos?vista=lista', { usuario: sesion() });
      const panel = await abrirHabilidades(user);
      expect(within(panel).getAllByRole('checkbox').length).toBeGreaterThan(0);
      expect(
        within(panel).queryByRole('button', { name: /mis habilidades/ })
      ).not.toBeInTheDocument();
      expect(within(panel).queryByText(/habilidades en tu perfil/)).not.toBeInTheDocument();
      expect(pedidos).toEqual([]);
    } finally {
      dejar();
    }
  });
});

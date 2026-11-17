import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import axe from 'axe-core';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import ProveedorDeConsultas from '../../api/ProveedorDeConsultas.jsx';
import { crearQueryClientDePrueba } from '../../api/queryClient.js';
import Layout from '../../layout/Layout.jsx';
import SesionProvider from '../../sesion/SesionProvider.jsx';
import { FRASES } from '../../lib/errores.js';
import { FRASE_NO_ENCONTRADO_EN_LA_PORTADA } from './fraseDeLaPortada.js';
import { Rol } from '../../lib/enums.js';
import { numero } from '../../lib/formato.js';
import { claves } from '../../api/claves.js';
import { entrarComo, escenarios, fixtures, ID } from '../../mocks';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import HomePage from '../HomePage.jsx';
import entrada from './Landing.catalogo.jsx';

// La ruta `/` con una página de Explorar mínima, para ver adónde lleva el buscador.
function montar({ usuario = null, ruta = '/' } = {}) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <HomePage /> },
      { path: '/proyectos', element: <p>Explorar proyectos (prueba)</p> },
    ],
    { initialEntries: [ruta] }
  );
  const vista = renderConQuery(<RouterProvider router={router} />, { usuario });
  return { router, ...vista };
}

const colaboradora = {
  ...fixtures.usuarios.find((u) => u.rol === Rol.COLABORADORA),
  nombre: 'anadev',
};
const colectivo = {
  ...fixtures.usuarios.find((u) => u.rol === Rol.COLECTIVO),
  nombre: 'Comedor Alegre',
};
const admin = fixtures.usuarios.find((u) => u.rol === Rol.ADMIN);

// Lo que responde GET /api/cifras con los fixtures de base
const cifrasDeBase = {
  proyectosActivos: fixtures.proyectos.filter((p) => p.estado === 'ACTIVO').length,
  colectivos: fixtures.colectivos.length,
  colaboradoras: fixtures.colaboradoras.length,
  colaboraciones: fixtures.colaboraciones.filter((c) =>
    ['ACEPTADA', 'FINALIZADA'].includes(c.estado)
  ).length,
};
const NOMBRE_DE_LAS_CIFRAS = 'Cifras de la plataforma, al día de hoy';

/** GET /api/cifras con estas cifras; devuelve la lista de pedidos que llegaron. */
function conCifras(cifras) {
  const pedidos = [];
  server.use(
    http.get('/api/cifras', ({ request }) => {
      pedidos.push(new URL(request.url));
      return HttpResponse.json(cifras);
    })
  );
  return pedidos;
}

/** Región de una sección de la portada, por el nombre de su encabezado. */
const seccion = (nombre) => screen.getByRole('region', { name: nombre });

/**
 * Espera a que lleguen las tarjetas de los destacados (los carteles de rol también son <article>, así que se
 * busca solo dentro de «Búsquedas abiertas»). Los tests que no miran los datos igual esperan, para no dejar pedidos
 * en vuelo al terminar.
 */
const esperarLosDestacados = () => within(seccion('Búsquedas abiertas')).findAllByRole('article');

describe('portada: camino feliz', () => {
  test('el único <h1> es el título y la pestaña lleva el nombre del sitio', async () => {
    montar();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Una red que junta causas con quienes saben programar.',
      })
    ).toBeInTheDocument();
    expect(document.title).toBe('Código a Voluntad');
    // Espera a que lleguen los datos para no dejar pedidos en vuelo al terminar el test
    expect(await esperarLosDestacados()).not.toHaveLength(0);
  });

  test('la bajada usa la excepción de marca de la portada (D22)', async () => {
    montar();
    expect(screen.getByText(/los que saben de software se postulan/)).toBeInTheDocument();
    await esperarLosDestacados();
  });

  test('las cuatro cifras salen de GET /cifras, con su período y su fuente (N-402)', async () => {
    conCifras({ proyectosActivos: 5, colectivos: 7, colaboradoras: 312, colaboraciones: 1234 });
    montar();

    const cifras = seccion(NOMBRE_DE_LAS_CIFRAS);
    const items = await within(cifras).findAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      '5proyectos activos',
      '7colectivos',
      '312personas registradas para colaborar',
      '1.234colaboraciones aceptadas o finalizadas',
    ]);
    expect(
      within(cifras).getByText(/Al día de hoy, según los registros de la plataforma\./)
    ).toBeInTheDocument();
    // Lo que no cuenta, dicho: las postulaciones sin acuerdo no son colaboraciones
    expect(
      within(cifras).getByText(/no incluyen las postulaciones pendientes, rechazadas ni canceladas/)
    ).toBeInTheDocument();
    // Nadie dice «colaboradoras» en la interfaz (voz neutra, D22)
    expect(screen.queryByText(/colaboradoras/i)).not.toBeInTheDocument();
    await esperarLosDestacados();
  });

  test('con los datos de base, las cifras son las de los fixtures', async () => {
    montar();

    const cifras = seccion(NOMBRE_DE_LAS_CIFRAS);
    expect(await within(cifras).findAllByRole('listitem')).toHaveLength(4);
    expect(
      within(cifras).getByText('personas registradas para colaborar').previousSibling
    ).toHaveTextContent(numero(cifrasDeBase.colaboradoras));
    expect(within(cifras).getByText('colectivos').previousSibling).toHaveTextContent(
      numero(cifrasDeBase.colectivos)
    );
    await esperarLosDestacados();
  });

  test('en singular, los rótulos concuerdan', async () => {
    conCifras({ proyectosActivos: 1, colectivos: 1, colaboradoras: 1, colaboraciones: 1 });
    montar();

    const cifras = seccion(NOMBRE_DE_LAS_CIFRAS);
    expect(await within(cifras).findByText('proyecto activo')).toBeInTheDocument();
    expect(within(cifras).getByText('colectivo')).toBeInTheDocument();
    expect(within(cifras).getByText('persona registrada para colaborar')).toBeInTheDocument();
    expect(within(cifras).getByText('colaboración aceptada o finalizada')).toBeInTheDocument();
    await esperarLosDestacados();
  });

  test('las cifras piden GET /cifras, una vez y sin parámetros, y ya no derivan de los listados', async () => {
    const pedidosDeCifras = conCifras(cifrasDeBase);
    const delListadoDeProyectos = [];
    const delListadoDePersonas = [];
    server.use(
      http.get('/api/proyectos', ({ request }) => {
        delListadoDeProyectos.push(new URL(request.url).searchParams);
      }),
      http.get('/api/colaboradoras', ({ request }) => {
        delListadoDePersonas.push(new URL(request.url).searchParams);
      })
    );
    montar();
    await esperarLosDestacados();
    await within(seccion(NOMBRE_DE_LAS_CIFRAS)).findAllByRole('listitem');

    expect(pedidosDeCifras).toHaveLength(1);
    expect([...pedidosDeCifras[0].searchParams.keys()]).toEqual([]);
    // Solo salió el pedido de los destacados (limite=3): ningún listado de una fila para contar
    expect(delListadoDeProyectos.some((consulta) => consulta.get('limite') === '1')).toBe(false);
    expect(delListadoDePersonas).toEqual([]);
  });

  test('una cifra en cero es un dato real y se muestra', async () => {
    conCifras({ proyectosActivos: 0, colectivos: 3, colaboradoras: 0, colaboraciones: 0 });
    montar();

    const cifras = seccion(NOMBRE_DE_LAS_CIFRAS);
    const items = await within(cifras).findAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      '0proyectos activos',
      '3colectivos',
      '0personas registradas para colaborar',
      '0colaboraciones aceptadas o finalizadas',
    ]);
    await esperarLosDestacados();
  });

  test('los destacados son los activos que reciben postulaciones, hasta tres, con ProjectCard', async () => {
    const pedidos = [];
    server.use(
      http.get('/api/proyectos', ({ request }) => {
        pedidos.push(new URL(request.url).searchParams);
      })
    );
    montar();

    const destacados = seccion('Búsquedas abiertas');
    const tarjetas = await within(destacados).findAllByRole('article');
    expect(tarjetas.length).toBeGreaterThan(0);
    expect(tarjetas.length).toBeLessThanOrEqual(3);
    for (const tarjeta of tarjetas) {
      expect(within(tarjeta).getByRole('link')).toHaveAttribute(
        'href',
        expect.stringMatching(/^\/proyectos\/[0-9a-f-]{36}$/)
      );
    }
    // Pide lo que dice destacados.js
    const delListado = pedidos.find((consulta) => consulta.get('limite') === '3');
    expect(delListado.get('aceptaPostulaciones')).toBe('true');
    expect(delListado.get('orden')).toBe('recientes');
    // Un proyecto con la convocatoria cerrada y uno finalizado no aparecen
    const sinBusqueda = fixtures.proyectos.find((p) => p.id === ID.proyecto.catalogoBibliotecas);
    const finalizado = fixtures.proyectos.find((p) => p.id === ID.proyecto.portalCooperativas);
    expect(within(destacados).queryByText(sinBusqueda.titulo)).not.toBeInTheDocument();
    expect(within(destacados).queryByText(finalizado.titulo)).not.toBeInTheDocument();
    expect(
      within(destacados).getByRole('link', { name: 'Ver todos los proyectos' })
    ).toHaveAttribute('href', '/proyectos');
  });

  test('el buscador lleva a Explorar con la búsqueda en la URL', async () => {
    const user = userEvent.setup();
    const { router } = montar();

    const buscador = screen.getByRole('search', { name: 'Buscar proyectos' });
    await user.type(within(buscador).getByLabelText('¿Qué querés buscar?'), 'turnos de comedor');
    await user.click(within(buscador).getByRole('button', { name: 'Buscar proyectos' }));

    expect(router.state.location.pathname).toBe('/proyectos');
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('turnos de comedor');
    // Quien escribió un texto busca proyectos que lo nombren: lo lleva a la lista, no al mapa (decisión 65).
    expect(new URLSearchParams(router.state.location.search).get('vista')).toBe('lista');
    expect(await screen.findByText('Explorar proyectos (prueba)')).toBeInTheDocument();
  });

  test('buscar sin escribir nada lleva a Explorar entero (el mapa), sin «?q=» vacío', async () => {
    const user = userEvent.setup();
    const { router } = montar();

    await user.type(screen.getByLabelText('¿Qué querés buscar?'), '   {Enter}');

    expect(router.state.location.pathname).toBe('/proyectos');
    expect(router.state.location.search).toBe('');
  });

  test('sin sesión, los accesos llevan al registro de cada rol y dicen cuándo se comparte el contacto', async () => {
    montar();

    const accesos = seccion('Elegí por dónde entrar');
    expect(
      within(accesos).getByText(
        'Quienes colaboran comparten su contacto recién cuando el colectivo acepta su postulación.'
      )
    ).toBeInTheDocument();
    expect(within(accesos).getByRole('link', { name: 'Sumarme para colaborar' })).toHaveAttribute(
      'href',
      '/registro/colaboradora'
    );
    expect(within(accesos).getByRole('link', { name: 'Sumar mi colectivo' })).toHaveAttribute(
      'href',
      '/registro/colectivo'
    );
    // Los carteles no usan la voz de género de «colaboradora»
    expect(within(accesos).getByRole('heading', { name: 'Quiero colaborar' })).toBeInTheDocument();
    await esperarLosDestacados();
  });

  test.each([
    [
      'colaboradora',
      colaboradora,
      'Tu actividad',
      'Ir a Mis postulaciones',
      '/mi-actividad/postulaciones',
    ],
    ['colectivo', colectivo, 'Tus proyectos', 'Ir a Mis proyectos', '/mis-proyectos'],
    ['administración', admin, 'Administración', 'Ir a Administración', '/admin'],
  ])(
    'con sesión de %s, un solo acceso a la sección del rol (D28)',
    async (_rol, usuario, titulo, boton, ruta) => {
      entrarComo(usuario.id);
      montar({ usuario });

      const acceso = seccion(titulo);
      expect(within(acceso).getByRole('link', { name: boton })).toHaveAttribute('href', ruta);
      expect(
        screen.queryByRole('link', { name: 'Sumarme para colaborar' })
      ).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Sumar mi colectivo' })).not.toBeInTheDocument();
      // Sin sesión se dice que no hace falta cuenta; con sesión no
      expect(screen.queryByText(/No hace falta cuenta/)).not.toBeInTheDocument();
      await esperarLosDestacados();
    }
  );
});

describe('portada: estados', () => {
  test('cargando: esqueleto de las cifras y de las tarjetas, con su aviso para lectores de pantalla', async () => {
    server.use(escenarios.cargando('/api/proyectos'), escenarios.cargando('/api/cifras'));
    montar();

    expect(await screen.findByText('Cargando proyectos…')).toBeInTheDocument();
    expect(await screen.findByText('Cargando cifras…')).toBeInTheDocument();
    expect(within(seccion('Búsquedas abiertas')).queryByRole('article')).not.toBeInTheDocument();
    // El título y el buscador están desde el primer dibujo
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('search', { name: 'Buscar proyectos' })).toBeInTheDocument();
  });

  test('vacío: sin proyectos con búsqueda abierta hay un camino a Explorar', async () => {
    server.use(escenarios.vacio('/api/proyectos'));
    montar();

    const destacados = seccion('Búsquedas abiertas');
    expect(
      await within(destacados).findByRole('heading', {
        name: 'Por ahora ningún proyecto recibe postulaciones',
      })
    ).toBeInTheDocument();
    expect(
      within(destacados).getByRole('link', { name: 'Ver todos los proyectos' })
    ).toHaveAttribute('href', '/proyectos');
    expect(within(destacados).queryByRole('article')).not.toBeInTheDocument();
  });

  test('error de red: aviso con «Reintentar» y, al reintentar, la portada se completa', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/proyectos'));
    montar();

    const destacados = seccion('Búsquedas abiertas');
    const aviso = await within(destacados).findByRole('alert');
    expect(within(aviso).getByText('No pudimos cargar los proyectos')).toBeInTheDocument();
    expect(within(aviso).getByText(FRASES.RED)).toBeInTheDocument();
    // Las cifras son otro endpoint: que falle el listado de proyectos no las toca
    const cifras = seccion(NOMBRE_DE_LAS_CIFRAS);
    expect(await within(cifras).findAllByRole('listitem')).toHaveLength(4);
    // El resto de la portada sigue entera
    expect(screen.getByRole('search', { name: 'Buscar proyectos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sumarme para colaborar' })).toBeInTheDocument();

    server.resetHandlers();
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    expect(await within(destacados).findAllByRole('article')).not.toHaveLength(0);
    expect(within(destacados).queryByRole('alert')).not.toBeInTheDocument();
  });

  test.each([
    ['sin permiso (403)', escenarios.sinPermiso, FRASES.SIN_PERMISO],
    ['no existe (404)', escenarios.noEncontrado, FRASE_NO_ENCONTRADO_EN_LA_PORTADA],
    ['error del servidor (500)', escenarios.errorDelServidor, FRASES.INESPERADO],
  ])('%s: muestra la frase del error, nunca el código', async (_nombre, escenario, frase) => {
    server.use(escenario('/api/proyectos'));
    montar();

    const destacados = seccion('Búsquedas abiertas');
    const aviso = await within(destacados).findByRole('alert');
    expect(within(aviso).getByText(frase)).toBeInTheDocument();
    expect(
      screen.queryByText(/SIN_PERMISO|NO_ENCONTRADO|ERROR_INTERNO|40[34]|500/)
    ).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0));
  });

  test.each([
    ['error de red', escenarios.errorDeRed],
    ['sin permiso (403)', escenarios.sinPermiso],
    ['no existe (404)', escenarios.noEncontrado],
    ['error del servidor (500)', escenarios.errorDelServidor],
  ])(
    'si GET /cifras falla (%s), la sección no se muestra: ni título ni aviso de error',
    async (_nombre, escenario) => {
      server.use(escenario('/api/cifras'));
      const { client } = montar();
      await esperarLosDestacados();
      await waitFor(() => expect(client.getQueryState(claves.cifras.todo())?.status).toBe('error'));

      expect(screen.queryByRole('region', { name: NOMBRE_DE_LAS_CIFRAS })).not.toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: NOMBRE_DE_LAS_CIFRAS })).not.toBeInTheDocument();
      expect(screen.queryByText(/cifras/i)).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
      // El resto de la portada sigue entera
      expect(screen.getByRole('search', { name: 'Buscar proyectos' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Sumarme para colaborar' })).toBeInTheDocument();
    }
  );
});

// ScrollRestoration (en el Layout) lleva la vista arriba al navegar; jsdom no implementa window.scrollTo.
beforeAll(() => {
  window.scrollTo = vi.fn();
});

describe('portada dentro del Layout', () => {
  test('«Salir» estando en la portada deja el foco en su <h1>', async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter([
      { element: <Layout />, children: [{ index: true, element: <HomePage /> }] },
    ]);
    function ConSesion() {
      const [usuario, setUsuario] = useState(colectivo);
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

    await user.click(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Cuenta de Comedor Alegre' })
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Salir' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Cuenta de/ })).not.toBeInTheDocument()
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Una red que junta causas con quienes saben programar.',
      })
    ).toHaveFocus();
    // Sin sesión, la portada vuelve a mostrar los accesos de registro y la ayuda del buscador
    expect(screen.getByRole('link', { name: 'Sumarme para colaborar' })).toBeInTheDocument();
    await esperarLosDestacados();
  });
});

describe('portada: ilustración de las hojas', () => {
  test('va arriba del título, es decorativa y no recibe foco', async () => {
    const { container } = montar();
    const ilustracion = container.querySelector('svg').parentElement;

    expect(ilustracion).toHaveAttribute('aria-hidden', 'true');
    expect(ilustracion.querySelector('svg')).toHaveAttribute('focusable', 'false');
    expect(ilustracion.querySelectorAll('a, button, input, [tabindex]')).toHaveLength(0);
    // Primero en el orden del documento, antes del <h1>
    const titulo = screen.getByRole('heading', { level: 1 });
    expect(
      ilustracion.compareDocumentPosition(titulo) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    await esperarLosDestacados();
  });
});

describe('portada: accesibilidad', () => {
  test('axe no encuentra problemas en la portada con datos (el contraste lo mide Cypress en /catalogo)', async () => {
    const { container } = montar();
    await esperarLosDestacados();

    const { violations } = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

describe('vista de estados de /catalogo', () => {
  test('es del grupo «Pantallas» y tiene una variante por estado', () => {
    expect(entrada.grupo).toBe('Pantallas');
    const nombres = entrada.variantes.map((variante) => variante.nombre);
    for (const estado of [
      'Con datos',
      'Vacío',
      'Cargando',
      'Error de red',
      'Sin permiso (403)',
      'No existe (404)',
    ]) {
      expect(nombres).toContain(estado);
    }
  });

  // Lo que cada variante tiene que mostrar para ser la que dice ser
  const ESPERADO = {
    'Con datos': async () => {
      await esperarLosDestacados();
      expect(within(seccion(NOMBRE_DE_LAS_CIFRAS)).getAllByRole('listitem')).toHaveLength(4);
    },
    'Con sesión de persona colaboradora': () =>
      screen.findByRole('link', { name: 'Ir a Mis postulaciones' }),
    'Con sesión de colectivo': () => screen.findByRole('link', { name: 'Ir a Mis proyectos' }),
    Vacío: () =>
      screen.findByRole('heading', { name: 'Por ahora ningún proyecto recibe postulaciones' }),
    'Plataforma sin datos': async () => {
      const cifras = within(seccion(NOMBRE_DE_LAS_CIFRAS));
      expect((await cifras.findAllByRole('listitem')).map((item) => item.textContent)).toEqual([
        '0proyectos activos',
        '0colectivos',
        '0personas registradas para colaborar',
        '0colaboraciones aceptadas o finalizadas',
      ]);
    },
    Cargando: () => screen.findByText('Cargando proyectos…'),
    'Error de red': () => screen.findAllByText(FRASES.RED),
    'Sin permiso (403)': () => screen.findAllByText(FRASES.SIN_PERMISO),
    'No existe (404)': () => screen.findAllByText(FRASE_NO_ENCONTRADO_EN_LA_PORTADA),
    'Sin cifras': esperarLosDestacados,
  };

  test('cada variante tiene su comprobación', () => {
    expect(Object.keys(ESPERADO).sort()).toEqual(entrada.variantes.map((v) => v.nombre).sort());
  });

  test.each(entrada.variantes.map((variante) => [variante.nombre, variante]))(
    '«%s» muestra su estado, sin hacer pedidos',
    async (nombre, variante) => {
      // La muestra tiene su propia caché y no sale a la red al abrirse
      const pedidos = [];
      server.events.on('request:start', ({ request }) => pedidos.push(request.url));
      const router = createMemoryRouter([{ path: '*', element: <variante.render /> }]);
      renderConQuery(<RouterProvider router={router} />);

      await ESPERADO[nombre]();
      // La portada se dibuja entera, con su título: el <h1> de la app baja a <h3> dentro de la muestra (la vista
      // ya tiene su <h1> y un <h2> por variante) y las secciones, a <h4>
      expect(
        screen.getByRole('heading', {
          level: 3,
          name: 'Una red que junta causas con quienes saben programar.',
        })
      ).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 4, name: 'Búsquedas abiertas' })).toBeVisible();
      expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
      server.events.removeAllListeners();
      expect(pedidos).toEqual([]);
    }
  );

  test('las variantes no dependen unas de otras: juntas, cada una muestra lo suyo', async () => {
    // /catalogo dibuja todas las variantes de una entrada en la misma página
    const router = createMemoryRouter([
      {
        path: '*',
        element: (
          <>
            {entrada.variantes.map((variante) => (
              <section key={variante.nombre} aria-label={variante.nombre}>
                <variante.render />
              </section>
            ))}
          </>
        ),
      },
    ]);
    renderConQuery(<RouterProvider router={router} />);

    const region = (nombre) => screen.getByRole('region', { name: nombre });
    // Un solo aviso por variante de error: el de los destacados. Las cifras no dibujan ninguno
    expect(
      await within(region('Sin permiso (403)')).findAllByText(FRASES.SIN_PERMISO)
    ).toHaveLength(1);
    expect(
      within(region('No existe (404)')).getAllByText(FRASE_NO_ENCONTRADO_EN_LA_PORTADA)
    ).toHaveLength(1);
    expect(within(region('Error de red')).getAllByText(FRASES.RED)).toHaveLength(1);
    for (const nombre of ['Error de red', 'Sin permiso (403)', 'No existe (404)', 'Sin cifras']) {
      expect(
        within(region(nombre)).queryByRole('region', { name: NOMBRE_DE_LAS_CIFRAS })
      ).not.toBeInTheDocument();
    }
    for (const nombre of ['Con datos', 'Vacío', 'Plataforma sin datos', 'Cargando']) {
      expect(
        within(region(nombre)).getByRole('region', { name: NOMBRE_DE_LAS_CIFRAS })
      ).toBeInTheDocument();
    }
    expect(within(region('Sin cifras')).queryByRole('alert')).not.toBeInTheDocument();
    expect(within(region('Con datos')).queryByRole('alert')).not.toBeInTheDocument();
    const destacadosDe = (nombre) =>
      within(within(region(nombre)).getByRole('region', { name: 'Búsquedas abiertas' }));
    expect(destacadosDe('Con datos').getAllByRole('article').length).toBeGreaterThan(0);
    expect(destacadosDe('Vacío').queryByRole('article')).not.toBeInTheDocument();
    expect(await within(region('Cargando')).findByText('Cargando proyectos…')).toBeInTheDocument();
  });
});

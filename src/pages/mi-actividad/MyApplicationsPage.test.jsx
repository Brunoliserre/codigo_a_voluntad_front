import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { FRASES, FRASES_POR_CODIGO } from '../../lib/errores.js';
import { entrarComo, escenarios } from '../../mocks';
import { server } from '../../mocks/server.js';
import { rutas } from '../../rutas.jsx';
import { renderConQuery } from '../../test/conQuery.jsx';
import { postulaciones as muestras, sobreDe } from './muestras.js';

// Integración de Mis postulaciones (N-205): el mapa de rutas real (con su Layout y la navegación de Mi actividad),
// los hooks de src/api y MSW con los fixtures de src/mocks. Ana (la colaboradora de los fixtures) tiene tres:
// pendiente (Mapa de huertas comunitarias), finalizada con el cierre del proyecto (Portal de la cooperativa) y
// aceptada (Sistema de turnos para el comedor). El orden por defecto (`recientes`) las trae en ese orden.

const RUTA = '/mi-actividad/postulaciones';
const API_POSTULACIONES = '/api/colaboradoras/:id/postulaciones';
const API_UNA_POSTULACION = '/api/colaboradoras/:id/postulaciones/:postulacionId';

// ScrollRestoration lleva la vista arriba al navegar; jsdom no implementa window.scrollTo.
beforeAll(() => {
  window.scrollTo = vi.fn();
});

function montar(ruta = RUTA, quien = 'colaboradora') {
  const usuario = quien ? entrarComo(quien) : null;
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  renderConQuery(<RouterProvider router={router} />, { usuario });
  return router;
}

const principal = () => within(screen.getByRole('main'));
const titulo = (nombre, level = 3) => screen.getByRole('heading', { level, name: nombre });

const MAPA = 'Mapa de huertas comunitarias';
const PORTAL = 'Portal de la cooperativa';
const TURNOS = 'Sistema de turnos para el comedor';

describe('Mis postulaciones: con datos', () => {
  test('muestra cada postulación con su proyecto, perfil, estado en palabras y fecha', async () => {
    montar();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis postulaciones' })
    ).toBeInTheDocument();
    expect(document.title).toBe('Mis postulaciones · Código a Voluntad');

    const tarjetaMapa = await screen.findByRole('article', { name: MAPA });
    expect(within(tarjetaMapa).getByText('Pendiente')).toBeInTheDocument();
    expect(within(tarjetaMapa).getByText('2 de noviembre de 2026')).toBeInTheDocument();
    expect(
      within(tarjetaMapa).getByText('Perfil: Relevamiento y limpieza de los datos de cada huerta')
    ).toBeInTheDocument();
    expect(within(tarjetaMapa).getByRole('link', { name: MAPA })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/proyectos\/[0-9a-f-]+$/)
    );

    const tarjetaPortal = titulo(PORTAL).closest('article');
    expect(within(tarjetaPortal).getByText('Finalizada')).toBeInTheDocument();
    expect(within(tarjetaPortal).getByText('Proyecto finalizado')).toBeInTheDocument();
    expect(
      within(tarjetaPortal).getByText('Participaste hasta que el proyecto finalizó.')
    ).toBeInTheDocument();

    const tarjetaTurnos = titulo(TURNOS).closest('article');
    expect(within(tarjetaTurnos).getByText('Aceptada')).toBeInTheDocument();
    expect(
      within(tarjetaTurnos).getByRole('link', { name: `Ver en Mis colaboraciones de ${TURNOS}` })
    ).toHaveAttribute('href', '/mi-actividad/colaboraciones');
  });

  test('en cada tarjeta el título va antes que el estado en el DOM (quien salta por encabezados oye después el estado)', async () => {
    montar();
    const tarjeta = (await screen.findByRole('heading', { level: 3, name: MAPA })).closest(
      'article'
    );
    const estado = within(tarjeta).getByText('Pendiente');
    expect(
      titulo(MAPA).compareDocumentPosition(estado) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  test('«Retirar postulación» es un botón de peligro', async () => {
    montar();
    await screen.findByRole('heading', { level: 3, name: MAPA });
    const [boton] = principal().getAllByRole('button', { name: /^Retirar postulación/ });
    expect(boton).toHaveAttribute('data-variante', 'peligro');
  });

  test('solo una pendiente se puede retirar', async () => {
    montar();
    await screen.findByRole('heading', { level: 3, name: MAPA });
    const botones = principal().getAllByRole('button', { name: /^Retirar postulación/ });
    expect(botones).toHaveLength(1);
    expect(botones[0]).toHaveAccessibleName(`Retirar postulación a ${MAPA}`);
  });

  test('los contadores salen de la misma lista y sin otro pedido', async () => {
    const pedidos = [];
    server.events.on('request:start', ({ request }) => {
      const { pathname } = new URL(request.url);
      pedidos.push(`${request.method} ${pathname}`);
    });
    try {
      const user = userEvent.setup();
      montar();

      expect(
        await screen.findByRole('heading', { level: 2, name: '3 postulaciones' })
      ).toBeInTheDocument();
      expect(principal().getByText('1 pendiente, 1 aceptada y 1 finalizada')).toBeInTheDocument();

      await user.click(principal().getByRole('button', { name: `Retirar postulación a ${MAPA}` }));
      const dialogo = await screen.findByRole('dialog');
      await user.click(within(dialogo).getByRole('button', { name: 'Retirar postulación' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

      // El contador bajó junto con la lista
      expect(principal().getByText('1 aceptada, 1 finalizada y 1 cancelada')).toBeInTheDocument();
      expect(principal().queryByText(/\d pendiente/)).not.toBeInTheDocument();

      // El contador de no leídos de la navegación (X-11) es del Layout, no de esta pantalla
      const lecturas = pedidos.filter(
        (pedido) => pedido.startsWith('GET ') && !pedido.endsWith('/mensajes/no-leidos')
      );
      expect(new Set(lecturas).size).toBe(1);
      expect(lecturas[0]).toMatch(/^GET \/api\/colaboradoras\/[0-9a-f-]+\/postulaciones$/);
      expect(pedidos.filter((pedido) => pedido.startsWith('PATCH '))).toHaveLength(1);
    } finally {
      server.events.removeAllListeners();
    }
  });

  test('la navegación de Mi actividad marca la sección actual y lleva a Mis colaboraciones', async () => {
    montar();
    const navegacion = await screen.findByRole('navigation', {
      name: 'Secciones de Mi actividad',
    });
    expect(within(navegacion).getByRole('link', { name: 'Mis postulaciones' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(navegacion).getByRole('link', { name: 'Mis colaboraciones' })).toHaveAttribute(
      'href',
      '/mi-actividad/colaboraciones'
    );
  });

  test('«Mi actividad» sin sección lleva a las postulaciones', async () => {
    const router = montar('/mi-actividad');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis postulaciones' })
    ).toBeVisible();
    expect(router.state.location.pathname).toBe(RUTA);
  });
});

describe('Mis postulaciones: retiro con confirmación', () => {
  test('el diálogo dice qué pasa, el foco empieza en la opción segura y al confirmar queda dicho', async () => {
    const user = userEvent.setup();
    montar();
    const boton = await screen.findByRole('button', { name: `Retirar postulación a ${MAPA}` });
    await user.click(boton);

    const dialogo = await screen.findByRole('dialog', {
      name: `¿Retirar tu postulación a «${MAPA}»?`,
    });
    expect(
      within(dialogo).getByText(/queda cancelada y el colectivo ya no puede aceptarla/)
    ).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Mantener postulación' })).toHaveFocus();

    await user.click(within(dialogo).getByRole('button', { name: 'Retirar postulación' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Aviso de lo que ya pasó, y la tarjeta sigue en la lista con su estado nuevo
    expect(
      (await screen.findAllByText(`Retiraste tu postulación a «${MAPA}»`)).length
    ).toBeGreaterThan(0);
    const tarjeta = titulo(MAPA).closest('article');
    expect(within(tarjeta).getByText('Cancelada')).toBeInTheDocument();
    expect(within(tarjeta).getByText('Retiraste esta postulación.')).toBeInTheDocument();
    expect(within(tarjeta).queryByRole('button')).not.toBeInTheDocument();

    // El botón que abrió el diálogo ya no está: el foco va al título de esa postulación
    expect(titulo(MAPA)).toHaveFocus();
  });

  test('cancelar deja todo como estaba y devuelve el foco al botón', async () => {
    const user = userEvent.setup();
    montar();
    const boton = await screen.findByRole('button', { name: `Retirar postulación a ${MAPA}` });
    await user.click(boton);
    const dialogo = await screen.findByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Mantener postulación' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(boton).toHaveFocus();
    expect(principal().getByText('1 pendiente, 1 aceptada y 1 finalizada')).toBeInTheDocument();
  });

  test('un 409 se muestra dentro del diálogo con su frase y la postulación no cambia', async () => {
    server.use(
      escenarios.conCodigo(API_UNA_POSTULACION, 'ESTADO_COLABORACION_INVALIDO', { metodo: 'patch' })
    );
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole('button', { name: `Retirar postulación a ${MAPA}` }));
    const dialogo = await screen.findByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Retirar postulación' }));

    const alerta = await within(dialogo).findByRole('alert');
    expect(alerta).toHaveTextContent(FRASES_POR_CODIGO.ESTADO_COLABORACION_INVALIDO);
    expect(alerta).not.toHaveTextContent(/409|ESTADO_COLABORACION_INVALIDO/);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(within(dialogo).getByRole('button', { name: 'Mantener postulación' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(titulo(MAPA).closest('article')).toHaveTextContent('Pendiente');
  });
});

describe('Mis postulaciones: estados', () => {
  test('vacío: dice qué pasa y lleva a Explorar', async () => {
    server.use(escenarios.vacio(API_POSTULACIONES));
    montar();
    expect(
      await screen.findByRole('heading', { name: 'Todavía no te postulaste a ningún proyecto' })
    ).toBeInTheDocument();
    expect(principal().getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
    expect(principal().queryByRole('combobox')).not.toBeInTheDocument();
  });

  test('cargando: el título ya está y la región queda ocupada hasta que llegan los datos', async () => {
    server.use(escenarios.cargando(API_POSTULACIONES, { ms: 400 }));
    montar();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Mis postulaciones' })
    ).toBeInTheDocument();
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(await screen.findByRole('heading', { level: 3, name: MAPA })).toBeInTheDocument();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
  });

  test('error de red: Banner con su frase y «Reintentar» trae la lista', async () => {
    let pedidos = 0;
    server.use(
      http.get(API_POSTULACIONES, () => {
        pedidos += 1;
        // Falla el primero; después responde el handler de base
        return pedidos === 1 ? HttpResponse.error() : undefined;
      })
    );
    const user = userEvent.setup();
    montar();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('No pudimos cargar tus postulaciones');
    expect(alerta).toHaveTextContent(FRASES.RED);
    expect(principal().queryByRole('heading', { level: 3 })).not.toBeInTheDocument();

    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { level: 3, name: MAPA })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('un error del servidor dice la frase de error inesperado, sin códigos', async () => {
    server.use(escenarios.errorDelServidor(API_POSTULACIONES));
    montar();
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(FRASES.INESPERADO);
    expect(alerta).not.toHaveTextContent(/500|ERROR_INTERNO/);
  });

  test('sin permiso (403): reemplaza la pantalla con un camino de vuelta', async () => {
    server.use(escenarios.sinPermiso(API_POSTULACIONES));
    montar();
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'No tenés permiso para ver tus postulaciones',
      })
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mis postulaciones' })).not.toBeInTheDocument();
    expect(principal().getByRole('link', { name: 'Ir al inicio' })).toBeInTheDocument();
    expect(document.title).toBe('No tenés permiso para ver tus postulaciones · Código a Voluntad');
  });

  test('sin permiso (403) en otra página: «Ingresar con otra cuenta» conserva ?volver= con la query', async () => {
    server.use(escenarios.sinPermiso(API_POSTULACIONES));
    montar(`${RUTA}?pagina=2&orden=antiguos`);
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'No tenés permiso para ver tus postulaciones',
      })
    ).toBeInTheDocument();
    expect(principal().getByRole('link', { name: 'Ingresar con otra cuenta' })).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent('/mi-actividad/postulaciones?pagina=2&orden=antiguos')}`
    );
  });

  test('no existe (404): dice qué pasó y ofrece Explorar', async () => {
    server.use(escenarios.noEncontrado(API_POSTULACIONES));
    montar();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos tus postulaciones' })
    ).toBeInTheDocument();
    expect(principal().getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
  });

  // Con RutaPrivada conectada (X-09), sin sesión ni se llega a la pantalla: se va a Ingresar. Lo que la pantalla
  // dibuja es el 401 de la API con la sesión del front viva (el JWT venció entre dos pedidos)
  test('la API responde 401: dice que venció y lleva a ingresar volviendo a esta página', async () => {
    server.use(escenarios.sinSesion(API_POSTULACIONES));
    montar();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tu sesión venció' })
    ).toBeInTheDocument();
    expect(principal().getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      '/ingresar?volver=%2Fmi-actividad%2Fpostulaciones'
    );
  });

  test('la API responde 401 en otra página y otro orden: «Ingresar de nuevo» vuelve con la query', async () => {
    server.use(escenarios.sinSesion(API_POSTULACIONES));
    montar(`${RUTA}?pagina=2&orden=antiguos`);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tu sesión venció' })
    ).toBeInTheDocument();
    expect(principal().getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent('/mi-actividad/postulaciones?pagina=2&orden=antiguos')}`
    );
    expect(document.title).toBe('Sesión vencida · Código a Voluntad');
  });

  test('un error de red deja la pestaña en «Mis postulaciones»', async () => {
    server.use(escenarios.errorDeRed(API_POSTULACIONES));
    montar();
    await screen.findByRole('alert');
    expect(document.title).toBe('Mis postulaciones · Código a Voluntad');
  });

  test('sin sesión no llega a la pantalla: la ruta privada lleva a Ingresar con la ruta de origen', async () => {
    const router = montar(`${RUTA}?pagina=2`, null);

    await waitFor(() => expect(router.state.location.pathname).toBe('/ingresar'));
    expect(router.state.location.search).toBe(
      `?volver=${encodeURIComponent('/mi-actividad/postulaciones?pagina=2')}`
    );
  });

  // El título «…para ver tus postulaciones» es el de la 403 de la API (test de arriba); con otro rol la ruta
  // privada ni deja entrar y dice lo genérico
  test('con la sesión de otro rol, la ruta privada dice que no tiene permiso y sin quedar cargando', async () => {
    montar(RUTA, 'colectivo');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'No tenés permiso para ver esta página',
      })
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mis postulaciones' })).not.toBeInTheDocument();
  });
});

describe('Mis postulaciones: paginado y orden', () => {
  const doce = Array.from({ length: 12 }, (_, i) => ({
    ...muestras[0],
    id: `masiva-${i + 1}`,
    proyecto: { ...muestras[0].proyecto, id: `proyecto-${i + 1}`, titulo: `Proyecto ${i + 1}` },
  }));

  const responderPorPagina = () =>
    server.use(
      http.get(API_POSTULACIONES, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? 1);
        return HttpResponse.json(
          sobreDe(doce.slice((pagina - 1) * 10, pagina * 10), { pagina, total: doce.length })
        );
      })
    );

  test('con varias páginas dice el tramo, cuenta solo lo que se ve y el foco va al título de la lista', async () => {
    responderPorPagina();
    const user = userEvent.setup();
    const router = montar();

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Mostrando 1 a 10 de 12 postulaciones' })
    ).toBeInTheDocument();
    expect(principal().getByText('En esta página: 10 pendientes')).toBeInTheDocument();
    expect(principal().getAllByRole('heading', { level: 3 })).toHaveLength(10);

    await user.click(principal().getByRole('link', { name: 'Página siguiente' }));
    const segundo = await screen.findByRole('heading', {
      level: 2,
      name: 'Mostrando 11 a 12 de 12 postulaciones',
    });
    expect(router.state.location.search).toBe('?pagina=2');
    expect(principal().getByText('En esta página: 2 pendientes')).toBeInTheDocument();
    expect(principal().getAllByRole('heading', { level: 3 })).toHaveLength(2);
    expect(segundo).toHaveFocus();
  });

  test('una página que no existe muestra la última, nunca una lista vacía', async () => {
    responderPorPagina();
    const router = montar(`${RUTA}?pagina=9`);
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Mostrando 11 a 12 de 12 postulaciones',
      })
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?pagina=2');
  });

  test('?pagina=9 con 2 páginas: mientras corrige nunca se ve una lista vacía con paginación', async () => {
    // La página corregida tarda: mientras tanto la caché muestra el sobre de la 9 como placeholder
    let soltar;
    const espera = new Promise((resolver) => (soltar = resolver));
    server.use(
      http.get(API_POSTULACIONES, async ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? 1);
        if (pagina === 2) await espera;
        return HttpResponse.json(
          sobreDe(doce.slice((pagina - 1) * 10, pagina * 10), { pagina, total: doce.length })
        );
      })
    );
    let listaVaciaConPaginacion = false;
    let seVioElVacio = false;
    const observador = new MutationObserver(() => {
      if (document.body.textContent.includes('Todavía no te postulaste a ningún proyecto'))
        seVioElVacio = true;
      const paginador = document.querySelector('main nav[aria-label="Paginación"]');
      if (paginador && document.querySelectorAll('main article').length === 0) {
        listaVaciaConPaginacion = true;
      }
    });
    observador.observe(document.body, { childList: true, subtree: true });
    try {
      const router = montar(`${RUTA}?pagina=9`);
      await waitFor(() => expect(router.state.location.search).toBe('?pagina=2'));
      expect(principal().queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
      // El esqueleto ocupa la lista (su región está ocupada)
      expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();

      soltar();
      expect(
        await screen.findByRole('heading', {
          level: 2,
          name: 'Mostrando 11 a 12 de 12 postulaciones',
        })
      ).toBeInTheDocument();
      expect(principal().getAllByRole('heading', { level: 3 })).toHaveLength(2);
      expect(listaVaciaConPaginacion).toBe(false);
      expect(seVioElVacio).toBe(false);
    } finally {
      observador.disconnect();
    }
  });

  test('un sobre de la página pedida con total > 0 y resultados [] muestra el vacío, no se queda cargando', async () => {
    server.use(
      http.get(API_POSTULACIONES, () => HttpResponse.json(sobreDe([], { pagina: 1, total: 4 })))
    );
    montar();
    expect(
      await screen.findByRole('heading', { name: 'Todavía no te postulaste a ningún proyecto' })
    ).toBeInTheDocument();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
  });

  test('sin postulaciones y con ?pagina=5 se corrige a la primera página y se ve el vacío', async () => {
    server.use(escenarios.vacio(API_POSTULACIONES));
    const router = montar(`${RUTA}?pagina=5&orden=antiguos`);
    expect(
      await screen.findByRole('heading', { name: 'Todavía no te postulaste a ningún proyecto' })
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?orden=antiguos');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  test('el orden va en la URL y la API lo recibe', async () => {
    const ordenes = [];
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      if (request.method === 'GET' && url.pathname.endsWith('/postulaciones')) {
        ordenes.push(url.searchParams.get('orden'));
      }
    });
    try {
      const user = userEvent.setup();
      const router = montar();
      await screen.findByRole('heading', { level: 3, name: MAPA });
      expect(principal().getAllByRole('heading', { level: 3 })[0]).toHaveTextContent(MAPA);

      await user.selectOptions(principal().getByLabelText('Ordenar por'), 'antiguos');

      await waitFor(() =>
        expect(principal().getAllByRole('heading', { level: 3 })[0]).toHaveTextContent(TURNOS)
      );
      expect(router.state.location.search).toBe('?orden=antiguos');
      expect(ordenes).toEqual(['recientes', 'antiguos']);
    } finally {
      server.events.removeAllListeners();
    }
  });
});

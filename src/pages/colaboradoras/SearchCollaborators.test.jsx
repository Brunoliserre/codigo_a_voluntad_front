import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import { entrarComo, escenarios } from '../../mocks';
import { enCantidad } from '../../mocks/escenarios.js';
import { db } from '../../mocks/estado.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import SearchCollaborators, { ESPERA_BUSQUEDA_MS } from './SearchCollaborators.jsx';

beforeAll(() => {
  window.scrollTo = vi.fn();
});

const REACT = 'desarrollo_web_con_react';
const TOTAL = db.colaboradoras.length;

/** La pantalla en /colaboradoras con la sesión de un colectivo. `router.state.location` es la URL. */
function montar(url = '/colaboradoras') {
  const usuario = entrarComo('colectivo');
  const router = createMemoryRouter(
    [
      { path: '/colaboradoras', element: <SearchCollaborators /> },
      { path: '/colaboradoras/:id', element: <p>Perfil público</p> },
      { path: '/colaboradoras/:id/mensaje', element: <p>Enviar mensaje</p> },
      { path: '/mis-proyectos/nuevo', element: <p>Nuevo proyecto</p> },
    ],
    { initialEntries: [url] }
  );
  renderConQuery(<RouterProvider router={router} />, { usuario });
  return router;
}

const parametros = (router) => new URLSearchParams(router.state.location.search);
const lista = () => screen.getByRole('region', { name: 'Personas' });
const nombres = () =>
  within(lista())
    .queryAllByRole('article')
    .map((tarjeta) => within(tarjeta).getByRole('heading', { level: 3 }).textContent);

describe('Buscar personas: camino feliz', () => {
  test('muestra el título, el contador de tramo y una tarjeta por persona', async () => {
    montar();

    expect(screen.getByRole('heading', { level: 1, name: 'Buscar personas' })).toBeInTheDocument();
    expect(document.title).toBe('Buscar personas · Código a Voluntad');
    expect(
      await screen.findByText(`Mostrando 1 a ${TOTAL} de ${TOTAL} personas`)
    ).toBeInTheDocument();
    expect(nombres()).toHaveLength(TOTAL);
    expect(screen.queryByRole('button', { name: /Limpiar/ })).not.toBeInTheDocument();
    // El colectivo tiene un proyecto activo: no hay aviso y se puede escribir
    expect(screen.queryByText('Todavía no tenés proyectos activos')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Enviar mensaje a anadev' })).toBeInTheDocument();
  });

  test('la búsqueda se aplica sola al dejar de escribir y queda en la URL', async () => {
    const user = userEvent.setup();
    const router = montar();
    await screen.findByText(/Mostrando/);

    await user.type(
      screen.getByRole('searchbox', { name: 'Buscar por nombre o presentación' }),
      'anadev'
    );
    await waitFor(() => expect(parametros(router).get('q')).toBe('anadev'), {
      timeout: ESPERA_BUSQUEDA_MS + 1000,
    });
    await waitFor(() => expect(nombres()).toEqual(['anadev']));
  });

  test('las habilidades de la URL filtran y «Limpiar filtros» las quita', async () => {
    const user = userEvent.setup();
    const router = montar(`/colaboradoras?habilidad=${REACT}&pagina=1`);

    await waitFor(() => expect(nombres().length).toBeGreaterThan(0));
    const conReact = db.colaboradoras.filter((c) =>
      c.habilidadIds.some((id) => db.habilidades.find((h) => h.id === id)?.codigo === REACT)
    );
    expect(nombres()).toHaveLength(conReact.length);

    const [limpiar] = screen.getAllByRole('button', { name: 'Limpiar filtros' });
    await user.click(limpiar);
    expect(parametros(router).toString()).toBe('');
    await waitFor(() => expect(nombres()).toHaveLength(TOTAL));
  });

  test('una habilidad que no está en el catálogo no filtra ni se manda', async () => {
    montar('/colaboradoras?habilidad=no_existe');

    expect(
      await screen.findByText(`Mostrando 1 a ${TOTAL} de ${TOTAL} personas`)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Limpiar/ })).not.toBeInTheDocument();
  });

  test('una página más allá de la última muestra la primera (la única) y corrige la URL', async () => {
    const router = montar('/colaboradoras?pagina=9');

    await waitFor(() => expect(parametros(router).has('pagina')).toBe(false));
    expect(
      await screen.findByText(`Mostrando 1 a ${TOTAL} de ${TOTAL} personas`)
    ).toBeInTheDocument();
  });
});

describe('Buscar personas: filtro de mensajes', () => {
  const aceptan = () => db.colaboradoras.filter((c) => c.aceptaMensajesInternos);
  const noAceptan = () => db.colaboradoras.filter((c) => !c.aceptaMensajesInternos);
  const nombreDe = (c) => c.nickname ?? `${c.nombre} ${c.apellido}`;

  /** Guarda la query de cada pedido a /api/colaboradoras (sin responder: sigue el handler de base). */
  function espiarPedidos() {
    const pedidos = [];
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname === '/api/colaboradoras') pedidos.push(url.searchParams);
    });
    return pedidos;
  }

  afterEach(() => server.events.removeAllListeners());

  test.each([
    ['true', 'Pueden recibir mensajes', aceptan],
    ['false', 'No reciben mensajes', noAceptan],
  ])(
    '?aceptaMensajes=%s de la URL filtra, se manda igual y el chip dice «%s»',
    async (valor, rotulo, esperadas) => {
      const pedidos = espiarPedidos();
      montar(`/colaboradoras?aceptaMensajes=${valor}`);

      await waitFor(() => expect(nombres()).toHaveLength(esperadas().length));
      expect(nombres().sort()).toEqual(esperadas().map(nombreDe).sort());
      expect(pedidos.at(-1).get('aceptaMensajes')).toBe(valor);
      expect(screen.getByRole('button', { name: `Mensajes: ${rotulo}` })).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'Limpiar filtros' }).length).toBeGreaterThan(0);
    }
  );

  test('sin el parámetro (o con un valor inválido) no se manda ni cuenta como filtro', async () => {
    const pedidos = espiarPedidos();
    montar('/colaboradoras?aceptaMensajes=si');

    expect(
      await screen.findByText(`Mostrando 1 a ${TOTAL} de ${TOTAL} personas`)
    ).toBeInTheDocument();
    expect(pedidos.length).toBeGreaterThan(0);
    expect(pedidos.every((query) => !query.has('aceptaMensajes'))).toBe(true);
    expect(screen.getByRole('button', { name: 'Mensajes' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();
  });

  test('con «No reciben mensajes» cada tarjeta lleva su nota y «Enviar mensaje» inactivo', async () => {
    montar('/colaboradoras?aceptaMensajes=false');
    const [persona] = noAceptan();
    const nombre = nombreDe(persona);

    const boton = await screen.findByRole('button', { name: `Enviar mensaje a ${nombre}` });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    expect(boton).toHaveAccessibleDescription(`${nombre} no recibe mensajes por la plataforma.`);
  });

  test('elegir una opción la aplica sola, la deja en la URL y vuelve a la página 1', async () => {
    // Más de una página: 7 de los fixtures y 10 copias que aceptan mensajes
    db.colaboradoras.push(
      ...enCantidad(aceptan(), 10).map((c) => ({ ...c, aceptaMensajesInternos: true }))
    );
    const user = userEvent.setup();
    const router = montar('/colaboradoras?pagina=2');
    await screen.findByText(/Mostrando 10 a/);

    await user.click(screen.getByRole('button', { name: 'Mensajes' }));
    const hoja = await screen.findByRole('dialog', {
      name: 'Mensajes por la plataforma',
    });
    expect(
      within(hoja).getByText('Sin elegir, se muestran todas las personas.')
    ).toBeInTheDocument();
    await user.click(within(hoja).getByRole('radio', { name: 'No reciben mensajes' }));
    expect(parametros(router).get('aceptaMensajes')).toBe('false');
    expect(parametros(router).has('pagina')).toBe(false);
    await user.click(within(hoja).getByRole('button', { name: 'Listo' }));

    await waitFor(() => expect(nombres()).toEqual(noAceptan().map(nombreDe)));
    const chip = screen.getByRole('button', { name: 'Mensajes: No reciben mensajes' });
    expect(chip).toHaveFocus();

    // Cambiar a la otra opción también la reemplaza en la URL
    await user.click(chip);
    const otra = await screen.findByRole('dialog', {
      name: 'Mensajes por la plataforma',
    });
    await user.click(within(otra).getByRole('radio', { name: 'Pueden recibir mensajes' }));
    expect(parametros(router).getAll('aceptaMensajes')).toEqual(['true']);
  });

  test('«Limpiar» del panel vuelve a todas', async () => {
    const user = userEvent.setup();
    const router = montar('/colaboradoras?aceptaMensajes=true');
    await waitFor(() => expect(nombres()).toHaveLength(aceptan().length));

    await user.click(screen.getByRole('button', { name: 'Mensajes: Pueden recibir mensajes' }));
    const hoja = await screen.findByRole('dialog', {
      name: 'Mensajes por la plataforma',
    });
    await user.click(within(hoja).getByRole('button', { name: 'Limpiar' }));

    expect(parametros(router).has('aceptaMensajes')).toBe(false);
    await waitFor(() => expect(nombres()).toHaveLength(TOTAL));
    expect(screen.getByRole('button', { name: 'Mensajes' })).toHaveFocus();
  });

  test('«Limpiar filtros» lo quita junto con la búsqueda y la página, y el foco va al título de la lista', async () => {
    const user = userEvent.setup();
    const router = montar('/colaboradoras?aceptaMensajes=false&q=tomi&pagina=1');
    await waitFor(() => expect(nombres()).toHaveLength(1));

    // El de la fila de chips solo se ve desde 48em; el del contador, en el celular (jsdom no aplica el CSS)
    const limpiar = screen.getAllByRole('button', { name: 'Limpiar filtros' });
    await user.click(limpiar.at(-1));

    expect(parametros(router).toString()).toBe('');
    expect(screen.getByRole('heading', { level: 2, name: 'Personas' })).toHaveFocus();
    await waitFor(() => expect(nombres()).toHaveLength(TOTAL));
    expect(screen.getByRole('button', { name: 'Mensajes' })).toBeInTheDocument();
  });

  test('con teclado: Enter abre, el foco va a la primera opción, Espacio la elige y Esc vuelve al chip', async () => {
    const user = userEvent.setup();
    const router = montar();
    await screen.findByText(/Mostrando/);

    const chip = screen.getByRole('button', { name: 'Mensajes' });
    chip.focus();
    await user.keyboard('{Enter}');
    const hoja = await screen.findByRole('dialog', {
      name: 'Mensajes por la plataforma',
    });
    const primera = within(hoja).getByRole('radio', { name: 'Pueden recibir mensajes' });
    await waitFor(() => expect(primera).toHaveFocus());

    await user.keyboard(' ');
    expect(parametros(router).get('aceptaMensajes')).toBe('true');
    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Mensajes: Pueden recibir mensajes' })
      ).toHaveFocus()
    );
    // Cerrar deja lo elegido: ya estaba aplicado
    expect(parametros(router).get('aceptaMensajes')).toBe('true');
  });
});

describe('Buscar personas: vacíos', () => {
  test('sin resultados con filtros ofrece limpiarlos', async () => {
    const user = userEvent.setup();
    const router = montar('/colaboradoras?q=zzzzzz');

    expect(
      await screen.findByRole('region', { name: 'No encontramos personas con esos filtros' })
    ).toBeInTheDocument();
    expect(screen.getByText('Probá con menos filtros o con otra palabra.')).toBeInTheDocument();

    const vacio = screen.getByRole('region', { name: 'No encontramos personas con esos filtros' });
    await user.click(within(vacio).getByRole('button', { name: 'Limpiar filtros' }));
    expect(parametros(router).has('q')).toBe(false);
    // El botón desaparece: el foco va al título de la lista
    expect(screen.getByRole('heading', { level: 2, name: 'Personas' })).toHaveFocus();
  });

  test('sin personas registradas lo dice, sin acción', async () => {
    server.use(escenarios.vacio('/api/colaboradoras'));
    montar();

    expect(
      await screen.findByRole('region', {
        name: 'Todavía no hay personas registradas para colaborar',
      })
    ).toBeInTheDocument();
  });
});

describe('Buscar personas: sin proyecto activo', () => {
  test('un único aviso con «Nuevo proyecto», y cada «Enviar mensaje» inactivo lo enlaza', async () => {
    server.use(escenarios.vacio('/api/colectivos/:id/proyectos'));
    montar();

    const aviso = await screen.findByRole('group', { name: 'Todavía no tenés proyectos activos' });
    expect(within(aviso).getByRole('link', { name: 'Nuevo proyecto' })).toHaveAttribute(
      'href',
      '/mis-proyectos/nuevo'
    );

    const boton = await screen.findByRole('button', { name: 'Enviar mensaje a anadev' });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    expect(boton).toHaveAccessibleDescription(/necesitás un proyecto activo/);
    // Un solo aviso para toda la lista
    expect(screen.getAllByText(/necesitás un proyecto activo/)).toHaveLength(1);
  });
});

describe('Buscar personas: errores', () => {
  test('la red caída va en un aviso dentro de la lista, con «Reintentar»', async () => {
    server.use(escenarios.errorDeRed('/api/colaboradoras'));
    montar();

    const aviso = await screen.findByText('No pudimos cargar las personas');
    expect(screen.getByText(FRASES.RED)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    // La búsqueda sigue a la vista
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
    expect(aviso).toBeInTheDocument();
  });

  test('si fallan las habilidades, no hay chip y un aviso chico ofrece reintentar', async () => {
    server.use(escenarios.errorDeRed('/api/habilidades'));
    montar();

    expect(await screen.findByText('No pudimos cargar las habilidades.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Habilidades/ })).not.toBeInTheDocument();
    // El aviso va fuera del buscador, que flota: no se pega arriba con él
    expect(
      within(screen.getByRole('search', { name: 'Buscar y filtrar personas' })).queryByText(
        'No pudimos cargar las habilidades.'
      )
    ).not.toBeInTheDocument();
    // La lista sigue andando
    expect(await screen.findByText(/Mostrando 1 a/)).toBeInTheDocument();
  });

  test('un 403 reemplaza la pantalla con la página de sin permiso', async () => {
    server.use(escenarios.sinPermiso('/api/colaboradoras'));
    montar();

    await act(async () => {});
    expect(await screen.findByRole('heading', { level: 1, name: /permiso/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Buscar personas' })).not.toBeInTheDocument();
  });
});

import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import { entrarComo, escenarios, fixtures, ID } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { paginar, respuestaDeError } from '../../mocks/respuestas.js';
import { mensajeDTO } from '../../mocks/serializadores.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import Inbox from './Inbox.jsx';

const RUTA_LISTA = '/api/colaboradoras/:id/mensajes';
const RUTA_MENSAJE = '/api/colaboradoras/:id/mensajes/:mensajeId';
const RUTA_NO_LEIDOS = '/api/colaboradoras/:id/mensajes/no-leidos';

function montar({ usuario, ruta = '/mensajes' } = {}) {
  return renderConQuery(
    <MemoryRouter initialEntries={[ruta]}>
      <Inbox />
    </MemoryRouter>,
    { usuario }
  );
}

// Con el router de datos, para mirar la URL después de una corrección de página
function montarConRouter({ usuario, ruta = '/mensajes' } = {}) {
  const router = createMemoryRouter([{ path: '/mensajes', element: <Inbox /> }], {
    initialEntries: [ruta],
  });
  renderConQuery(<RouterProvider router={router} />, { usuario });
  return router;
}

// Cuenta los PATCH de marcar leído por id de mensaje
function contarPatches() {
  const patches = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PATCH') patches.push(new URL(request.url).pathname.split('/').pop());
  });
  return patches;
}

const tituloDeProyecto = (id) => fixtures.proyectos.find((p) => p.id === id).titulo;

// El botón de un mensaje sin leer del proyecto: su nombre dice el colectivo, el proyecto y «Sin leer»
const filaSinLeerDe = (idProyecto) =>
  screen.getByRole('button', {
    name: (nombre) => nombre.includes(tituloDeProyecto(idProyecto)) && nombre.includes('Sin leer'),
  });

const mensajeDeAna = (id) => db.mensajes.find((m) => m.id === id);

// El botón de un mensaje leído del proyecto: dice el proyecto y no dice «Sin leer»
const filaLeidaDe = (idProyecto) =>
  screen.getByRole('button', {
    name: (nombre) => nombre.includes(tituloDeProyecto(idProyecto)) && !nombre.includes('Sin leer'),
  });

describe('Bandeja', () => {
  test('camino feliz: la lista dice qué está sin leer con texto y, al abrir uno, se marca leído y baja el contador', async () => {
    const usuario = entrarComo('colaboradora');
    montar({ usuario });

    expect(await screen.findByRole('heading', { level: 1, name: 'Mensajes' })).toBeInTheDocument();
    expect(document.title).toBe('Mensajes · Código a Voluntad');

    const lista = await screen.findByRole('list', { name: 'Mensajes recibidos' });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByText('Mostrando 1 a 4 de 4 mensajes')).toBeInTheDocument();
    expect(await screen.findByText('2 mensajes sin leer')).toBeInTheDocument();
    // Sin leer se distingue por el texto, no solo por el color: «Sin leer» en los dos que lo están
    expect(within(lista).getAllByText('Sin leer')).toHaveLength(2);
    // «Marcar como no leído» va dentro de cada mensaje leído: con todos cerrados no hay ninguno a la vista
    expect(screen.queryByRole('button', { name: /Marcar como no leído/ })).not.toBeInTheDocument();

    const fila = filaSinLeerDe(ID.proyecto.turnos);
    expect(fila).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(fila);
    expect(fila).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/nos encantaría que nos ayudes con la interfaz de reservas/)
    ).toBeVisible();

    // La lista y el contador se vuelven a pedir juntos: ninguno queda con el dato viejo (U6)
    expect(await screen.findByText('1 mensaje sin leer')).toBeInTheDocument();
    expect(within(lista).getAllByText('Sin leer')).toHaveLength(1);
    expect(mensajeDeAna(ID.mensaje.anaDeComedorSinLeer).leido).toBe(true);

    // Abrir uno que ya está leído no hace otro pedido: el contador sigue igual
    await userEvent.click(fila);
    await userEvent.click(fila);
    expect(screen.getByText('1 mensaje sin leer')).toBeInTheDocument();
  });

  test('al volver a la pestaña, la lista y el contador se actualizan juntos (decisión 87)', async () => {
    const usuario = entrarComo('colaboradora');
    montar({ usuario });
    const lista = await screen.findByRole('list', { name: 'Mensajes recibidos' });
    expect(await screen.findByText('2 mensajes sin leer')).toBeInTheDocument();
    // Mientras la pestaña estaba en segundo plano, un mensaje volvió a quedar sin leer
    db.mensajes.find((m) => m.id === ID.mensaje.anaDeComedorLeido).leido = false;

    act(() => {
      window.dispatchEvent(new Event('visibilitychange'));
    });

    expect(await screen.findByText('3 mensajes sin leer')).toBeInTheDocument();
    await waitFor(() => expect(within(lista).getAllByText('Sin leer')).toHaveLength(3));
  });

  test('sin mensajes: dice qué significa y ofrece explorar proyectos', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.vacio(RUTA_LISTA));
    montar({ usuario });

    expect(
      await screen.findByRole('heading', { name: 'Todavía no recibiste mensajes' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
    expect(screen.queryByRole('list', { name: 'Mensajes recibidos' })).not.toBeInTheDocument();
  });

  test('cargando: la región está ocupada y no hay lista todavía', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.cargando(RUTA_LISTA));
    const { container } = montar({ usuario });

    expect(screen.getByRole('heading', { level: 1, name: 'Mensajes' })).toBeInTheDocument();
    await waitFor(() => expect(container.querySelector('[aria-busy="true"]')).not.toBeNull());
    expect(screen.queryByRole('list', { name: 'Mensajes recibidos' })).not.toBeInTheDocument();
  });

  test('error de red: Banner con la frase y «Reintentar» trae la lista cuando vuelve la conexión', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.errorDeRed(RUTA_LISTA));
    montar({ usuario });

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos cargar tus mensajes')).toBeInTheDocument();
    expect(within(aviso).getByText(FRASES.RED)).toBeInTheDocument();
    // Un título de la página sigue a la vista y no hay códigos ni números de estado
    expect(screen.getByRole('heading', { level: 1, name: 'Mensajes' })).toBeInTheDocument();

    // server.resetHandlers() también reinicia la sesión simulada: se vuelve a entrar
    server.resetHandlers();
    entrarComo('colaboradora');
    await userEvent.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('list', { name: 'Mensajes recibidos' })).toBeInTheDocument();
    expect(await screen.findByText('2 mensajes sin leer')).toBeInTheDocument();
    expect(screen.queryByText('No pudimos cargar tus mensajes')).not.toBeInTheDocument();
  });

  test('403: dice que no tiene permiso y ofrece volver o ingresar con otra cuenta', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.sinPermiso(RUTA_LISTA));
    montar({ usuario });

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'No tenés permiso para ver esta bandeja',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'href',
      '/mi-actividad/postulaciones'
    );
    expect(screen.getByRole('link', { name: 'Ingresar con otra cuenta' })).toBeInTheDocument();
    // Un solo <h1> en la pantalla
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  test('404: dice que no encontró la bandeja y ofrece un camino de vuelta', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.noEncontrado(RUTA_LISTA));
    montar({ usuario });

    expect(
      await screen.findByRole('heading', { level: 2, name: 'No encontramos tu bandeja' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toBeInTheDocument();
  });

  test('un 401 que llega a la pantalla lleva a ingresar de nuevo', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.sinSesion(RUTA_LISTA));
    montar({ usuario });

    expect(await screen.findByRole('heading', { name: 'Tu sesión venció' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      '/ingresar?volver=%2Fmensajes'
    );
  });

  test('sin sesión no pide nada y dice que hay que ingresar', () => {
    montar();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Ingresá para ver tus mensajes' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ingresar' })).toHaveAttribute(
      'href',
      '/ingresar?volver=%2Fmensajes'
    );
  });

  test('un colectivo no tiene bandeja: se lo dice y lo lleva a su inicio', () => {
    const usuario = entrarComo('colectivo');
    montar({ usuario });

    expect(
      screen.getByRole('heading', { level: 2, name: 'Tu cuenta no tiene bandeja de mensajes' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'href',
      '/mis-proyectos'
    );
  });

  test('si falla marcar como leído, el mensaje sigue sin leer, se avisa y se puede volver a intentar', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.errorDeRed(RUTA_MENSAJE, { metodo: 'patch' }));
    montar({ usuario });

    await screen.findByRole('list', { name: 'Mensajes recibidos' });
    const fila = filaSinLeerDe(ID.proyecto.turnos);
    await userEvent.click(fila);

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos marcar el mensaje como leído')).toBeInTheDocument();
    // No afirma que se guardó ni que no
    expect(within(aviso).getByText(FRASES.CORTE_AL_ENVIAR)).toBeInTheDocument();
    expect(await screen.findByText('2 mensajes sin leer')).toBeInTheDocument();
    expect(mensajeDeAna(ID.mensaje.anaDeComedorSinLeer).leido).toBe(false);

    server.resetHandlers();
    entrarComo('colaboradora');
    await userEvent.click(
      within(aviso).getByRole('button', { name: 'Volver a marcar como leído' })
    );

    expect(await screen.findByText('1 mensaje sin leer')).toBeInTheDocument();
    expect(screen.queryByText('No pudimos marcar el mensaje como leído')).not.toBeInTheDocument();
    expect(mensajeDeAna(ID.mensaje.anaDeComedorSinLeer).leido).toBe(true);
    // El Banner se fue: el foco no queda en el <body>, va a la fila del mensaje
    await waitFor(() => expect(fila).toHaveFocus());
    expect(fila).toHaveAccessibleName(expect.not.stringContaining('Sin leer'));
  });

  test('un 409 al marcar muestra su frase y no el código', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(
      escenarios.conCodigo(RUTA_MENSAJE, 'ESTADO_COLABORACION_INVALIDO', { metodo: 'patch' })
    );
    montar({ usuario });

    await screen.findByRole('list', { name: 'Mensajes recibidos' });
    await userEvent.click(filaSinLeerDe(ID.proyecto.turnos));

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText(/La postulación ya cambió de estado/)).toBeInTheDocument();
    expect(within(aviso).queryByText(/ESTADO_COLABORACION_INVALIDO/)).not.toBeInTheDocument();
  });

  test('más allá de la última página muestra la última, nunca una lista vacía', async () => {
    const usuario = entrarComo('colaboradora');
    montar({ usuario, ruta: '/mensajes?pagina=9' });

    expect(await screen.findByRole('list', { name: 'Mensajes recibidos' })).toBeInTheDocument();
    expect(screen.getByText('Mostrando 1 a 4 de 4 mensajes')).toBeInTheDocument();
  });

  test('con más de una página dice qué tramo se ve y ofrece el paginador', async () => {
    const usuario = entrarComo('colaboradora');
    const base = mensajeDTO(db.mensajes[0]);
    const doce = Array.from({ length: 12 }, (_, i) => ({
      ...base,
      id: `mensaje-${i + 1}`,
      leido: true,
    }));
    server.use(
      http.get(RUTA_LISTA, ({ request }) => {
        const consulta = new URL(request.url).searchParams;
        const pagina = Number(consulta.get('pagina') ?? 1);
        const limite = Number(consulta.get('limite') ?? 10);
        const lista = consulta.get('leido') === 'false' ? [] : doce;
        return HttpResponse.json(paginar(lista, { pagina, limite }));
      }),
      http.get(RUTA_NO_LEIDOS, () => HttpResponse.json({ total: 0 }))
    );
    montar({ usuario, ruta: '/mensajes?pagina=2' });

    const lista = await screen.findByRole('list', { name: 'Mensajes recibidos' });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Mostrando 11 a 12 de 12 mensajes')).toBeInTheDocument();
    expect(await screen.findByText('No tenés mensajes sin leer')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Paginación' })).toBeInTheDocument();
  });

  test('sin mensajes y con ?pagina=5 se corrige la URL a la primera página y se ve el vacío', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.vacio(RUTA_LISTA));
    const router = montarConRouter({ usuario, ruta: '/mensajes?pagina=5' });

    expect(
      await screen.findByRole('heading', { name: 'Todavía no recibiste mensajes' })
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
    // La corrección reemplaza la entrada: no suma una al historial
    expect(router.state.historyAction).toBe('REPLACE');
  });

  test('más allá de la última página la URL pasa a la última y conserva el resto de la query', async () => {
    const usuario = entrarComo('colaboradora');
    const router = montarConRouter({ usuario, ruta: '/mensajes?pagina=9&otro=x' });

    expect(await screen.findByText('Mostrando 1 a 4 de 4 mensajes')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?otro=x');
  });

  test('un 401 en otra página lleva a ingresar volviendo a esa misma página', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.sinSesion(RUTA_LISTA));
    montar({ usuario, ruta: '/mensajes?pagina=2' });

    expect(await screen.findByRole('heading', { name: 'Tu sesión venció' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      '/ingresar?volver=%2Fmensajes%3Fpagina%3D2'
    );
    // El error va debajo del <h1> «Mensajes» y la pestaña sigue diciendo «Mensajes»
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(document.title).toBe('Mensajes · Código a Voluntad');
  });

  test('sin sesión en otra página, «Ingresar» vuelve a esa página', () => {
    montar({ ruta: '/mensajes?pagina=3' });
    expect(screen.getByRole('link', { name: 'Ingresar' })).toHaveAttribute(
      'href',
      '/ingresar?volver=%2Fmensajes%3Fpagina%3D3'
    );
  });

  test('un 403 ofrece ingresar con otra cuenta volviendo a la página donde estaba', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.sinPermiso(RUTA_LISTA));
    montar({ usuario, ruta: '/mensajes?pagina=2' });

    await screen.findByRole('heading', { name: 'No tenés permiso para ver esta bandeja' });
    expect(screen.getByRole('link', { name: 'Ingresar con otra cuenta' })).toHaveAttribute(
      'href',
      '/ingresar?volver=%2Fmensajes%3Fpagina%3D2'
    );
  });

  test('abrir, cerrar y volver a abrir un mensaje mientras se marca no manda otro PATCH', async () => {
    const usuario = entrarComo('colaboradora');
    // El PATCH tarda: el mensaje sigue sin leer mientras tanto
    server.use(
      http.patch(RUTA_MENSAJE, async () => {
        await delay(150);
      })
    );
    const patches = contarPatches();
    try {
      montar({ usuario });
      await screen.findByRole('list', { name: 'Mensajes recibidos' });
      const fila = filaSinLeerDe(ID.proyecto.turnos);

      await userEvent.click(fila);
      await userEvent.click(fila);
      await userEvent.click(fila);
      expect(fila).toHaveAttribute('aria-expanded', 'true');

      expect(await screen.findByText('1 mensaje sin leer')).toBeInTheDocument();
      expect(patches).toEqual([ID.mensaje.anaDeComedorSinLeer]);
    } finally {
      server.events.removeAllListeners();
    }
  });

  test('si se marcan dos mensajes seguidos y falla el primero, el aviso es del primero', async () => {
    const usuario = entrarComo('colaboradora');
    // Falla el del comedor, y tarde: con callbacks por llamada a `mutate` su error se perdía (solo corrían los
    // del último). El de la huerta, y el reintento del comedor, responde el handler de base.
    let fallosDelComedor = 0;
    server.use(
      http.patch(RUTA_MENSAJE, async ({ params }) => {
        if (params.mensajeId !== ID.mensaje.anaDeComedorSinLeer || fallosDelComedor > 0) {
          return undefined;
        }
        fallosDelComedor += 1;
        await delay(150);
        return HttpResponse.error();
      })
    );
    montar({ usuario });
    await screen.findByRole('list', { name: 'Mensajes recibidos' });

    await userEvent.click(filaSinLeerDe(ID.proyecto.turnos));
    await userEvent.click(filaSinLeerDe(ID.proyecto.mapaHuertas));

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos marcar el mensaje como leído')).toBeInTheDocument();
    expect(mensajeDeAna(ID.mensaje.anaDeHuertaSinLeer).leido).toBe(true);
    expect(mensajeDeAna(ID.mensaje.anaDeComedorSinLeer).leido).toBe(false);
    expect(await screen.findByText('1 mensaje sin leer')).toBeInTheDocument();

    // «Volver a marcar» reintenta el del comedor, no el último que se abrió
    await userEvent.click(
      within(aviso).getByRole('button', { name: 'Volver a marcar como leído' })
    );
    expect(await screen.findByText('No tenés mensajes sin leer')).toBeInTheDocument();
    expect(mensajeDeAna(ID.mensaje.anaDeComedorSinLeer).leido).toBe(true);
  });

  test('?pagina=9 con 2 páginas: mientras corrige nunca se ve una lista vacía con paginación', async () => {
    const usuario = entrarComo('colaboradora');
    const base = mensajeDTO(db.mensajes[0]);
    const doce = Array.from({ length: 12 }, (_, i) => ({
      ...base,
      id: `mensaje-${i + 1}`,
      leido: true,
    }));
    // La página corregida tarda: mientras tanto la caché muestra el sobre de la 9 como placeholder
    let soltar;
    const espera = new Promise((resolver) => (soltar = resolver));
    server.use(
      http.get(RUTA_LISTA, async ({ request }) => {
        const consulta = new URL(request.url).searchParams;
        const pagina = Number(consulta.get('pagina') ?? 1);
        const limite = Number(consulta.get('limite') ?? 10);
        const lista = consulta.get('leido') === 'false' ? [] : doce;
        if (pagina === 2 && lista.length > 0) await espera;
        return HttpResponse.json(paginar(lista, { pagina, limite }));
      })
    );
    let listaVaciaConPaginacion = false;
    let seVioElVacio = false;
    const observador = new MutationObserver(() => {
      if (document.body.textContent.includes('Todavía no recibiste mensajes')) seVioElVacio = true;
      const paginador = document.querySelector('nav[aria-label="Paginación"]');
      const filas = document.querySelectorAll('ul[aria-label="Mensajes recibidos"] li');
      if (paginador && filas.length === 0) listaVaciaConPaginacion = true;
    });
    observador.observe(document.body, { childList: true, subtree: true });
    try {
      const router = montarConRouter({ usuario, ruta: '/mensajes?pagina=9' });
      await waitFor(() => expect(router.state.location.search).toBe('?pagina=2'));
      expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
      expect(screen.queryByRole('list', { name: 'Mensajes recibidos' })).not.toBeInTheDocument();
      // El esqueleto ocupa la lista (su región está ocupada)
      expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();

      soltar();
      expect(await screen.findByText('Mostrando 11 a 12 de 12 mensajes')).toBeInTheDocument();
      expect(
        within(screen.getByRole('list', { name: 'Mensajes recibidos' })).getAllByRole('listitem')
      ).toHaveLength(2);
      expect(listaVaciaConPaginacion).toBe(false);
      expect(seVioElVacio).toBe(false);
    } finally {
      observador.disconnect();
    }
  });

  test('un sobre de la página pedida con total > 0 y resultados [] muestra el vacío, no se queda cargando', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(
      http.get(RUTA_LISTA, () =>
        HttpResponse.json({ resultados: [], pagina: 1, limite: 10, total: 3, totalPaginas: 1 })
      )
    );
    montar({ usuario });
    expect(
      await screen.findByRole('heading', { name: 'Todavía no recibiste mensajes' })
    ).toBeInTheDocument();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
  });

  test('el contador sale de GET …/mensajes/no-leidos, sin parámetros (X-11)', async () => {
    const usuario = entrarComo('colaboradora');
    const pedidos = [];
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname.endsWith('/no-leidos')) pedidos.push(url);
    });
    try {
      montar({ usuario });
      expect(await screen.findByText('2 mensajes sin leer')).toBeInTheDocument();
      expect(pedidos.length).toBeGreaterThan(0);
      expect(pedidos[0].pathname).toBe(
        `/api/colaboradoras/${ID.colaboradora.ana}/mensajes/no-leidos`
      );
      expect(pedidos[0].search).toBe('');
    } finally {
      server.events.removeAllListeners();
    }
  });

  test('si el contador falla, la lista se ve igual y no se inventa una cantidad', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.errorDelServidor(RUTA_NO_LEIDOS));
    montar({ usuario });

    expect(await screen.findByRole('list', { name: 'Mensajes recibidos' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/sin leer$/)).not.toBeInTheDocument());
    expect(screen.queryByText('No tenés mensajes sin leer')).not.toBeInTheDocument();
  });

  test('«Marcar como no leído» manda { leido: false }, cierra el mensaje, deja el foco en su fila y sube el contador (N-207)', async () => {
    const usuario = entrarComo('colaboradora');
    const cuerpos = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'PATCH') cuerpos.push(await request.clone().json());
    });
    try {
      montar({ usuario });
      await screen.findByRole('list', { name: 'Mensajes recibidos' });
      expect(await screen.findByText('2 mensajes sin leer')).toBeInTheDocument();

      const fila = filaLeidaDe(ID.proyecto.catalogoBibliotecas);
      await userEvent.click(fila);
      // Abrir uno leído no manda nada
      expect(cuerpos).toEqual([]);
      await userEvent.click(screen.getByRole('button', { name: /^Marcar como no leído/ }));

      expect(await screen.findByText('3 mensajes sin leer')).toBeInTheDocument();
      expect(cuerpos).toEqual([{ leido: false }]);
      expect(mensajeDeAna(ID.mensaje.anaDeBibliotecasLeido).leido).toBe(false);
      expect(fila).toHaveFocus();
      expect(fila).toHaveAttribute('aria-expanded', 'false');
      expect(fila).toHaveAccessibleName(/Sin leer/);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();

      // Volver a abrirlo lo marca leído otra vez (D29)
      await userEvent.click(fila);
      expect(await screen.findByText('2 mensajes sin leer')).toBeInTheDocument();
      expect(cuerpos).toEqual([{ leido: false }, { leido: true }]);
    } finally {
      server.events.removeAllListeners();
    }
  });

  test('si falla marcar como no leído, sigue leído y abierto, el foco queda en el botón y se puede reintentar', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.errorDeRed(RUTA_MENSAJE, { metodo: 'patch' }));
    montar({ usuario });
    await screen.findByRole('list', { name: 'Mensajes recibidos' });
    expect(await screen.findByText('2 mensajes sin leer')).toBeInTheDocument();

    const fila = filaLeidaDe(ID.proyecto.catalogoBibliotecas);
    await userEvent.click(fila);
    const boton = screen.getByRole('button', { name: /^Marcar como no leído/ });
    await userEvent.click(boton);

    const aviso = await screen.findByRole('alert');
    expect(
      within(aviso).getByText('No pudimos marcar el mensaje como no leído')
    ).toBeInTheDocument();
    expect(within(aviso).getByText(FRASES.CORTE_AL_ENVIAR)).toBeInTheDocument();
    expect(boton).toHaveFocus();
    expect(fila).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('2 mensajes sin leer')).toBeInTheDocument();
    expect(mensajeDeAna(ID.mensaje.anaDeBibliotecasLeido).leido).toBe(true);

    server.resetHandlers();
    entrarComo('colaboradora');
    await userEvent.click(
      within(aviso).getByRole('button', { name: 'Volver a marcar como no leído' })
    );

    expect(await screen.findByText('3 mensajes sin leer')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(mensajeDeAna(ID.mensaje.anaDeBibliotecasLeido).leido).toBe(false);
    // Como al marcarlo desde el mensaje: se cierra y el foco va a su fila, que dice «Sin leer»
    const filaSinLeer = filaSinLeerDe(ID.proyecto.catalogoBibliotecas);
    await waitFor(() => expect(filaSinLeer).toHaveFocus());
    expect(filaSinLeer).toHaveAttribute('aria-expanded', 'false');
  });

  test('un 404 al marcar como no leído con el mensaje ya borrado: la fila desaparece y el foco va al título', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(
      http.patch(RUTA_MENSAJE, ({ params }) => {
        // Lo borraron mientras estaba abierto: la lista que se vuelve a pedir ya no lo trae
        const indice = db.mensajes.findIndex((m) => m.id === params.mensajeId);
        if (indice >= 0) db.mensajes.splice(indice, 1);
        return respuestaDeError('NO_ENCONTRADO');
      })
    );
    montar({ usuario });
    await screen.findByRole('list', { name: 'Mensajes recibidos' });

    const fila = filaLeidaDe(ID.proyecto.catalogoBibliotecas);
    await userEvent.click(fila);
    await userEvent.click(screen.getByRole('button', { name: /^Marcar como no leído/ }));

    const aviso = await screen.findByRole('alert');
    expect(
      within(aviso).getByText('No pudimos marcar el mensaje como no leído')
    ).toBeInTheDocument();
    await waitFor(() => expect(fila).not.toBeInTheDocument());
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Mensajes' })).toHaveFocus()
    );
  });

  test('un 404 al marcar como no leído (ya no está en la bandeja) muestra su frase', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.noEncontrado(RUTA_MENSAJE, { metodo: 'patch' }));
    montar({ usuario });
    await screen.findByRole('list', { name: 'Mensajes recibidos' });

    await userEvent.click(filaLeidaDe(ID.proyecto.catalogoBibliotecas));
    await userEvent.click(screen.getByRole('button', { name: /^Marcar como no leído/ }));

    const aviso = await screen.findByRole('alert');
    expect(
      within(aviso).getByText('No pudimos marcar el mensaje como no leído')
    ).toBeInTheDocument();
    expect(within(aviso).queryByText(/NO_ENCONTRADO/)).not.toBeInTheDocument();
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../components/Toast/ToastProvider.jsx';
import { entrarComo, escenarios } from '../../mocks';
import { FRASES } from '../../lib/errores.js';
import { db } from '../../mocks/estado.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import Admin from './Admin.jsx';
import { claves } from '../../api/claves.js';
import { ID } from '../../mocks/fixtures/ids.js';
import { MENSAJES } from './habilidad.js';

beforeAll(() => {
  window.scrollTo = vi.fn();
});

/** La pantalla en `url` con la sesión de administración (la del front y la de MSW), o la de `rol`. */
function montar(url = '/admin', rol = 'admin') {
  return montarConCliente(url, rol).router;
}

/** Como montar, y devuelve también el QueryClient (para mirar la caché). */
function montarConCliente(url = '/admin', rol = 'admin') {
  const usuario = entrarComo(rol);
  const router = createMemoryRouter(
    [
      {
        path: '/admin',
        element: (
          <ToastProvider>
            <Admin />
          </ToastProvider>
        ),
      },
      { path: '/ingresar', element: <p>Ingresar</p> },
    ],
    { initialEntries: [url] }
  );
  const { client } = renderConQuery(<RouterProvider router={router} />, { usuario });
  return { router, client };
}

const parametros = (router) => new URLSearchParams(router.state.location.search);
const navegacion = () => screen.getByRole('navigation', { name: 'Secciones de administración' });
const seccion = (nombre) => screen.getByRole('region', { name: nombre });
const titulosEn = (region, nivel) =>
  within(region)
    .queryAllByRole('heading', { level: nivel })
    .map((titulo) => titulo.textContent);

describe('Administración: colectivos', () => {
  test('sin ?seccion= abre Colectivos con todos los registrados', async () => {
    montar();
    const total = db.colectivos.length;

    expect(screen.getByRole('heading', { level: 1, name: 'Administración' })).toBeInTheDocument();
    expect(document.title).toBe('Administración · Código a Voluntad');
    expect(within(navegacion()).getByRole('link', { name: 'Colectivos' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(
      await screen.findByText(`Mostrando 1 a ${total} de ${total} colectivos`)
    ).toBeInTheDocument();
    expect(titulosEn(seccion('Colectivos'), 3)).toHaveLength(total);
  });

  test('pagina de a 10 con los parámetros de la API y el paginador lleva a la página siguiente', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCantidad('/api/colectivos', 25));
    const router = montar();

    expect(await screen.findByText('Mostrando 1 a 10 de 25 colectivos')).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: 'Página siguiente' })[0]);

    expect(await screen.findByText('Mostrando 11 a 20 de 25 colectivos')).toBeInTheDocument();
    expect(parametros(router).get('pagina')).toBe('2');
  });

  test('sin colectivos muestra el vacío', async () => {
    server.use(escenarios.vacio('/api/colectivos'));
    montar();
    expect(await screen.findByText('Todavía no hay colectivos registrados')).toBeInTheDocument();
  });

  test('con la red caída avisa con «Reintentar» y la navegación sigue a la vista', async () => {
    server.use(escenarios.errorDeRed('/api/colectivos'));
    montar();

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(navegacion()).toBeInTheDocument();
  });

  // GET /colectivos es público en el backend y no devuelve 403: /admin la protege RutaPrivada. Esto es defensa
  test('si la consulta igual fallara con 403, la pantalla se reemplaza por la de sin permiso', async () => {
    server.use(escenarios.sinPermiso('/api/colectivos'));
    montar();

    expect(await screen.findByRole('heading', { level: 1, name: /permiso/ })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Secciones de administración' })).toBeNull();
  });

  test('una sección que no existe abre Colectivos', async () => {
    montar('/admin?seccion=otra');
    expect(await screen.findByText(/de \d+ colectivos$/)).toBeInTheDocument();
  });
});

describe('Administración: personas', () => {
  test('la navegación lleva a las personas registradas para colaborar, sin acciones', async () => {
    const user = userEvent.setup();
    const router = montar('/admin?pagina=2');
    const total = db.colaboradoras.length;

    await user.click(within(navegacion()).getByRole('link', { name: 'Personas' }));

    expect(parametros(router).get('seccion')).toBe('personas');
    // Cambiar de sección vuelve a la página 1
    expect(parametros(router).get('pagina')).toBeNull();
    expect(
      await screen.findByText(`Mostrando 1 a ${total} de ${total} personas`)
    ).toBeInTheDocument();
    const region = seccion('Personas registradas para colaborar');
    expect(within(region).getAllByRole('article')).toHaveLength(total);
    expect(within(region).queryByRole('link', { name: /Ver perfil|Enviar mensaje/ })).toBeNull();
  });
});

describe('Administración: habilidades', () => {
  const ordenadas = () =>
    db.habilidades.map((h) => h.titulo).sort((a, b) => a.localeCompare(b, 'es'));

  test('lista todas las habilidades en orden alfabético', async () => {
    montar('/admin?seccion=habilidades');
    const lista = await screen.findByRole('region', { name: 'Habilidades cargadas' });

    await waitFor(() => expect(titulosEn(lista, 4)).toEqual(ordenadas()));
    expect(
      screen.getByText(`${db.habilidades.length} habilidades, en orden alfabético`)
    ).toBeInTheDocument();
  });

  const nombre = () => screen.getByRole('textbox', { name: /Nombre/ });
  const queAbarca = () => screen.getByRole('textbox', { name: /Qué abarca/ });
  const agregar = () => screen.getByRole('button', { name: 'Agregar habilidad' });
  const dialogo = () => screen.queryByRole('dialog');

  async function completar(user, titulo, descripcion) {
    await user.type(nombre(), titulo);
    await user.type(queAbarca(), descripcion);
    await user.click(agregar());
  }

  /** Completa, toca «Agregar habilidad» y confirma en el diálogo. */
  async function completarYConfirmar(user, titulo, descripcion) {
    await completar(user, titulo, descripcion);
    const confirmacion = await screen.findByRole('dialog');
    await user.click(within(confirmacion).getByRole('button', { name: 'Agregar la habilidad' }));
  }

  test('sin datos, cada campo dice qué falta, el foco va al primero y no se abre la confirmación', async () => {
    const user = userEvent.setup();
    montar('/admin?seccion=habilidades');

    await user.click(agregar());

    expect(await screen.findByText(MENSAJES.titulo)).toBeInTheDocument();
    expect(screen.getByText(MENSAJES.descripcion)).toBeInTheDocument();
    expect(nombre()).toHaveFocus();
    expect(dialogo()).toBeNull();
  });

  test('antes de crear pide confirmar con el nombre y avisa que después solo se puede cambiar el nombre', async () => {
    const user = userEvent.setup();
    const crear = vi.fn();
    server.use(
      http.post('/api/habilidades', () => {
        crear();
      })
    );
    montar('/admin?seccion=habilidades');

    await completar(user, '  Testing con Cypress ', 'Pruebas de punta a punta.');

    const confirmacion = await screen.findByRole('dialog', {
      name: '¿Agregar la habilidad «Testing con Cypress»?',
    });
    expect(confirmacion).toHaveAccessibleDescription(MENSAJES.despuesDelAlta);
    expect(MENSAJES.despuesDelAlta).toBe(
      'Después se le puede cambiar el nombre, pero lo que abarca no se edita y no se puede borrar desde la app.'
    );
    expect(within(confirmacion).getByRole('button', { name: 'Volver a revisar' })).toHaveFocus();
    expect(crear).not.toHaveBeenCalled();
  });

  test('«Volver a revisar» no crea nada, devuelve el foco a «Agregar habilidad» y conserva lo escrito', async () => {
    const user = userEvent.setup();
    montar('/admin?seccion=habilidades');
    const antes = db.habilidades.length;

    await completar(user, 'Rust', 'Programación de sistemas.');
    await user.click(await screen.findByRole('button', { name: 'Volver a revisar' }));

    await waitFor(() => expect(dialogo()).toBeNull());
    expect(agregar()).toHaveFocus();
    expect(nombre()).toHaveValue('Rust');
    expect(queAbarca()).toHaveValue('Programación de sistemas.');
    expect(db.habilidades).toHaveLength(antes);
  });

  test('con Enter desde un campo, al cancelar el foco también vuelve a «Agregar habilidad»', async () => {
    const user = userEvent.setup();
    montar('/admin?seccion=habilidades');

    await user.type(queAbarca(), 'Programación de sistemas.');
    await user.type(nombre(), 'Rust{Enter}');
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');

    await waitFor(() => expect(dialogo()).toBeNull());
    expect(agregar()).toHaveFocus();
    expect(nombre()).toHaveValue('Rust');
  });

  test('al confirmar crea la habilidad, lo confirma con un aviso y el listado la muestra', async () => {
    const user = userEvent.setup();
    montar('/admin?seccion=habilidades');
    const lista = await screen.findByRole('region', { name: 'Habilidades cargadas' });
    await waitFor(() => expect(titulosEn(lista, 4)).toHaveLength(db.habilidades.length));
    const antes = db.habilidades.length;

    await completarYConfirmar(user, '  Testing con Cypress ', 'Pruebas de punta a punta.');

    // El aviso va en la región viva (lo anuncia el lector) y en el Toast visible
    await waitFor(() =>
      expect(
        screen.getAllByText('Agregaste la habilidad «Testing con Cypress».').length
      ).toBeGreaterThan(0)
    );
    await waitFor(() => expect(titulosEn(lista, 4)).toContain('Testing con Cypress'));
    expect(titulosEn(lista, 4)).toHaveLength(antes + 1);
    expect(nombre()).toHaveValue('');
    await waitFor(() => expect(dialogo()).toBeNull());
  });

  test('si ya existe, lo dice junto al nombre, no borra lo escrito y el foco va al nombre', async () => {
    const user = userEvent.setup();
    montar('/admin?seccion=habilidades');

    await completarYConfirmar(user, 'DESARROLLO WEB CON REACT', 'Otra vez.');

    expect(await screen.findByText(MENSAJES.duplicada)).toBeInTheDocument();
    await waitFor(() => expect(dialogo()).toBeNull());
    expect(nombre()).toHaveAttribute('aria-invalid', 'true');
    expect(nombre()).toHaveValue('DESARROLLO WEB CON REACT');
    await waitFor(() => expect(nombre()).toHaveFocus());
  });

  test('con la sesión vencida (401) ofrece ingresar de nuevo y volver a la sección de habilidades', async () => {
    const user = userEvent.setup();
    server.use(escenarios.sinSesion('/api/habilidades', { metodo: 'post' }));
    const router = montar('/admin?seccion=habilidades');

    await completarYConfirmar(user, 'Rust', 'Programación de sistemas.');

    const aviso = await screen.findByRole('alert', { name: FRASES.SESION_VENCIDA });
    expect(within(aviso).getByText(/lo que escribiste no se guarda/)).toBeInTheDocument();
    const ingresar = within(aviso).getByRole('link', { name: 'Ingresar de nuevo' });
    expect(ingresar).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent('/admin?seccion=habilidades')}`
    );
    await user.click(ingresar);
    expect(router.state.location.pathname).toBe('/ingresar');
    expect(new URLSearchParams(router.state.location.search).get('volver')).toBe(
      '/admin?seccion=habilidades'
    );
  });

  test('sin permiso (403) avisa que no se agregó y ofrece ir al inicio', async () => {
    const user = userEvent.setup();
    server.use(escenarios.sinPermiso('/api/habilidades', { metodo: 'post' }));
    montar('/admin?seccion=habilidades');

    await completarYConfirmar(user, 'Rust', 'Programación de sistemas.');

    const aviso = await screen.findByRole('alert', { name: FRASES.SIN_PERMISO });
    expect(within(aviso).getByText('La habilidad no se agregó.')).toBeInTheDocument();
    expect(within(aviso).getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
    expect(nombre()).toHaveValue('Rust');
  });

  test('«Reintentar» después de un error del servidor no vuelve a preguntar si el texto es el mismo', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDelServidor('/api/habilidades', { metodo: 'post' }));
    montar('/admin?seccion=habilidades');

    await completarYConfirmar(user, 'Rust', 'Programación de sistemas.');
    const aviso = await screen.findByRole('alert', { name: 'No pudimos agregar la habilidad' });
    await waitFor(() => expect(dialogo()).toBeNull());

    server.resetHandlers();
    entrarComo('admin');
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    await waitFor(() =>
      expect(screen.getAllByText('Agregaste la habilidad «Rust».').length).toBeGreaterThan(0)
    );
    expect(dialogo()).toBeNull();
  });

  test('con un corte de red ofrece «Reintentar», que no vuelve a preguntar y deja el foco en «Agregar habilidad»', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/habilidades', { metodo: 'post' }));
    montar('/admin?seccion=habilidades');

    await completarYConfirmar(user, 'Rust', 'Programación de sistemas.');
    const aviso = await screen.findByRole('alert', { name: FRASES.CORTE_AL_ENVIAR });
    await waitFor(() => expect(dialogo()).toBeNull());
    expect(nombre()).toHaveValue('Rust');

    server.resetHandlers();
    entrarComo('admin');
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    await waitFor(() =>
      expect(screen.getAllByText('Agregaste la habilidad «Rust».').length).toBeGreaterThan(0)
    );
    expect(dialogo()).toBeNull();
    // El aviso se fue con su botón: el foco no queda en el documento
    expect(agregar()).toHaveFocus();
  });

  test('si el corte había guardado la habilidad, «Reintentar» termina en el 409 junto al nombre', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/habilidades', { metodo: 'post' }));
    montar('/admin?seccion=habilidades');

    // Ya existe en la base: es como si el primer envío se hubiera guardado antes del corte
    await completarYConfirmar(user, 'DESARROLLO WEB CON REACT', 'Otra vez.');
    const aviso = await screen.findByRole('alert', { name: FRASES.CORTE_AL_ENVIAR });
    await waitFor(() => expect(dialogo()).toBeNull());

    server.resetHandlers();
    entrarComo('admin');
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText(MENSAJES.duplicada)).toBeInTheDocument();
    expect(dialogo()).toBeNull();
    await waitFor(() => expect(nombre()).toHaveFocus());
  });

  test('un 400 sin campos que marcar ofrece «Reintentar»', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCodigo('/api/habilidades', 'DATOS_INVALIDOS', { metodo: 'post' }));
    montar('/admin?seccion=habilidades');

    await completarYConfirmar(user, 'Rust', 'Programación de sistemas.');
    const aviso = await screen.findByRole('alert');
    await waitFor(() => expect(dialogo()).toBeNull());

    server.resetHandlers();
    entrarComo('admin');
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    await waitFor(() =>
      expect(screen.getAllByText('Agregaste la habilidad «Rust».').length).toBeGreaterThan(0)
    );
    expect(dialogo()).toBeNull();
  });

  test('si la lista no carga, el alta sigue a la vista', async () => {
    server.use(escenarios.errorDeRed('/api/habilidades'));
    montar('/admin?seccion=habilidades');

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(agregar()).toBeInTheDocument();
  });
});

describe('Administración: cambiar el nombre de una habilidad (decisión 91)', () => {
  const URL = '/admin?seccion=habilidades';
  const ACTUAL = 'Accesibilidad web';
  const editar = (titulo = ACTUAL) =>
    screen.getByRole('button', { name: `Editar el nombre de «${titulo}»` });
  const campo = () => screen.getByRole('textbox', { name: /Nombre nuevo/ });
  const guardar = () => screen.getByRole('button', { name: 'Guardar el nombre' });
  const dialogo = () => screen.queryByRole('dialog');
  const lista = () => screen.getByRole('region', { name: 'Habilidades cargadas' });
  const titulos = () => titulosEn(lista(), 4);

  /** Espera la lista, abre la edición de `ACTUAL`, escribe `titulo` y toca «Guardar el nombre». */
  async function escribirYGuardar(user, titulo) {
    await user.click(
      await screen.findByRole('button', { name: `Editar el nombre de «${ACTUAL}»` })
    );
    await user.clear(campo());
    if (titulo) await user.type(campo(), titulo);
    await user.click(guardar());
  }

  async function escribirYConfirmar(user, titulo) {
    await escribirYGuardar(user, titulo);
    const confirmacion = await screen.findByRole('dialog');
    await user.click(within(confirmacion).getByRole('button', { name: 'Cambiar el nombre' }));
  }

  test('cada habilidad tiene su «Editar el nombre», que dice cuál es y abre el campo con el foco', async () => {
    const user = userEvent.setup();
    montar(URL);
    await waitFor(() => expect(titulos()).toHaveLength(db.habilidades.length));

    expect(screen.getAllByRole('button', { name: /^Editar el nombre de «/ })).toHaveLength(
      db.habilidades.length
    );
    await user.click(editar());

    expect(campo()).toHaveValue(ACTUAL);
    expect(campo()).toHaveFocus();
    // Lo que abarca no se edita: no hay otro campo en el ítem
    const item = campo().closest('li');
    expect(within(item).getAllByRole('textbox')).toHaveLength(1);
  });

  test('al confirmar manda solo el título, avisa con un Toast, reordena la lista y el foco vuelve al botón', async () => {
    const user = userEvent.setup();
    const pedidos = [];
    server.use(
      http.patch('/api/habilidades/:id', async ({ request, params }) => {
        pedidos.push({ id: params.id, cuerpo: await request.clone().json() });
      })
    );
    const { client } = montarConCliente(URL);
    await waitFor(() => expect(titulos()[0]).toBe(ACTUAL));
    // Una consulta con títulos adentro (los perfiles de los proyectos), que no se está mirando
    client.setQueryData(claves.proyectos.listado({}), { resultados: [] });

    await escribirYGuardar(user, '  Web accesible ');
    const confirmacion = await screen.findByRole('dialog', {
      name: `¿Cambiar el nombre de «${ACTUAL}» a «Web accesible»?`,
    });
    expect(confirmacion).toHaveAccessibleDescription(
      /se ve en todos los proyectos, perfiles y filtros/
    );
    expect(within(confirmacion).getByRole('button', { name: 'Volver a revisar' })).toHaveFocus();
    expect(pedidos).toHaveLength(0);
    await user.click(within(confirmacion).getByRole('button', { name: 'Cambiar el nombre' }));

    await waitFor(() =>
      expect(
        screen.getAllByText(`Cambiaste el nombre de «${ACTUAL}» a «Web accesible».`).length
      ).toBeGreaterThan(0)
    );
    expect(pedidos).toEqual([
      { id: ID.habilidad.accesibilidad, cuerpo: { titulo: 'Web accesible' } },
    ]);
    await waitFor(() => expect(dialogo()).toBeNull());
    expect(screen.queryByRole('textbox', { name: /Nombre nuevo/ })).toBeNull();
    // En orden alfabético pasa al final; el código no cambia
    expect(titulos()).not.toContain(ACTUAL);
    expect(titulos().at(-1)).toBe('Web accesible');
    expect(db.habilidades.find((h) => h.id === ID.habilidad.accesibilidad)).toMatchObject({
      titulo: 'Web accesible',
      codigo: 'accesibilidad_web',
    });
    expect(client.getQueryState(claves.proyectos.listado({})).isInvalidated).toBe(true);
    await waitFor(() => expect(editar('Web accesible')).toHaveFocus());
  });

  test('valida como el alta: vacío, más de 100 caracteres o el mismo nombre no llegan a preguntar', async () => {
    const user = userEvent.setup();
    const pedidos = vi.fn();
    server.use(http.patch('/api/habilidades/:id', () => pedidos()));
    montar(URL);

    await escribirYGuardar(user, '');
    expect(await screen.findByText(MENSAJES.titulo)).toBeInTheDocument();
    expect(campo()).toHaveAttribute('aria-invalid', 'true');
    expect(campo()).toHaveFocus();
    expect(dialogo()).toBeNull();

    await user.type(campo(), 'a'.repeat(101));
    await user.click(guardar());
    expect(await screen.findByText(MENSAJES.tituloLargo)).toBeInTheDocument();
    expect(dialogo()).toBeNull();

    await user.clear(campo());
    await user.type(campo(), ` ${ACTUAL} `);
    await user.click(guardar());
    expect(await screen.findByText(MENSAJES.mismoNombre)).toBeInTheDocument();
    expect(campo()).toHaveFocus();
    expect(dialogo()).toBeNull();
    expect(pedidos).not.toHaveBeenCalled();
  });

  test('con el nombre de otra habilidad (409) lo dice junto al campo, conserva lo escrito y el foco va ahí', async () => {
    const user = userEvent.setup();
    montar(URL);

    await escribirYConfirmar(user, 'testing  AUTOMATIZADO');

    expect(await screen.findByText(MENSAJES.duplicadaAlRenombrar)).toBeInTheDocument();
    await waitFor(() => expect(dialogo()).toBeNull());
    expect(campo()).toHaveAttribute('aria-invalid', 'true');
    expect(campo()).toHaveValue('testing  AUTOMATIZADO');
    await waitFor(() => expect(campo()).toHaveFocus());
    expect(db.habilidades.find((h) => h.id === ID.habilidad.accesibilidad).titulo).toBe(ACTUAL);
  });

  test('con un corte de red no afirma nada, conserva lo escrito y «Reintentar» guarda sin volver a preguntar', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/habilidades/:id', { metodo: 'patch' }));
    montar(URL);

    await escribirYConfirmar(user, 'Web accesible');
    const aviso = await screen.findByRole('alert', { name: FRASES.CORTE_AL_ENVIAR });
    await waitFor(() => expect(dialogo()).toBeNull());
    expect(campo()).toHaveValue('Web accesible');

    server.resetHandlers();
    entrarComo('admin');
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    await waitFor(() =>
      expect(
        screen.getAllByText(`Cambiaste el nombre de «${ACTUAL}» a «Web accesible».`).length
      ).toBeGreaterThan(0)
    );
    expect(dialogo()).toBeNull();
    await waitFor(() => expect(editar('Web accesible')).toHaveFocus());
  });

  test('sin permiso (403) avisa que no se cambió y ofrece ir al inicio', async () => {
    const user = userEvent.setup();
    server.use(escenarios.sinPermiso('/api/habilidades/:id', { metodo: 'patch' }));
    montar(URL);

    await escribirYConfirmar(user, 'Web accesible');

    const aviso = await screen.findByRole('alert', { name: FRASES.SIN_PERMISO });
    expect(within(aviso).getByText('El nombre no se cambió.')).toBeInTheDocument();
    expect(within(aviso).getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
  });

  test('si la habilidad ya no está (404), «Actualizar la lista» la vuelve a pedir y el foco va al título de la lista', async () => {
    const user = userEvent.setup();
    server.use(escenarios.noEncontrado('/api/habilidades/:id', { metodo: 'patch' }));
    montar(URL);

    await escribirYConfirmar(user, 'Web accesible');
    const aviso = await screen.findByRole('alert', { name: 'Esa habilidad ya no está' });
    const pedidos = vi.fn();
    server.use(
      http.get('/api/habilidades', () => {
        pedidos();
      })
    );
    await user.click(within(aviso).getByRole('button', { name: 'Actualizar la lista' }));

    expect(screen.getByRole('heading', { level: 3, name: 'Habilidades cargadas' })).toHaveFocus();
    expect(screen.queryByRole('textbox', { name: /Nombre nuevo/ })).toBeNull();
    await waitFor(() => expect(pedidos).toHaveBeenCalledTimes(1));
  });

  test('con la sesión vencida (401) ofrece ingresar de nuevo y volver a la sección de habilidades', async () => {
    const user = userEvent.setup();
    server.use(escenarios.sinSesion('/api/habilidades/:id', { metodo: 'patch' }));
    const router = montar(URL);

    await escribirYConfirmar(user, 'Web accesible');

    const aviso = await screen.findByRole('alert', { name: FRASES.SESION_VENCIDA });
    expect(within(aviso).getByText(/El nombre no se cambió/)).toBeInTheDocument();
    const ingresar = within(aviso).getByRole('link', { name: 'Ingresar de nuevo' });
    expect(ingresar).toHaveAttribute('href', `/ingresar?volver=${encodeURIComponent(URL)}`);
    await user.click(ingresar);
    expect(router.state.location.pathname).toBe('/ingresar');
    expect(parametros(router).get('volver')).toBe(URL);
  });

  test('con un error del servidor (5xx) avisa que no se cambió, conserva lo escrito y ofrece «Reintentar»', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDelServidor('/api/habilidades/:id', { metodo: 'patch' }));
    montar(URL);

    await escribirYConfirmar(user, 'Web accesible');

    const aviso = await screen.findByRole('alert', { name: 'No pudimos cambiar el nombre' });
    expect(within(aviso).getByText('Lo que escribiste sigue acá.')).toBeInTheDocument();
    expect(within(aviso).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    await waitFor(() => expect(dialogo()).toBeNull());
    expect(campo()).toHaveValue('Web accesible');
    expect(db.habilidades.find((h) => h.id === ID.habilidad.accesibilidad).titulo).toBe(ACTUAL);
  });

  test('si el corte había guardado el nombre, la lista se pone al día y «Reintentar» cierra sin mandar nada', async () => {
    const user = userEvent.setup();
    const pedidos = [];
    server.use(
      http.patch('/api/habilidades/:id', async ({ request, params }) => {
        const { titulo } = await request.clone().json();
        pedidos.push(titulo);
        // Se guarda, pero la respuesta no llega
        db.habilidades.find((h) => h.id === params.id).titulo = titulo;
        return HttpResponse.error();
      })
    );
    montar(URL);

    await escribirYConfirmar(user, 'Web accesible');
    const aviso = await screen.findByRole('alert', { name: FRASES.CORTE_AL_ENVIAR });
    await waitFor(() => expect(dialogo()).toBeNull());
    // La lista se volvió a pedir y ya trae el nombre nuevo
    await waitFor(() => expect(titulos()).toContain('Web accesible'));
    expect(titulos()).not.toContain(ACTUAL);

    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    await waitFor(() =>
      expect(screen.getAllByText('El nombre ya es «Web accesible».').length).toBeGreaterThan(0)
    );
    expect(pedidos).toEqual(['Web accesible']);
    expect(screen.queryByRole('textbox', { name: /Nombre nuevo/ })).toBeNull();
    await waitFor(() => expect(editar('Web accesible')).toHaveFocus());
  });

  test('«Cancelar» y Esc cierran sin pedir nada y el foco vuelve a «Editar el nombre» de esa habilidad', async () => {
    const user = userEvent.setup();
    const pedidos = vi.fn();
    server.use(http.patch('/api/habilidades/:id', () => pedidos()));
    montar(URL);

    await user.click(
      await screen.findByRole('button', { name: `Editar el nombre de «${ACTUAL}»` })
    );
    await user.type(campo(), ' digital');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('textbox', { name: /Nombre nuevo/ })).toBeNull();
    expect(editar()).toHaveFocus();

    await user.click(editar());
    // Al volver a abrir, el campo trae el nombre actual, no lo que se había escrito
    expect(campo()).toHaveValue(ACTUAL);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('textbox', { name: /Nombre nuevo/ })).toBeNull();
    expect(editar()).toHaveFocus();
    expect(pedidos).not.toHaveBeenCalled();
  });

  test('«Volver a revisar» en la confirmación no cambia nada y deja lo escrito', async () => {
    const user = userEvent.setup();
    montar(URL);

    await escribirYGuardar(user, 'Web accesible');
    await user.click(await screen.findByRole('button', { name: 'Volver a revisar' }));

    await waitFor(() => expect(dialogo()).toBeNull());
    expect(guardar()).toHaveFocus();
    expect(campo()).toHaveValue('Web accesible');
    expect(db.habilidades.find((h) => h.id === ID.habilidad.accesibilidad).titulo).toBe(ACTUAL);
  });

  test('con otro rol no hay «Editar el nombre» (la ruta ya es solo de administración: es defensa)', async () => {
    montar(URL, 'colectivo');
    await waitFor(() => expect(titulos()).toHaveLength(db.habilidades.length));

    expect(screen.queryByRole('button', { name: /Editar el nombre/ })).toBeNull();
  });
});

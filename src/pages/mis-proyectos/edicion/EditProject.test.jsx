import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../../components/Toast/ToastProvider.jsx';
import { FRASES, FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { ID, entrarComo, escenarios } from '../../../mocks';
import { db } from '../../../mocks/estado.js';
import { proyectoDTO } from '../../../mocks/serializadores.js';
import { server } from '../../../mocks/server.js';
import { renderConQuery } from '../../../test/conQuery.jsx';
import EditProject from './EditProject.jsx';
import entrada from './EditProject.catalogo.jsx';

// Integración de la edición de un proyecto (ficha bruno-mis-proyectos.md): la pantalla con los hooks de src/api y MSW
// con los fixtures de src/mocks. Edita el proyecto de turnos, que es del Comedor Alegre.

// Son recorridos con escritura: con la suite entera corriendo en paralelo el límite de 5 s no alcanza
vi.setConfig({ testTimeout: 30_000 });

const ID_PROYECTO = ID.proyecto.turnos;
const API = '/api/proyectos/:id';
const RUTA = `/mis-proyectos/${ID_PROYECTO}/editar`;
const DESDE = `/mis-proyectos/${ID_PROYECTO}/perfiles`;
const turnos = () => proyectoDTO(db.proyectos.find((p) => p.id === ID_PROYECTO));

beforeAll(() => {
  window.scrollTo = vi.fn();
});

afterEach(() => {
  window.sessionStorage.clear();
});

/** La pantalla con la sesión del colectivo `quien`. Con `desde`, la persona llegó desde otra sección. */
function montar({ quien = 'colectivo', desde = true } = {}) {
  const usuario = entrarComo(quien);
  const router = createMemoryRouter(
    [
      { path: '/mis-proyectos/:id/editar', element: <EditProject /> },
      { path: '/mis-proyectos/:id/postulaciones', element: <p>Postulaciones del proyecto</p> },
      { path: '/mis-proyectos/:id/perfiles', element: <p>Perfiles del proyecto</p> },
      { path: '/mis-proyectos', element: <p>Mis proyectos</p> },
      { path: '/proyectos/:id', element: <p>Página pública</p> },
    ],
    desde ? { initialEntries: [DESDE, RUTA], initialIndex: 1 } : { initialEntries: [RUTA] }
  );
  const vista = renderConQuery(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    { usuario }
  );
  return { router, usuario, ...vista };
}

/** Anota el cuerpo de cada PATCH y responde 200 con el proyecto ya cambiado, como el backend. */
function espiarGuardado() {
  const cuerpos = [];
  server.use(
    http.patch(API, async ({ request }) => {
      const cuerpo = await request.json();
      cuerpos.push(cuerpo);
      return HttpResponse.json({ ...turnos(), ...cuerpo });
    })
  );
  return cuerpos;
}

const campo = (nombre) => screen.getByRole('textbox', { name: nombre });
const boton = (nombre) => screen.getByRole('button', { name: nombre });
const guardar = () => boton('Guardar cambios');
const verElToast = async (texto) => expect(await screen.findAllByText(texto)).not.toHaveLength(0);
const cargado = () =>
  screen.findByRole('heading', { level: 1, name: `Editar «${turnos().titulo}»` });

describe('Edición de un proyecto: con datos', () => {
  test('muestra los cuatro datos del proyecto, la nota hacia Perfiles y búsquedas y los botones', async () => {
    montar();

    expect(await cargado()).toBeInTheDocument();
    expect(document.title).toBe('Editar proyecto · Código a Voluntad');
    expect(campo(/^Título/)).toHaveValue(turnos().titulo);
    expect(campo(/^Descripción/)).toHaveValue(turnos().descripcion);
    expect(campo(/^Enlace al código fuente/)).toHaveValue(turnos().enlaceCodigoFuente);
    expect(screen.getByRole('link', { name: 'Perfiles y búsquedas' })).toHaveAttribute(
      'href',
      DESDE
    );
    expect(
      screen.getByText(/Los perfiles, el cupo y la búsqueda se cambian en/)
    ).toBeInTheDocument();
    expect(boton('Cancelar')).toBeInTheDocument();
  });

  test('sin cambios, «Guardar cambios» queda deshabilitado y lo explica', async () => {
    montar();
    await cargado();

    expect(guardar()).toHaveAttribute('aria-disabled', 'true');
    expect(guardar()).toHaveAccessibleDescription('No hay cambios para guardar.');
  });

  test('sin cambios, tocar «Guardar cambios» no manda nada', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await cargado();

    await user.click(guardar());

    expect(cuerpos).toHaveLength(0);
    expect(screen.getByText('No hay cambios para guardar.')).toBeInTheDocument();
  });

  test('al cambiar algo, «Guardar cambios» se habilita y la nota desaparece', async () => {
    const user = userEvent.setup();
    montar();
    await cargado();

    await user.type(campo(/^Título/), ' nuevo');

    expect(guardar()).not.toHaveAttribute('aria-disabled');
    expect(screen.queryByText('No hay cambios para guardar.')).not.toBeInTheDocument();
  });

  test('volver a escribir lo que había deja otra vez sin cambios', async () => {
    const user = userEvent.setup();
    montar();
    await cargado();

    await user.type(campo(/^Título/), 'x');
    expect(guardar()).not.toHaveAttribute('aria-disabled');
    await user.type(campo(/^Título/), '{backspace}');

    expect(guardar()).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('Edición de un proyecto: guardar', () => {
  test('manda solo lo que cambió, avisa con un toast y vuelve a la sección de donde vino', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    const { router } = montar();
    await cargado();

    await user.clear(campo(/^Título/));
    await user.type(campo(/^Título/), 'Agenda del comedor');
    await user.click(guardar());

    await waitFor(() => expect(router.state.location.pathname).toBe(DESDE));
    expect(cuerpos).toEqual([{ titulo: 'Agenda del comedor' }]);
    await verElToast('Guardaste los cambios de «Agenda del comedor».');
  });

  test('entrando directo por la URL, vuelve a Postulaciones', async () => {
    const user = userEvent.setup();
    espiarGuardado();
    const { router } = montar({ desde: false });
    await cargado();

    await user.type(campo(/^Título/), '!');
    await user.click(guardar());

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/mis-proyectos/${ID_PROYECTO}/postulaciones`)
    );
  });

  test('un enlace que se vacía se borra: se manda null', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await cargado();

    await user.clear(campo(/^Enlace al código fuente/));
    await user.click(guardar());

    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0]).toEqual({ enlaceCodigoFuente: null });
  });

  test('un enlace nuevo se manda sin los espacios de los costados', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await cargado();

    await user.type(campo(/^Enlace al sistema/), '  https://turnos.example.org  ');
    await user.click(guardar());

    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0]).toEqual({ enlaceSistema: 'https://turnos.example.org' });
  });

  test('con la API real de los mocks, el cambio queda guardado', async () => {
    const user = userEvent.setup();
    const { router } = montar();
    await cargado();

    await user.clear(campo(/^Título/));
    await user.type(campo(/^Título/), 'Turnos del comedor, versión 2');
    await user.click(guardar());

    await waitFor(() => expect(router.state.location.pathname).toBe(DESDE));
    expect(db.proyectos.find((p) => p.id === ID_PROYECTO).titulo).toBe(
      'Turnos del comedor, versión 2'
    );
  });
});

describe('Edición de un proyecto: validación', () => {
  test('con dos errores, el resumen los cuenta y no se manda nada', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await cargado();

    await user.clear(campo(/^Título/));
    await user.type(campo(/^Enlace al sistema/), 'turnos.example.org');
    await user.click(guardar());

    const resumen = await screen.findByRole('group', { name: 'Revisá 2 campos antes de guardar.' });
    expect(within(resumen).getByText('Escribí un título para el proyecto.')).toBeInTheDocument();
    expect(
      within(resumen).getByText('Revisá el enlace: tiene que empezar con https:// o http://.')
    ).toBeInTheDocument();
    expect(cuerpos).toHaveLength(0);
  });

  test('con un solo error no hay resumen: el foco va directo al campo', async () => {
    const user = userEvent.setup();
    montar();
    await cargado();

    await user.clear(campo(/^Descripción/));
    await user.click(guardar());

    await waitFor(() => expect(campo(/^Descripción/)).toHaveFocus());
    expect(screen.queryByRole('group', { name: /Revisá \d+ campos/ })).not.toBeInTheDocument();
    expect(
      screen.getByText('Contá en pocas líneas qué necesita el colectivo.')
    ).toBeInTheDocument();
  });
});

describe('Edición de un proyecto: cancelar', () => {
  test('sin cambios, «Cancelar» vuelve sin preguntar', async () => {
    const user = userEvent.setup();
    const { router } = montar();
    await cargado();

    await user.click(boton('Cancelar'));

    expect(router.state.location.pathname).toBe(DESDE);
  });

  test('con cambios pregunta «¿Descartar los cambios?» y «Seguir editando» se queda', async () => {
    const user = userEvent.setup();
    const { router } = montar();
    await cargado();
    await user.type(campo(/^Título/), '!');

    await user.click(boton('Cancelar'));
    const dialogo = await screen.findByRole('dialog', { name: '¿Descartar los cambios?' });
    await user.click(within(dialogo).getByRole('button', { name: 'Seguir editando' }));

    expect(router.state.location.pathname).toBe(RUTA);
    expect(campo(/^Título/)).toHaveValue(`${turnos().titulo}!`);
  });

  test('«Descartar los cambios» vuelve sin guardar nada', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    const { router } = montar();
    await cargado();
    await user.type(campo(/^Título/), '!');

    await user.click(boton('Cancelar'));
    const dialogo = await screen.findByRole('dialog', { name: '¿Descartar los cambios?' });
    await user.click(within(dialogo).getByRole('button', { name: 'Descartar los cambios' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(DESDE));
    expect(cuerpos).toHaveLength(0);
  });
});

describe('Edición de un proyecto: la carga', () => {
  test('cargando: el esqueleto, con el título a la vista', async () => {
    server.use(escenarios.cargando(API));
    montar();

    expect(screen.getByRole('heading', { level: 1, name: 'Editar proyecto' })).toBeInTheDocument();
    expect(await screen.findByText('Cargando el proyecto…')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /^Título/ })).not.toBeInTheDocument();
  });

  test('un proyecto que no existe reemplaza la pantalla con un camino de vuelta', async () => {
    server.use(escenarios.noEncontrado(API));
    montar();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos este proyecto' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a Mis proyectos' })).toHaveAttribute(
      'href',
      '/mis-proyectos'
    );
  });

  test('un proyecto de otro colectivo no se puede editar', async () => {
    montar({ quien: 'otroColectivo' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Este proyecto es de otro colectivo' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /^Título/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a Mis proyectos' })).toBeInTheDocument();
  });

  test('un proyecto finalizado no tiene formulario: lo dice y lleva a la página pública', async () => {
    const usuario = entrarComo('colectivo');
    server.use(
      http.get(API, () =>
        HttpResponse.json({ ...turnos(), colectivoId: usuario.colectivoId, estado: 'FINALIZADO' })
      )
    );
    montar();

    expect(
      await screen.findByText('Este proyecto está finalizado. Ya no se puede editar.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver la página pública' })).toHaveAttribute(
      'href',
      `/proyectos/${ID_PROYECTO}`
    );
  });

  test('un error de red al cargar dice la frase de la red y «Reintentar» vuelve a pedir', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed(API));
    montar();

    expect(await screen.findByText(FRASES.RED)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /^Título/ })).not.toBeInTheDocument();

    server.resetHandlers();
    entrarComo('colectivo');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await cargado()).toBeInTheDocument();
  });
});

describe('Edición de un proyecto: errores al guardar', () => {
  async function conCambioListoParaGuardar(user, opciones) {
    const vista = montar(opciones);
    await cargado();
    await user.type(campo(/^Título/), ' nuevo');
    return vista;
  }

  test('un 409 de proyecto cambiado trae su frase y «Volver a cargar», que descarta lo escrito', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCodigo(API, 'PROYECTO_MODIFICADO', { metodo: 'patch' }));
    await conCambioListoParaGuardar(user);

    await user.click(guardar());

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText(FRASES_POR_CODIGO.PROYECTO_MODIFICADO)).toBeInTheDocument();
    await user.click(within(aviso).getByRole('button', { name: 'Volver a cargar' }));

    await waitFor(() => expect(campo(/^Título/)).toHaveValue(turnos().titulo));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('un 409 de proyecto finalizado dice que ya no se puede cambiar', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCodigo(API, 'PROYECTO_FINALIZADO', { metodo: 'patch' }));
    await conCambioListoParaGuardar(user);

    await user.click(guardar());

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText(FRASES_POR_CODIGO.PROYECTO_FINALIZADO)).toBeInTheDocument();
    expect(within(aviso).getByRole('button', { name: 'Volver a cargar' })).toBeInTheDocument();
  });

  test('un corte al enviar no afirma que se guardó y lo escrito sigue', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed(API, { metodo: 'patch' }));
    await conCambioListoParaGuardar(user);

    await user.click(guardar());

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText(FRASES.CORTE_AL_ENVIAR)).toBeInTheDocument();
    expect(within(aviso).getByText('Lo que escribiste sigue acá.')).toBeInTheDocument();
    expect(campo(/^Título/)).toHaveValue(`${turnos().titulo} nuevo`);
  });

  test('un error del servidor deja «Reintentar», que vuelve a guardar lo mismo', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDelServidor(API, { metodo: 'patch' }));
    const { router } = await conCambioListoParaGuardar(user);
    await user.click(guardar());
    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos guardar los cambios')).toBeInTheDocument();
    expect(within(aviso).getByText(FRASES.INESPERADO)).toBeInTheDocument();
    expect(within(aviso).getByText('Lo que escribiste sigue acá.')).toBeInTheDocument();

    server.resetHandlers();
    entrarComo('colectivo');
    const cuerpos = espiarGuardado();
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(DESDE));
    expect(cuerpos).toEqual([{ titulo: `${turnos().titulo} nuevo` }]);
  });

  test('un 400 con campos los marca junto a cada campo, con la frase del formulario', async () => {
    const user = userEvent.setup();
    server.use(
      http.patch(API, () =>
        HttpResponse.json(
          {
            status: 'fail',
            codigo: 'DATOS_INVALIDOS',
            message: 'Datos inválidos',
            errores: [{ campo: 'enlaceSistema', mensaje: 'Debe ser una URL válida' }],
          },
          { status: 400 }
        )
      )
    );
    await conCambioListoParaGuardar(user);

    await user.click(guardar());

    expect(
      await screen.findByText('Revisá el enlace: tiene que empezar con https:// o http://.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Debe ser una URL válida')).not.toBeInTheDocument();
    await waitFor(() => expect(campo(/^Enlace al sistema/)).toHaveFocus());
  });

  test('un 403 al guardar dice que no tiene permiso', async () => {
    const user = userEvent.setup();
    server.use(escenarios.sinPermiso(API, { metodo: 'patch' }));
    await conCambioListoParaGuardar(user);

    await user.click(guardar());

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText(FRASES.SIN_PERMISO)).toBeInTheDocument();
  });
});

describe('vista de estados en /catalogo', () => {
  // Lo que tiene que verse en cada variante. Todas juntas en la misma página, como en /catalogo, dentro del router
  // de la app: cada una con su URL y su caché, sin pedir nada a la red.
  const ESPERADO = {
    'Con datos': 'No hay cambios para guardar.',
    'Con cambios sin guardar': 'Guardar cambios',
    'Con errores': 'Revisá 2 campos antes de guardar.',
    Cargando: 'Editar proyecto',
    'Proyecto finalizado': 'Este proyecto está finalizado. Ya no se puede editar.',
    'No existe (404)': 'No encontramos este proyecto',
    'Proyecto de otro colectivo': 'Este proyecto es de otro colectivo',
    'Error de red al cargar': FRASES.RED,
    'Proyecto cambiado (409)': FRASES_POR_CODIGO.PROYECTO_MODIFICADO,
    'Proyecto finalizado al guardar (409)': FRASES_POR_CODIGO.PROYECTO_FINALIZADO,
    'Corte al enviar': FRASES.CORTE_AL_ENVIAR,
    'Error del servidor al guardar': 'No pudimos guardar los cambios',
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
      { initialEntries: ['/catalogo/edit-project'] }
    );
    render(<RouterProvider router={catalogo} />);

    for (const [nombre, texto] of Object.entries(ESPERADO)) {
      const seccion = screen.getByRole('region', { name: nombre });
      expect(await within(seccion).findAllByText(texto)).not.toHaveLength(0);
    }
    expect(catalogo.state.location.pathname).toBe('/catalogo/edit-project');
    expect(catalogo.state.location.search).toBe('');
    // Convención común (enMuestra.js): cada muestra baja dos niveles, así que empieza en <h3>
    expect(screen.queryAllByRole('heading', { level: 1 })).toHaveLength(0);
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
    // Las muestras no piden nada a la red y no le roban el foco a la página
    expect(pedidos).toEqual([]);
    expect(document.body).toHaveFocus();
    server.events.removeListener('request:start', anotar);
  });
});

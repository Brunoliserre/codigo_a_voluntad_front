import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../../components/Toast/ToastProvider.jsx';
import { FRASES, FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { ID, entrarComo, escenarios } from '../../../mocks';
import { db } from '../../../mocks/estado.js';
import { proyectoDTO } from '../../../mocks/serializadores.js';
import { server } from '../../../mocks/server.js';
import { renderConQuery } from '../../../test/conQuery.jsx';
import PerfilesYBusquedas from './PerfilesYBusquedas.jsx';
import entrada from './PerfilesYBusquedas.catalogo.jsx';

// Integración de Perfiles y búsquedas (ficha bruno-perfiles-y-cupo.md): la pantalla con los hooks de src/api y MSW con
// los fixtures de src/mocks. Trabaja con el proyecto de turnos, del Comedor Alegre, que trae tres perfiles:
//   - «Desarrollo de la interfaz de reserva con React»: cupo 2, una persona aceptada
//   - «API de turnos y de padrón de familias»: cupo 1, una persona aceptada (cupo completo)
//   - «Diseño de la experiencia de reserva»: sin cupo, una participación finalizada
// Los tres tienen colaboraciones, así que ninguno se puede quitar: para probar «Quitar» se agrega uno nuevo.

// Son recorridos con escritura: con la suite entera corriendo en paralelo el límite de 5 s no alcanza
vi.setConfig({ testTimeout: 30_000 });

const ID_PROYECTO = ID.proyecto.turnos;
const RUTA = `/mis-proyectos/${ID_PROYECTO}/perfiles`;
const API = '/api/proyectos/:id';
const API_PERFIL = '/api/proyectos/:id/perfiles/:perfilId';
const API_PERFILES = '/api/proyectos/:id/perfiles';

const FRONTEND = 'Desarrollo de la interfaz de reserva con React';
const BACKEND = 'API de turnos y de padrón de familias';
const DISENO = 'Diseño de la experiencia de reserva';
const HABILIDAD = 'Desarrollo backend con Node';

const turnos = () => proyectoDTO(db.proyectos.find((p) => p.id === ID_PROYECTO));

beforeAll(() => {
  window.scrollTo = vi.fn();
});

function montar({ quien = 'colectivo', ...props } = {}) {
  const usuario = entrarComo(quien);
  const router = createMemoryRouter(
    [
      { path: '/mis-proyectos/:id/perfiles', element: <PerfilesYBusquedas {...props} /> },
      { path: '/mis-proyectos', element: <p>Mis proyectos</p> },
    ],
    { initialEntries: [RUTA] }
  );
  const vista = renderConQuery(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    { usuario }
  );
  return { router, usuario, ...vista };
}

/** Anota el cuerpo de cada escritura (PATCH del proyecto, POST, PATCH y DELETE de un perfil) y responde como el backend. */
function espiarEscrituras() {
  const escrituras = [];
  const anotar = async ({ request }) => {
    const texto = await request.clone().text();
    escrituras.push({
      metodo: request.method,
      ruta: new URL(request.url).pathname,
      cuerpo: texto ? JSON.parse(texto) : null,
    });
  };
  server.use(
    http.patch(API, anotar),
    http.post(API_PERFILES, anotar),
    http.patch(API_PERFIL, anotar),
    http.delete(API_PERFIL, anotar)
  );
  return escrituras;
}

const boton = (nombre) => screen.getByRole('button', { name: nombre });
const perfil = (nombre) => screen.getByRole('region', { name: nombre });
const verElToast = async (texto) => expect(await screen.findAllByText(texto)).not.toHaveLength(0);
// El <h1> también se ve mientras el proyecto carga: se espera al bloque «Perfiles», que solo existe con el proyecto cargado
const cargado = () => screen.findByRole('heading', { level: 2, name: 'Perfiles' });
const busqueda = (nombre) => within(perfil(nombre)).getByRole('region', { name: 'Búsqueda' });

/** Responde el detalle del proyecto con la búsqueda de ESE perfil cambiada, sin tocar los fixtures ni los otros perfiles. */
const conBusquedaDe = (perfilId, cambios) => {
  const dto = turnos();
  server.use(
    http.get(API, () =>
      HttpResponse.json({
        ...dto,
        perfiles: dto.perfiles.map((p) => (p.id === perfilId ? { ...p, ...cambios } : p)),
      })
    )
  );
};

/** Responde el detalle del proyecto con estos cambios, sin tocar los fixtures. */
const conProyecto = (cambios) =>
  server.use(http.get(API, () => HttpResponse.json({ ...turnos(), ...cambios })));

describe('Perfiles y búsquedas: con datos', () => {
  test('muestra la búsqueda de cada perfil y su cupo', async () => {
    montar();

    expect(await cargado()).toBeInTheDocument();
    expect(document.title).toBe('Perfiles y búsquedas · Código a Voluntad');
    for (const nombre of [FRONTEND, BACKEND, DISENO]) {
      expect(within(busqueda(nombre)).getByText('Búsqueda abierta')).toBeInTheDocument();
      expect(within(busqueda(nombre)).getByText('Sin fecha de cierre')).toBeInTheDocument();
    }

    expect(within(perfil(FRONTEND)).getByText('1 de 2 lugares ocupados')).toBeInTheDocument();
    expect(within(perfil(FRONTEND)).getByText(/· 1 libre/)).toBeInTheDocument();
    expect(within(perfil(BACKEND)).getByText('1 de 1 lugar ocupado')).toBeInTheDocument();
    expect(within(perfil(BACKEND)).getByText(/· cupo completo/)).toBeInTheDocument();
    expect(within(perfil(DISENO)).getByText('Sin límite de lugares')).toBeInTheDocument();
    expect(within(perfil(DISENO)).getByText(/0 personas en el equipo/)).toBeInTheDocument();
  });

  test('cada perfil muestra su dedicación, su modalidad y sus habilidades', async () => {
    montar();
    await cargado();

    const backend = perfil(BACKEND);
    expect(
      within(backend).getByText('4 horas por semana · Gratuita, Con incentivo')
    ).toBeInTheDocument();
    expect(within(backend).getByText('Habilidades requeridas')).toBeInTheDocument();
  });

  test('con el cupo completo explica cómo aceptar a alguien más', async () => {
    montar();
    await cargado();

    expect(
      within(perfil(BACKEND)).getByText(
        'Para aceptar a alguien más, ampliá el cupo o desasociá a alguien en Equipo y contactos.'
      )
    ).toBeInTheDocument();
    expect(
      within(perfil(FRONTEND)).queryByText(/Para aceptar a alguien más/)
    ).not.toBeInTheDocument();
  });

  test('cada perfil tiene sus dos botones, con su nombre', async () => {
    montar();
    await cargado();

    for (const nombre of [FRONTEND, BACKEND, DISENO]) {
      expect(boton(`Editar el perfil ${nombre}`)).toBeInTheDocument();
      expect(boton(`Quitar el perfil ${nombre}`)).toBeInTheDocument();
    }
    expect(boton('Agregar un perfil')).toBeInTheDocument();
  });

  test('«Quitar» queda deshabilitado en un perfil con colaboraciones y lo explica', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    montar();
    await cargado();

    const quitar = boton(`Quitar el perfil ${BACKEND}`);
    expect(quitar).toHaveAttribute('aria-disabled', 'true');
    expect(quitar).toHaveAccessibleDescription(
      'Este perfil ya recibió postulaciones: no se puede quitar.'
    );
    await user.click(quitar);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(escrituras).toHaveLength(0);
  });
});

describe('Perfiles y búsquedas: la búsqueda de cada perfil', () => {
  const ID_FRONTEND = ID.perfil.turnosFrontend;
  const RUTA_DEL_FRONTEND = `/api/proyectos/${ID_PROYECTO}/perfiles/${ID_FRONTEND}`;
  const CERRADA = { busquedaAbierta: false, aceptaPostulaciones: false };

  test('«Cerrar la búsqueda de …» cierra solo la de ese perfil: manda busquedaAbierta: false, avisa con un toast y los demás siguen buscando', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    montar();
    await cargado();

    await user.click(boton(`Cerrar la búsqueda de ${FRONTEND}`));

    await verElToast(
      `Cerraste la búsqueda de ${FRONTEND}. Ya no recibe postulaciones nuevas; las pendientes siguen esperando tu respuesta.`
    );
    expect(escrituras).toEqual([
      { metodo: 'PATCH', ruta: RUTA_DEL_FRONTEND, cuerpo: { busquedaAbierta: false } },
    ]);
    expect(await within(busqueda(FRONTEND)).findByText('Búsqueda cerrada')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: `Cerrar la búsqueda de ${FRONTEND}` })
    ).not.toBeInTheDocument();
    expect(boton(`Abrir la búsqueda de ${FRONTEND}`)).toBeInTheDocument();
    // Los otros perfiles no se tocan
    expect(within(busqueda(BACKEND)).getByText('Búsqueda abierta')).toBeInTheDocument();
    expect(within(busqueda(DISENO)).getByText('Búsqueda abierta')).toBeInTheDocument();
  });

  test('«Abrir la búsqueda de …» con fecha la manda al final del día, hora de Argentina', async () => {
    const user = userEvent.setup();
    conBusquedaDe(ID_FRONTEND, CERRADA);
    const escrituras = espiarEscrituras();
    montar();
    await cargado();

    fireEvent.change(within(busqueda(FRONTEND)).getByLabelText(/^Fecha de cierre/), {
      target: { value: '2099-12-31' },
    });
    await user.click(boton(`Abrir la búsqueda de ${FRONTEND}`));

    await verElToast(`Abriste la búsqueda de ${FRONTEND}. Ya recibe postulaciones.`);
    expect(escrituras).toEqual([
      {
        metodo: 'PATCH',
        ruta: RUTA_DEL_FRONTEND,
        cuerpo: { busquedaAbierta: true, busquedaHasta: '2099-12-31T23:59:59-03:00' },
      },
    ]);
  });

  test('«Abrir la búsqueda de …» sin fecha manda busquedaHasta: null explícito', async () => {
    const user = userEvent.setup();
    conBusquedaDe(ID_FRONTEND, CERRADA);
    const escrituras = espiarEscrituras();
    montar();
    await cargado();

    await user.click(boton(`Abrir la búsqueda de ${FRONTEND}`));

    await waitFor(() => expect(escrituras).toHaveLength(1));
    expect(escrituras[0].cuerpo).toEqual({ busquedaAbierta: true, busquedaHasta: null });
  });

  test('una fecha de cierre pasada no se manda y dice cómo arreglarla', async () => {
    const user = userEvent.setup();
    conBusquedaDe(ID_FRONTEND, CERRADA);
    const escrituras = espiarEscrituras();
    montar();
    await cargado();

    fireEvent.change(within(busqueda(FRONTEND)).getByLabelText(/^Fecha de cierre/), {
      target: { value: '2020-01-01' },
    });
    await user.click(boton(`Abrir la búsqueda de ${FRONTEND}`));

    expect(
      await screen.findByText('La fecha de cierre tiene que ser hoy o después.')
    ).toBeInTheDocument();
    expect(escrituras).toHaveLength(0);
  });

  test('con una fecha de cierre por delante dice hasta cuándo recibe postulaciones', async () => {
    conBusquedaDe(ID_FRONTEND, { busquedaHasta: '2099-12-31T23:59:59-03:00' });
    montar();
    await cargado();

    expect(
      within(busqueda(FRONTEND)).getByText('Recibe postulaciones hasta el 31 de diciembre de 2099')
    ).toBeInTheDocument();
    expect(within(busqueda(BACKEND)).getByText('Sin fecha de cierre')).toBeInTheDocument();
  });

  test('con la fecha de cierre ya pasada se ve cerrada, dice cuándo pasó y el campo arranca vacío', async () => {
    conBusquedaDe(ID_FRONTEND, {
      busquedaHasta: '2026-11-10T23:59:59-03:00',
      aceptaPostulaciones: false,
    });
    montar();
    await cargado();

    const bloque = busqueda(FRONTEND);
    expect(within(bloque).getByText('Búsqueda cerrada')).toBeInTheDocument();
    expect(
      within(bloque).getByText('La fecha de cierre pasó el 10 de noviembre de 2026')
    ).toBeInTheDocument();
    expect(within(bloque).getByLabelText(/^Fecha de cierre/)).toHaveValue('');
  });

  test('un 422 de fecha vencida al abrir dice su frase', async () => {
    const user = userEvent.setup();
    conBusquedaDe(ID_FRONTEND, CERRADA);
    server.use(escenarios.conCodigo(API_PERFIL, 'FECHA_DE_CIERRE_VENCIDA', { metodo: 'patch' }));
    montar();
    await cargado();

    await user.click(boton(`Abrir la búsqueda de ${FRONTEND}`));

    expect(
      await within(busqueda(FRONTEND)).findByText(FRASES_POR_CODIGO.FECHA_DE_CIERRE_VENCIDA)
    ).toBeInTheDocument();
  });

  test('un error del servidor al cerrar queda dentro del bloque del perfil y no cambia el estado', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDelServidor(API_PERFIL, { metodo: 'patch' }));
    montar();
    await cargado();

    await user.click(boton(`Cerrar la búsqueda de ${FRONTEND}`));

    const aviso = await within(busqueda(FRONTEND)).findByRole('alert');
    expect(within(aviso).getByText('No pudimos guardar el cambio.')).toBeInTheDocument();
    expect(within(busqueda(FRONTEND)).getByText('Búsqueda abierta')).toBeInTheDocument();
    expect(within(busqueda(BACKEND)).queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('Perfiles y búsquedas: editar un perfil y su cupo', () => {
  test('«Editar el perfil …» abre el formulario en el lugar con «Cupo» primero y el foco ahí', async () => {
    const user = userEvent.setup();
    montar();
    await cargado();

    await user.click(boton(`Editar el perfil ${DISENO}`));

    const formulario = await screen.findByRole('region', { name: `Editar el perfil ${DISENO}` });
    const campos = within(formulario).getAllByRole('spinbutton');
    expect(campos[0]).toHaveAccessibleName(/^Cupo/);
    await waitFor(() => expect(campos[0]).toHaveFocus());
    expect(within(formulario).getByRole('textbox', { name: /^Nombre del perfil/ })).toHaveValue(
      DISENO
    );
  });

  test('sin cambios, «Guardar cambios» queda deshabilitado y lo explica', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    montar();
    await cargado();
    await user.click(boton(`Editar el perfil ${DISENO}`));

    const guardar = await screen.findByRole('button', { name: 'Guardar cambios' });
    expect(guardar).toHaveAttribute('aria-disabled', 'true');
    expect(guardar).toHaveAccessibleDescription('No hay cambios para guardar.');
    await user.click(guardar);

    expect(escrituras).toHaveLength(0);
  });

  test('cambiar el cupo manda solo el cupo, avisa con un toast y el foco vuelve al botón de editar', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    montar();
    await cargado();
    await user.click(boton(`Editar el perfil ${DISENO}`));

    await user.type(await screen.findByRole('spinbutton', { name: /^Cupo/ }), '3');
    await user.click(boton('Guardar cambios'));

    await verElToast(`Guardaste los cambios del perfil ${DISENO}.`);
    expect(escrituras).toHaveLength(1);
    expect(escrituras[0]).toMatchObject({
      metodo: 'PATCH',
      ruta: `/api/proyectos/${ID_PROYECTO}/perfiles/${ID.perfil.turnosDiseno}`,
      cuerpo: { cupo: 3 },
    });
    await waitFor(() => expect(boton(`Editar el perfil ${DISENO}`)).toHaveFocus());
    expect(
      screen.queryByRole('region', { name: `Editar el perfil ${DISENO}` })
    ).not.toBeInTheDocument();
  });

  test('vaciar el cupo quita el límite: se manda null', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    montar();
    await cargado();
    await user.click(boton(`Editar el perfil ${FRONTEND}`));

    await user.clear(await screen.findByRole('spinbutton', { name: /^Cupo/ }));
    await user.click(boton('Guardar cambios'));

    await waitFor(() => expect(escrituras).toHaveLength(1));
    expect(escrituras[0].cuerpo).toEqual({ cupo: null });
  });

  test('un cupo menor que las personas ya aceptadas se avisa antes de enviar', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    const dto = turnos();
    const otra = { ...dto.colaboraciones.find((c) => c.perfilId === ID.perfil.turnosFrontend) };
    conProyecto({ colaboraciones: [...dto.colaboraciones, { ...otra, id: 'otra-aceptada' }] });
    montar();
    await cargado();
    await user.click(boton(`Editar el perfil ${FRONTEND}`));

    const cupo = await screen.findByRole('spinbutton', { name: /^Cupo/ });
    await user.clear(cupo);
    await user.type(cupo, '1');
    await user.click(boton('Guardar cambios'));

    expect(
      await screen.findByText(
        'El cupo no puede ser menor que las 2 personas que ya aceptaste en este perfil.'
      )
    ).toBeInTheDocument();
    expect(escrituras).toHaveLength(0);
  });

  test('«Cancelar» sin cambios cierra sin preguntar y devuelve el foco al botón de editar', async () => {
    const user = userEvent.setup();
    montar();
    await cargado();
    await user.click(boton(`Editar el perfil ${DISENO}`));

    await user.click(await screen.findByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(boton(`Editar el perfil ${DISENO}`)).toHaveFocus());
  });

  test('«Cancelar» con cambios pregunta «¿Descartar los cambios?»', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    montar();
    await cargado();
    await user.click(boton(`Editar el perfil ${DISENO}`));
    await user.type(await screen.findByRole('spinbutton', { name: /^Cupo/ }), '3');

    await user.click(boton('Cancelar'));
    const dialogo = await screen.findByRole('dialog', { name: '¿Descartar los cambios?' });
    await user.click(within(dialogo).getByRole('button', { name: 'Descartar los cambios' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: `Editar el perfil ${DISENO}` })
      ).not.toBeInTheDocument()
    );
    expect(escrituras).toHaveLength(0);
  });

  test('hay un formulario abierto a la vez: abrir otro cierra el anterior', async () => {
    const user = userEvent.setup();
    montar();
    await cargado();
    await user.click(boton(`Editar el perfil ${DISENO}`));
    await screen.findByRole('region', { name: `Editar el perfil ${DISENO}` });

    await user.click(boton(`Editar el perfil ${FRONTEND}`));

    expect(
      await screen.findByRole('region', { name: `Editar el perfil ${FRONTEND}` })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: `Editar el perfil ${DISENO}` })
    ).not.toBeInTheDocument();
  });
});

describe('Perfiles y búsquedas: agregar un perfil', () => {
  async function completarPerfil(user) {
    await user.type(screen.getByRole('textbox', { name: /^Nombre del perfil/ }), 'Testing');
    await user.type(screen.getByRole('spinbutton', { name: /^Dedicación/ }), '3');
    const modalidad = screen.getByRole('group', { name: 'Modalidad' });
    await user.click(within(modalidad).getByRole('checkbox', { name: 'Gratuita' }));
    const requeridas = screen.getByRole('group', { name: 'Habilidades requeridas' });
    await user.click(await within(requeridas).findByRole('checkbox', { name: HABILIDAD }));
  }

  test('«Agregar un perfil» abre el formulario al final con el foco en «Nombre del perfil» y el cupo último', async () => {
    const user = userEvent.setup();
    montar();
    await cargado();

    await user.click(boton('Agregar un perfil'));

    const formulario = await screen.findByRole('region', { name: 'Agregar un perfil' });
    const nombre = within(formulario).getByRole('textbox', { name: /^Nombre del perfil/ });
    await waitFor(() => expect(nombre).toHaveFocus());
    const campos = within(formulario).getAllByRole('spinbutton');
    expect(campos.at(-1)).toHaveAccessibleName(/^Cupo/);
  });

  test('agrega el perfil: manda el cuerpo del alta, avisa con un toast, lo suma a la lista y devuelve el foco al botón', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    montar();
    await cargado();
    await user.click(boton('Agregar un perfil'));
    await completarPerfil(user);
    await user.type(screen.getByRole('spinbutton', { name: /^Cupo/ }), '2');

    await user.click(boton('Agregar perfil'));

    await verElToast('Agregaste el perfil Testing.');
    expect(escrituras).toHaveLength(1);
    expect(escrituras[0]).toMatchObject({
      metodo: 'POST',
      ruta: `/api/proyectos/${ID_PROYECTO}/perfiles`,
      cuerpo: {
        descripcion: 'Testing',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 3 },
        modalidades: ['GRATUITA'],
        cupo: 2,
      },
    });
    expect(
      await screen.findByRole('region', { name: 'Testing' }, { timeout: 5000 })
    ).toBeInTheDocument();
    await waitFor(() => expect(boton('Agregar un perfil')).toHaveFocus());
  });

  test('con el formulario vacío no manda nada y marca cada campo con su frase', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    montar();
    await cargado();
    await user.click(boton('Agregar un perfil'));

    await user.click(boton('Agregar perfil'));

    expect(await screen.findByText('Escribí el nombre del perfil.')).toBeInTheDocument();
    expect(screen.getByText('Indicá cuántas horas, con un número mayor a 0.')).toBeInTheDocument();
    expect(screen.getByText('Elegí al menos una modalidad.')).toBeInTheDocument();
    expect(screen.getByText('Elegí al menos una habilidad requerida.')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: /^Nombre del perfil/ })).toHaveFocus()
    );
    expect(escrituras).toHaveLength(0);
  });

  test('un perfil nuevo se puede quitar: pregunta, quita y avisa', async () => {
    const user = userEvent.setup();
    const escrituras = espiarEscrituras();
    montar();
    await cargado();
    await user.click(boton('Agregar un perfil'));
    await completarPerfil(user);
    await user.click(boton('Agregar perfil'));
    await screen.findByRole('region', { name: 'Testing' }, { timeout: 5000 });
    await waitFor(() =>
      expect(boton('Quitar el perfil Testing')).not.toHaveAttribute('aria-disabled')
    );

    await user.click(boton('Quitar el perfil Testing'));
    const dialogo = await screen.findByRole('dialog', { name: '¿Quitar el perfil Testing?' });
    expect(
      within(dialogo).getByText('Deja de aparecer en la página del proyecto. No se puede deshacer.')
    ).toBeInTheDocument();
    await user.click(within(dialogo).getByRole('button', { name: 'Quitar el perfil' }));

    await verElToast('Quitaste el perfil Testing.');
    expect(escrituras.at(-1).metodo).toBe('DELETE');
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Testing' })).not.toBeInTheDocument()
    );
  });

  test('si el backend rechaza quitar un perfil, el error queda dentro del diálogo', async () => {
    const user = userEvent.setup();
    montar();
    await cargado();
    await user.click(boton('Agregar un perfil'));
    await completarPerfil(user);
    await user.click(boton('Agregar perfil'));
    await screen.findByRole('region', { name: 'Testing' }, { timeout: 5000 });
    server.use(escenarios.conCodigo(API_PERFIL, 'PERFIL_CON_COLABORACIONES', { metodo: 'delete' }));

    await user.click(await screen.findByRole('button', { name: 'Quitar el perfil Testing' }));
    const dialogo = await screen.findByRole('dialog', { name: '¿Quitar el perfil Testing?' });
    await user.click(within(dialogo).getByRole('button', { name: 'Quitar el perfil' }));

    expect(
      await within(dialogo).findByText(FRASES_POR_CODIGO.PERFIL_CON_COLABORACIONES)
    ).toBeInTheDocument();
    // Con el diálogo abierto, el resto de la página queda oculto para los lectores de pantalla: el perfil sigue ahí
    expect(screen.getByRole('region', { name: 'Testing', hidden: true })).toBeInTheDocument();
  });
});

describe('Perfiles y búsquedas: errores al guardar un perfil', () => {
  async function conUnCupoParaGuardar(user) {
    montar();
    await cargado();
    await user.click(boton(`Editar el perfil ${DISENO}`));
    await user.type(await screen.findByRole('spinbutton', { name: /^Cupo/ }), '3');
  }

  test('un 409 de cupo menor que los aceptados dice su frase y cómo bajarlo', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCodigo(API_PERFIL, 'CUPO_MENOR_QUE_ACEPTADAS', { metodo: 'patch' }));
    await conUnCupoParaGuardar(user);

    await user.click(boton('Guardar cambios'));

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText(FRASES_POR_CODIGO.CUPO_MENOR_QUE_ACEPTADAS)).toBeInTheDocument();
    expect(
      within(aviso).getByText('Para bajarlo, primero desasociá a alguien en Equipo y contactos.')
    ).toBeInTheDocument();
  });

  test('un perfil que ya no existe (404) dice que no existe y «Volver a cargar» lo trae como quedó', async () => {
    const user = userEvent.setup();
    server.use(escenarios.noEncontrado(API_PERFIL, { metodo: 'patch' }));
    await conUnCupoParaGuardar(user);
    await user.click(boton('Guardar cambios'));
    const aviso = await screen.findByRole('alert');
    expect(
      within(aviso).getByText('Este perfil ya no existe. Volvé a cargar la página.')
    ).toBeInTheDocument();

    server.resetHandlers();
    entrarComo('colectivo');
    await user.click(within(aviso).getByRole('button', { name: 'Volver a cargar' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: `Editar el perfil ${DISENO}` })
      ).not.toBeInTheDocument()
    );
    expect(perfil(DISENO)).toBeInTheDocument();
  });

  test('un corte al enviar no afirma que se guardó y lo escrito sigue', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed(API_PERFIL, { metodo: 'patch' }));
    await conUnCupoParaGuardar(user);

    await user.click(boton('Guardar cambios'));

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText(FRASES.CORTE_AL_ENVIAR)).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: /^Cupo/ })).toHaveValue(3);
  });

  test('un error del servidor deja «Reintentar», que vuelve a guardar lo mismo', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDelServidor(API_PERFIL, { metodo: 'patch' }));
    await conUnCupoParaGuardar(user);
    await user.click(boton('Guardar cambios'));
    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos guardar el cambio.')).toBeInTheDocument();

    server.resetHandlers();
    entrarComo('colectivo');
    const escrituras = espiarEscrituras();
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    await verElToast(`Guardaste los cambios del perfil ${DISENO}.`);
    expect(escrituras.at(-1).cuerpo).toEqual({ cupo: 3 });
  });
});

describe('Perfiles y búsquedas: el proyecto', () => {
  test('un proyecto finalizado queda de solo lectura, sin botones de cambio', async () => {
    const usuario = entrarComo('colectivo');
    conProyecto({
      colectivoId: usuario.colectivoId,
      estado: 'FINALIZADO',
      aceptaPostulaciones: false,
    });
    montar();

    expect(
      await screen.findByText('Este proyecto está finalizado. Sus perfiles quedan como estaban.')
    ).toBeInTheDocument();
    expect(perfil(FRONTEND)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Editar el perfil/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Quitar el perfil/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Agregar un perfil' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar la búsqueda' })).not.toBeInTheDocument();
  });

  test('un proyecto de otro colectivo no se puede cambiar', async () => {
    montar({ quien: 'otroColectivo' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Este proyecto es de otro colectivo' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Editar el perfil/ })).not.toBeInTheDocument();
  });

  test('cargando: el esqueleto, con el título a la vista', async () => {
    server.use(escenarios.cargando(API));
    montar();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Perfiles y búsquedas' })
    ).toBeInTheDocument();
    expect(await screen.findByText('Cargando el proyecto…')).toBeInTheDocument();
  });

  test('un proyecto que no existe reemplaza la pantalla con un camino de vuelta', async () => {
    server.use(escenarios.noEncontrado(API));
    montar();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos este proyecto' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a Mis proyectos' })).toBeInTheDocument();
  });
});

describe('vista de estados en /catalogo', () => {
  // Lo que tiene que verse en cada variante. Todas juntas en la misma página, como en /catalogo, dentro del router
  // de la app: cada una con su URL y su caché, sin pedir nada a la red.
  const ESPERADO = {
    'Con datos': 'Sin fecha de cierre',
    'Con fecha de cierre': 'Recibe postulaciones hasta el 31 de diciembre de 2099',
    'Búsqueda vencida': 'La fecha de cierre pasó el 10 de noviembre de 2026',
    'Búsqueda cerrada':
      'No recibe postulaciones nuevas. Las que ya llegaron siguen esperando tu respuesta.',
    'Editando el cupo de un perfil': `Editar el perfil ${DISENO}`,
    'Editando con un cupo menor que los aceptados':
      'El cupo no puede ser menor que las 2 personas que ya aceptaste en este perfil.',
    'Agregando un perfil': 'Agregar perfil',
    'Agregando con errores': 'Escribí el nombre del perfil.',
    'Error al guardar el perfil': 'No pudimos guardar el cambio.',
    'Cupo menor que los aceptados (409)': FRASES_POR_CODIGO.CUPO_MENOR_QUE_ACEPTADAS,
    'Error al cerrar la búsqueda': 'No pudimos guardar el cambio.',
    'Proyecto finalizado': 'Este proyecto está finalizado. Sus perfiles quedan como estaban.',
    Cargando: 'Perfiles y búsquedas',
    'No existe (404)': 'No encontramos este proyecto',
    'Proyecto de otro colectivo': 'Este proyecto es de otro colectivo',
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
      { initialEntries: ['/catalogo/perfiles-y-busquedas'] }
    );
    render(<RouterProvider router={catalogo} />);

    for (const [nombre, texto] of Object.entries(ESPERADO)) {
      const seccion = screen.getByRole('region', { name: nombre });
      expect(await within(seccion).findAllByText(texto)).not.toHaveLength(0);
    }
    expect(catalogo.state.location.pathname).toBe('/catalogo/perfiles-y-busquedas');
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

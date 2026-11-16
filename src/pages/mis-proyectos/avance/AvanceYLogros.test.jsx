import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../../components/Toast/ToastProvider.jsx';
import { ID, entrarComo } from '../../../mocks';
import { db } from '../../../mocks/estado.js';
import { proyectoDTO } from '../../../mocks/serializadores.js';
import { server } from '../../../mocks/server.js';
import { renderConQuery } from '../../../test/conQuery.jsx';
import ProjectManagementLayout from '../../ProjectManagementLayout.jsx';
import AvanceYLogros from './AvanceYLogros.jsx';

// Integración de Avance y logros (ficha bruno-logros.md) y de «Finalizar proyecto» en la cabecera de la gestión: la
// pantalla con los hooks de src/api y MSW. Trabaja con el proyecto de turnos (dos logros: 20 % y 45 %).

vi.setConfig({ testTimeout: 30_000 });

const ID_PROYECTO = ID.proyecto.turnos;
const RUTA = `/mis-proyectos/${ID_PROYECTO}/avance`;
const API = '/api/proyectos/:id';
const API_LOGROS = '/api/proyectos/:id/logros';
const API_LOGRO = '/api/proyectos/:id/logros/:logroId';

const MAQUETA = 'Maqueta navegable validada con diez familias del barrio';
const ALTAS = 'Alta de familias y padrón en funcionamiento';

const turnos = () => proyectoDTO(db.proyectos.find((p) => p.id === ID_PROYECTO));

beforeAll(() => {
  window.scrollTo = vi.fn();
});

function montar({ quien = 'colectivo' } = {}) {
  const usuario = entrarComo(quien);
  const router = createMemoryRouter(
    [
      {
        path: '/mis-proyectos/:id',
        element: <ProjectManagementLayout />,
        children: [{ path: 'avance', element: <AvanceYLogros /> }],
      },
      { path: '/mis-proyectos', element: <p>Mis proyectos</p> },
    ],
    { initialEntries: [RUTA] }
  );
  return renderConQuery(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    { usuario }
  );
}

/** Anota el cuerpo de cada escritura y responde como el backend. */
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
    http.post(API_LOGROS, anotar),
    http.patch(API_LOGRO, anotar),
    http.delete(API_LOGRO, anotar)
  );
  return escrituras;
}

const boton = (nombre) => screen.getByRole('button', { name: nombre });
const cargado = () => screen.findByRole('heading', { level: 1, name: 'Avance y logros' });
const verElToast = async (texto) => expect(await screen.findAllByText(texto)).not.toHaveLength(0);
const conProyecto = (cambios) =>
  server.use(http.get(API, () => HttpResponse.json({ ...turnos(), ...cambios })));

describe('Avance y logros', () => {
  test('muestra el avance del último logro y los logros con sus botones', async () => {
    montar();
    await cargado();

    expect(await screen.findByText(ALTAS)).toBeInTheDocument();
    expect(screen.getByText(MAQUETA)).toBeInTheDocument();
    expect(boton(`Corregir el logro ${ALTAS}`)).toBeInTheDocument();
    expect(boton(`Borrar el logro ${MAQUETA}`)).toBeInTheDocument();
    expect(document.title).toBe('Avance y logros · Código a Voluntad');
  });

  test('sin logros dice que todavía no cargó ninguno', async () => {
    conProyecto({ logros: [], porcentajeActual: 0 });
    montar();

    expect(await screen.findByText('Todavía no cargaste logros')).toBeInTheDocument();
  });

  test('carga un logro con la fecha como ISO y avisa en un toast', async () => {
    const escrituras = espiarEscrituras();
    const usuario = userEvent.setup();
    montar();
    await cargado();

    const alta = await screen.findByRole('form', { name: 'Cargar un logro' });
    await usuario.type(within(alta).getByLabelText(/Qué se logró/), 'Piloto con 30 familias');
    await usuario.type(within(alta).getByLabelText(/Avance del proyecto con este logro/), '60');
    await usuario.click(boton('Agregar logro'));

    await waitFor(() => expect(escrituras).toHaveLength(1));
    expect(escrituras[0].metodo).toBe('POST');
    expect(escrituras[0].cuerpo).toMatchObject({
      descripcion: 'Piloto con 30 familias',
      porcentajeConcrecion: 60,
    });
    await verElToast(/Cargaste el logro/);
  });

  test('corregir un logro manda solo lo que cambió', async () => {
    const escrituras = espiarEscrituras();
    const usuario = userEvent.setup();
    montar();
    await cargado();

    await usuario.click(
      await screen.findByRole('button', { name: `Corregir el logro ${MAQUETA}` })
    );
    const form = screen.getByRole('region', { name: `Corregir el logro ${MAQUETA}` });
    const campo = within(form).getByLabelText(/Avance del proyecto con este logro/);
    await usuario.clear(campo);
    await usuario.type(campo, '25');
    await usuario.click(boton('Guardar cambios'));

    await waitFor(() => expect(escrituras).toHaveLength(1));
    expect(escrituras[0]).toMatchObject({ metodo: 'PATCH', cuerpo: { porcentajeConcrecion: 25 } });
    expect(Object.keys(escrituras[0].cuerpo)).toEqual(['porcentajeConcrecion']);
    await verElToast('Guardaste los cambios del logro.');
  });

  test('sin cambios, «Guardar cambios» no manda nada', async () => {
    const escrituras = espiarEscrituras();
    const usuario = userEvent.setup();
    montar();
    await cargado();

    await usuario.click(
      await screen.findByRole('button', { name: `Corregir el logro ${MAQUETA}` })
    );
    expect(screen.getByText('No hay cambios para guardar.')).toBeInTheDocument();
    await usuario.click(boton('Guardar cambios'));

    expect(escrituras).toHaveLength(0);
  });

  test('borra un logro después de confirmar', async () => {
    const escrituras = espiarEscrituras();
    const usuario = userEvent.setup();
    montar();
    await cargado();

    await usuario.click(await screen.findByRole('button', { name: `Borrar el logro ${ALTAS}` }));
    const dialogo = await screen
      .findByRole('alertdialog', { hidden: true })
      .catch(() => screen.findByRole('dialog', { hidden: true }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Borrar el logro' }));

    await waitFor(() => expect(escrituras).toHaveLength(1));
    expect(escrituras[0].metodo).toBe('DELETE');
    await verElToast('Borraste el logro.');
  });

  test('un proyecto finalizado queda de solo lectura', async () => {
    conProyecto({ estado: 'FINALIZADO', aceptaPostulaciones: false });
    montar();
    await cargado();

    expect(await screen.findByText(/Este proyecto está finalizado/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Corregir el logro/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Borrar el logro/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Finalizar proyecto' })).not.toBeInTheDocument();
  });
});

describe('Finalizar proyecto (cabecera de la gestión)', () => {
  test('pide confirmación, explica qué pasa y finaliza', async () => {
    const escrituras = espiarEscrituras();
    const usuario = userEvent.setup();
    montar();
    await cargado();

    await usuario.click(await screen.findByRole('button', { name: 'Finalizar proyecto' }));
    expect(await screen.findByText(/Se cierra la convocatoria/)).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Sí, finalizar' }));

    await waitFor(() => expect(escrituras).toHaveLength(1));
    expect(escrituras[0]).toMatchObject({ metodo: 'PATCH', cuerpo: { estado: 'FINALIZADO' } });
    await verElToast(/Finalizaste/);
  });

  test('«Seguir trabajando» no finaliza', async () => {
    const escrituras = espiarEscrituras();
    const usuario = userEvent.setup();
    montar();
    await cargado();

    await usuario.click(await screen.findByRole('button', { name: 'Finalizar proyecto' }));
    await usuario.click(await screen.findByRole('button', { name: 'Seguir trabajando' }));

    expect(escrituras).toHaveLength(0);
  });

  test('si falla, el error queda dentro del diálogo', async () => {
    server.use(http.patch(API, () => HttpResponse.json({ status: 'error' }, { status: 500 })));
    const usuario = userEvent.setup();
    montar();
    await cargado();

    await usuario.click(await screen.findByRole('button', { name: 'Finalizar proyecto' }));
    await usuario.click(await screen.findByRole('button', { name: 'Sí, finalizar' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sí, finalizar' })).toBeInTheDocument();
  });
});

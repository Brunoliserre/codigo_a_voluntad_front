import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../components/Toast/ToastProvider.jsx';
import { FRASES } from '../../lib/errores.js';
import { ID, entrarComo, escenarios } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { colectivoDTO } from '../../mocks/serializadores.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import entrada from './MyOrganization.catalogo.jsx';
import MyOrganization from './MyOrganization.jsx';

// Integración de Mi organización (ficha tomas-mi-organizacion.md): la pantalla con los hooks de src/api y MSW con los
// fixtures de src/mocks. Edita el Comedor Alegre, de Liniers (Ciudad Autónoma de Buenos Aires).

vi.setConfig({ testTimeout: 30_000 });

const API = '/api/colectivos/:id';
const comedor = () => db.colectivos.find((c) => c.id === ID.colectivo.comedor);

beforeAll(() => {
  window.scrollTo = vi.fn();
});

afterEach(() => {
  window.sessionStorage.clear();
});

function montar() {
  const usuario = entrarComo('colectivo');
  const router = createMemoryRouter([{ path: '/organizacion', element: <MyOrganization /> }], {
    initialEntries: ['/organizacion'],
  });
  const vista = renderConQuery(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    { usuario }
  );
  return { usuario, ...vista };
}

/** Anota el cuerpo de cada PATCH y responde 200 con el colectivo, como el backend. */
function espiarGuardado() {
  const cuerpos = [];
  server.use(
    http.patch(API, async ({ request }) => {
      const cuerpo = await request.json();
      cuerpos.push(cuerpo);
      return HttpResponse.json({ ...colectivoDTO(comedor()), ...cuerpo });
    })
  );
  return cuerpos;
}

const campo = (nombre) => screen.getByLabelText(nombre);
const guardar = () => screen.getByRole('button', { name: 'Guardar cambios' });
const listo = async () => {
  await screen.findByLabelText(/^Nombre del colectivo/);
  // La localidad guardada se marca cuando llegan las localidades de su provincia
  await waitFor(() => expect(campo(/^Localidad/)).toHaveValue('0200101001'));
};

describe('Mi organización: con datos', () => {
  test('muestra el email de la cuenta, los datos públicos y la ubicación guardada', async () => {
    const { usuario } = montar();
    await listo();

    expect(screen.getByRole('heading', { level: 1, name: 'Mi organización' })).toBeInTheDocument();
    expect(screen.getByText(usuario.email)).toBeInTheDocument();
    expect(campo(/^Nombre del colectivo/)).toHaveValue('Comedor Alegre');
    expect(campo(/^Tipo de organización/)).toHaveValue('ASOCIACION_BARRIAL');
    expect(campo(/^Provincia/)).toHaveValue('02');
    expect(guardar()).toHaveAttribute('aria-disabled', 'true');
    expect(guardar()).toHaveAccessibleDescription('Todavía no cambiaste nada.');
  });
});

describe('Mi organización: guardar', () => {
  test('manda solo lo que cambió y el toast nombra al colectivo', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await listo();

    await user.clear(campo(/^Qué hace el colectivo/));
    await user.type(campo(/^Qué hace el colectivo/), 'Comedor y merendero.');
    await user.click(guardar());

    expect(await screen.findAllByText('Guardaste los cambios de Comedor Alegre.')).not.toHaveLength(
      0
    );
    expect(cuerpos).toEqual([{ descripcion: 'Comedor y merendero.' }]);
  });

  test('otra localidad manda su id', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await listo();

    await user.selectOptions(campo(/^Localidad/), '0200101002');
    await user.click(guardar());

    await waitFor(() => expect(cuerpos).toEqual([{ localidadId: '0200101002' }]));
  });

  test('la provincia sin elegir pasa el colectivo a alcance nacional (localidadId null)', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await listo();

    await user.selectOptions(campo(/^Provincia/), '');
    expect(campo(/^Localidad/)).toHaveValue('');
    await user.click(guardar());

    await waitFor(() => expect(cuerpos).toEqual([{ localidadId: null }]));
  });

  test('al elegir otra provincia, avisa al lector de pantalla cuando ya se puede elegir la localidad', async () => {
    const user = userEvent.setup();
    montar();
    await listo();

    // Al abrir, con la ubicación guardada, no hay nada que anunciar
    expect(screen.queryByText('Ya podés elegir la localidad.')).not.toBeInTheDocument();

    await user.selectOptions(campo(/^Provincia/), '14');

    expect(await screen.findByText('Ya podés elegir la localidad.')).toBeInTheDocument();
    expect(campo(/^Localidad/)).toBeEnabled();
  });

  test('una provincia sin localidad no se guarda y lo dice junto a Localidad', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await listo();

    await user.selectOptions(campo(/^Provincia/), '14');
    await user.click(guardar());

    expect(
      await screen.findByText(
        'Elegí la localidad, o dejá la provincia sin elegir si el colectivo trabaja en todo el país.'
      )
    ).toBeInTheDocument();
    expect(cuerpos).toEqual([]);
  });
});

describe('Mi organización: errores', () => {
  test('un error de red al cargar dice qué no se pudo cargar y ofrece reintentar', async () => {
    server.use(escenarios.errorDeRed(API));
    montar();

    expect(
      await screen.findByText('No pudimos cargar los datos del colectivo')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  test('un error del servidor al guardar deja «Reintentar» y los cambios siguen', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDelServidor(API, { metodo: 'patch' }));
    montar();
    await listo();

    await user.type(campo(/^Nombre del colectivo/), ' de Liniers');
    await user.click(guardar());

    const aviso = await screen.findByRole('group', { name: 'No pudimos guardar los cambios' });
    expect(within(aviso).getByText('Tus cambios siguen acá.')).toBeInTheDocument();
    expect(campo(/^Nombre del colectivo/)).toHaveValue('Comedor Alegre de Liniers');
  });
});

describe('vista de estados en /catalogo', () => {
  const ESPERADO = {
    'Con datos': 'Todavía no cambiaste nada.',
    'Con cambios sin guardar': 'Guardar cambios',
    'Con errores': 'Revisá estos datos antes de guardar',
    'Alcance nacional': 'Si no elegís una localidad, el colectivo figura con alcance nacional.',
    'Sin datos de Geo':
      'No pudimos cargar las localidades. El resto de los datos se puede guardar igual; la ubicación queda como estaba.',
    Cargando: 'Mi organización',
    'Error de red al cargar': 'No pudimos cargar los datos del colectivo',
    'Corte al guardar': FRASES.CORTE_AL_ENVIAR,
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
      { initialEntries: ['/catalogo/my-organization'] }
    );
    render(<RouterProvider router={catalogo} />);

    for (const [nombre, texto] of Object.entries(ESPERADO)) {
      const seccion = screen.getByRole('region', { name: nombre });
      expect(await within(seccion).findAllByText(texto)).not.toHaveLength(0);
    }
    expect(catalogo.state.location.pathname).toBe('/catalogo/my-organization');
    expect(screen.queryAllByRole('heading', { level: 1 })).toHaveLength(0);
    expect(pedidos).toEqual([]);
    expect(document.body).toHaveFocus();
    server.events.removeListener('request:start', anotar);
  });
});

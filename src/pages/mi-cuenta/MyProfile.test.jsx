import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../components/Toast/ToastProvider.jsx';
import { FRASES, FRASES_POR_CODIGO } from '../../lib/errores.js';
import { ID, entrarComo, escenarios } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { colaboradoraDTO, contactoDTO } from '../../mocks/serializadores.js';
import { server } from '../../mocks/server.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import entrada from './MyProfile.catalogo.jsx';
import MyProfile from './MyProfile.jsx';

// Integración de Mi perfil (ficha tomas-mi-perfil.md): la pantalla con los hooks de src/api y MSW con los fixtures de
// src/mocks. Edita el perfil de Ana.

vi.setConfig({ testTimeout: 30_000 });

const API = '/api/colaboradoras/:id';
const ana = () => db.colaboradoras.find((c) => c.id === ID.colaboradora.ana);

beforeAll(() => {
  window.scrollTo = vi.fn();
});

afterEach(() => {
  window.sessionStorage.clear();
});

function montar() {
  const usuario = entrarComo('colaboradora');
  const router = createMemoryRouter([{ path: '/perfil', element: <MyProfile /> }], {
    initialEntries: ['/perfil'],
  });
  const vista = renderConQuery(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    { usuario }
  );
  return { usuario, ...vista };
}

/** Anota el cuerpo de cada PATCH y responde 200 con el perfil ya cambiado, como el backend. */
function espiarGuardado() {
  const cuerpos = [];
  server.use(
    http.patch(API, async ({ request }) => {
      const cuerpo = await request.json();
      cuerpos.push(cuerpo);
      return HttpResponse.json({ ...colaboradoraDTO(ana()), ...cuerpo });
    })
  );
  return cuerpos;
}

const campo = (nombre) => screen.getByLabelText(nombre);
const guardar = () => screen.getByRole('button', { name: 'Guardar cambios' });
const listo = () => screen.findByLabelText(/^Alias/);

describe('Mi perfil: con datos', () => {
  test('muestra el email de la cuenta y lo guardado en cada campo, con los medios de contacto', async () => {
    const { usuario } = montar();

    expect(await listo()).toHaveValue('anadev');
    expect(screen.getByRole('heading', { level: 1, name: 'Mi perfil' })).toBeInTheDocument();
    expect(screen.getByText(usuario.email)).toBeInTheDocument();
    expect(campo(/^Email de contacto/)).toHaveValue('ana@mail.com');
    expect(campo(/^WhatsApp/)).toHaveValue('+54 9 11 5555-0101');
    expect(campo(/^Usuario de GitHub/)).toHaveValue('anadev');
    expect(await screen.findByLabelText('Desarrollo web con React')).toBeChecked();
  });

  test('sin cambios, «Guardar cambios» queda deshabilitado, lo explica y no manda nada', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await listo();

    expect(guardar()).toHaveAttribute('aria-disabled', 'true');
    expect(guardar()).toHaveAccessibleDescription('Todavía no cambiaste nada.');
    await user.click(guardar());
    expect(cuerpos).toEqual([]);
  });
});

describe('Mi perfil: guardar', () => {
  test('manda solo lo que cambió, avisa con un toast y queda sin cambios pendientes', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await listo();

    await user.clear(campo(/^Presentación/));
    await user.type(campo(/^Presentación/), 'Frontend y accesibilidad.');
    expect(guardar()).not.toHaveAttribute('aria-disabled');
    await user.click(guardar());

    expect(await screen.findAllByText('Guardaste los cambios de tu perfil.')).not.toHaveLength(0);
    expect(cuerpos).toEqual([{ presentacion: 'Frontend y accesibilidad.' }]);
    await waitFor(() => expect(guardar()).toHaveAttribute('aria-disabled', 'true'));
  });

  test('un texto que se vacía se borra (null) y un medio nuevo suma a la lista entera', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await listo();

    await user.clear(campo(/^Presentación/));
    await user.type(campo(/^Teléfono para SMS/), '11 2332-4212');
    await user.click(guardar());

    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0]).toEqual({
      presentacion: null,
      mediosDeContacto: [
        { tipo: 'EMAIL', valor: 'ana@mail.com' },
        { tipo: 'WHATSAPP', valor: '+54 9 11 5555-0101' },
        { tipo: 'SMS', valor: '11 2332-4212' },
      ],
    });
  });

  test('el medio preferido se cambia con su casilla: marcar WhatsApp desmarca el email', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await listo();
    const preferido = (medio) =>
      screen.getByRole('checkbox', { name: `Es mi medio preferido: ${medio}` });

    expect(preferido('email')).toBeChecked();
    expect(preferido('WhatsApp')).not.toBeChecked();
    expect(screen.queryByRole('combobox', { name: /Medio preferido/ })).not.toBeInTheDocument();

    await user.click(preferido('WhatsApp'));
    expect(preferido('email')).not.toBeChecked();
    await user.click(guardar());

    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0]).toEqual({ medioPreferido: 'WHATSAPP' });
  });

  test('con la API de los mocks, el cambio queda guardado', async () => {
    const user = userEvent.setup();
    montar();
    await listo();

    await user.clear(campo(/^Alias/));
    await user.type(campo(/^Alias/), 'ana_front');
    await user.click(guardar());

    expect(await screen.findAllByText('Guardaste los cambios de tu perfil.')).not.toHaveLength(0);
    expect(ana().nickname).toBe('ana_front');
  });
});

describe('Mi perfil: validación', () => {
  test('con un solo error no se manda nada y el foco va al campo', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    montar();
    await listo();

    await user.clear(campo(/^WhatsApp/));
    await user.type(campo(/^WhatsApp/), '11 abcd');
    await user.click(guardar());

    expect(
      await screen.findByText(
        'El número solo puede tener números, espacios, guiones, paréntesis y un + al principio.'
      )
    ).toBeInTheDocument();
    await waitFor(() => expect(campo(/^WhatsApp/)).toHaveFocus());
    expect(cuerpos).toEqual([]);
  });

  test('con dos errores, el resumen «antes de guardar» toma el foco', async () => {
    const user = userEvent.setup();
    montar();
    await listo();

    await user.clear(campo(/^Alias/));
    await user.type(campo(/^Usuario de GitHub/), '--');
    await user.click(guardar());

    const resumen = await screen.findByRole('group', {
      name: 'Revisá estos datos antes de guardar',
    });
    await waitFor(() => expect(resumen).toHaveFocus());
  });
});

describe('Mi perfil: medios repetidos', () => {
  test('un perfil con dos emails muestra el primero, avisa y guardar quita el de más', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarGuardado();
    const repetidos = {
      ...ana(),
      mediosDeContacto: [...ana().mediosDeContacto, { tipo: 'EMAIL', valor: 'otro@mail.com' }],
    };
    server.use(http.get(`${API}/contacto`, () => HttpResponse.json(contactoDTO(repetidos))));
    montar();
    await listo();

    expect(campo(/^Email de contacto/)).toHaveValue('ana@mail.com');
    expect(campo(/^Email de contacto/)).toHaveAccessibleDescription(
      'También tenías otro@mail.com; al guardar se quita.'
    );
    expect(guardar()).not.toHaveAttribute('aria-disabled');
    await user.click(guardar());

    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0]).toEqual({
      mediosDeContacto: [
        { tipo: 'EMAIL', valor: 'ana@mail.com' },
        { tipo: 'WHATSAPP', valor: '+54 9 11 5555-0101' },
      ],
    });
  });
});

describe('Mi perfil: errores', () => {
  test('un error de red al cargar dice «No pudimos cargar tu perfil» y ofrece reintentar', async () => {
    server.use(escenarios.errorDeRed(API));
    montar();

    expect(await screen.findByText('No pudimos cargar tu perfil')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  test('un corte al guardar no afirma nada y los cambios siguen', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed(API, { metodo: 'patch' }));
    montar();
    await listo();

    await user.type(campo(/^Nombre/), 'Ana');
    await user.click(guardar());

    const aviso = await screen.findByRole('group', { name: FRASES.CORTE_AL_ENVIAR });
    expect(within(aviso).getByText('Tus cambios siguen acá.')).toBeInTheDocument();
    expect(
      within(aviso).getByRole('button', { name: 'Volver a cargar el perfil' })
    ).toBeInTheDocument();
    expect(campo(/^Nombre/)).toHaveValue('Ana');
  });

  test('un 422 que se escapó muestra la frase de su código', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCodigo(API, 'SIN_IDENTIFICACION', { metodo: 'patch' }));
    montar();
    await listo();

    await user.type(campo(/^Nombre/), 'Ana');
    await user.click(guardar());

    expect(await screen.findByText(FRASES_POR_CODIGO.SIN_IDENTIFICACION)).toBeInTheDocument();
  });
});

describe('Mi perfil: borrador (D9)', () => {
  test('lo editado vuelve al montar de nuevo la pantalla, como después de una sesión vencida', async () => {
    const user = userEvent.setup();
    const primera = montar();
    await listo();
    await user.type(campo(/^Nombre/), 'Ana');
    primera.unmount();

    montar();
    expect(await screen.findByLabelText(/^Nombre/)).toHaveValue('Ana');
  });
});

describe('vista de estados en /catalogo', () => {
  const ESPERADO = {
    'Con datos': 'Todavía no cambiaste nada.',
    'Con cambios sin guardar': 'Guardar cambios',
    'Con errores': 'Revisá estos datos antes de guardar',
    'Medios repetidos': 'También tenías ana.trabajo@mail.com; al guardar se quita.',
    'Sin habilidades ni medios': 'Todavía no cargaste medios de contacto.',
    Cargando: 'Mi perfil',
    'Error de red al cargar': 'No pudimos cargar tu perfil',
    'Corte al guardar': FRASES.CORTE_AL_ENVIAR,
    'Error del servidor al guardar': 'No pudimos guardar los cambios',
    'Regla del perfil (422)':
      'No pudimos guardar los cambios. Revisá el alias o el nombre, los medios de contacto y las preferencias de avisos.',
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
      { initialEntries: ['/catalogo/my-profile'] }
    );
    render(<RouterProvider router={catalogo} />);

    for (const [nombre, texto] of Object.entries(ESPERADO)) {
      const seccion = screen.getByRole('region', { name: nombre });
      expect(await within(seccion).findAllByText(texto)).not.toHaveLength(0);
    }
    expect(catalogo.state.location.pathname).toBe('/catalogo/my-profile');
    expect(screen.queryAllByRole('heading', { level: 1 })).toHaveLength(0);
    expect(pedidos).toEqual([]);
    expect(document.body).toHaveFocus();
    server.events.removeListener('request:start', anotar);
  });
});

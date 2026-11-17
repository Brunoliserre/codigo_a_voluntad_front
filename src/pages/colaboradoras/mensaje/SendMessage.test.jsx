import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../../components/Toast/ToastProvider.jsx';
import { FRASES, FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { entrarComo, escenarios, ID } from '../../../mocks';
import { db } from '../../../mocks/estado.js';
import { paginar } from '../../../mocks/respuestas.js';
import { proyectoDTO } from '../../../mocks/serializadores.js';
import { server } from '../../../mocks/server.js';
import { renderConQuery } from '../../../test/conQuery.jsx';
import { claveDeBorrador, leerBorrador } from './borradorDeMensaje.js';
import SendMessage from './SendMessage.jsx';

// Recorridos con escritura: con la suite entera en paralelo el límite de 5 s no alcanza
vi.setConfig({ testTimeout: 30_000 });

beforeAll(() => {
  window.scrollTo = vi.fn();
});
afterEach(() => window.sessionStorage.clear());

const ANA = ID.colaboradora.ana;
const PERFIL = `/colaboradoras/${ANA}`;
const turnos = () => db.proyectos.find((p) => p.id === ID.proyecto.turnos);

/** La pantalla con la sesión del Comedor Alegre. Por defecto, se llegó desde el perfil público (hay historial). */
function montar({ id = ANA, desdeElPerfil = true } = {}) {
  const usuario = entrarComo('colectivo');
  const ruta = `/colaboradoras/${id}/mensaje`;
  const router = createMemoryRouter(
    [
      { path: '/colaboradoras', element: <p>Buscar personas</p> },
      { path: '/colaboradoras/:id', element: <p>Perfil público</p> },
      { path: '/colaboradoras/:id/mensaje', element: <SendMessage /> },
      { path: '/mis-proyectos/nuevo', element: <p>Nuevo proyecto</p> },
    ],
    desdeElPerfil
      ? { initialEntries: [`/colaboradoras/${id}`, ruta], initialIndex: 1 }
      : { initialEntries: [ruta] }
  );
  const vista = renderConQuery(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    { usuario }
  );
  return { router, usuario, ...vista };
}

/** Anota el cuerpo de cada POST y responde 201 como el backend. */
function espiarEnvio() {
  const cuerpos = [];
  server.use(
    http.post('/api/colaboradoras/:id/mensajes', async ({ request }) => {
      const cuerpo = await request.json();
      cuerpos.push(cuerpo);
      return HttpResponse.json({ id: 'm1', ...cuerpo, leido: false }, { status: 201 });
    })
  );
  return cuerpos;
}

/** El colectivo con dos proyectos activos (en los fixtures el Comedor tiene uno solo). */
function conDosProyectos() {
  const otro = {
    ...proyectoDTO(turnos()),
    id: 'otro-proyecto',
    titulo: 'Padrón de familias',
    perfiles: [],
  };
  server.use(
    http.get('/api/colectivos/:id/proyectos', () =>
      HttpResponse.json(paginar([proyectoDTO(turnos()), otro], { pagina: 1, limite: 50 }))
    )
  );
}

const campoMensaje = () => screen.getByRole('textbox', { name: /^Mensaje/ });
const botonEnviar = () => screen.getByRole('button', { name: 'Enviar mensaje a anadev' });

describe('Enviar mensaje: con datos', () => {
  test('muestra el título, la bajada, las migas y el proyecto ya elegido si es el único', async () => {
    montar();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Escribirle a anadev' })
    ).toBeInTheDocument();
    expect(screen.getByText(/No puede responderte por la plataforma/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'anadev' })).toHaveAttribute('href', PERFIL);
    expect(screen.getByRole('combobox', { name: /Desde qué proyecto/ })).toHaveValue(
      ID.proyecto.turnos
    );
    expect(screen.getByRole('combobox', { name: /Para qué perfil/ })).toHaveValue('');
    expect(screen.getByText('0 de 1.000 caracteres')).toBeInTheDocument();
  });

  test('envía, avisa con un toast y vuelve al perfil', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarEnvio();
    const { router } = montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    const perfil = turnos().perfiles[0];
    await user.selectOptions(screen.getByRole('combobox', { name: /Para qué perfil/ }), perfil.id);
    await user.type(campoMensaje(), '  Hola, ¿te interesa sumarte?  ');
    await user.click(botonEnviar());

    await waitFor(() => expect(router.state.location.pathname).toBe(PERFIL));
    expect(cuerpos).toEqual([
      {
        proyectoId: ID.proyecto.turnos,
        perfilId: perfil.id,
        contenido: 'Hola, ¿te interesa sumarte?',
      },
    ]);
    // El toast se dibuja dos veces (a la vista y en su región para lectores), como en el resto de las pantallas
    expect(await screen.findAllByText('Le enviaste el mensaje a anadev.')).not.toHaveLength(0);
    expect(leerBorrador(claveDeBorrador(ID.colectivo.comedor, ANA))).toBeNull();
  });

  test('sin perfil elegido no manda la clave perfilId', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarEnvio();
    montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    await user.type(campoMensaje(), 'Hola');
    await user.click(botonEnviar());

    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0]).not.toHaveProperty('perfilId');
  });

  test('entrando directo por la URL, al enviar vuelve al perfil', async () => {
    const user = userEvent.setup();
    espiarEnvio();
    const { router } = montar({ desdeElPerfil: false });
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    await user.type(campoMensaje(), 'Hola');
    await user.click(botonEnviar());

    await waitFor(() => expect(router.state.location.pathname).toBe(PERFIL));
  });

  test('lo que va a ver la persona sigue al proyecto, al perfil y al texto', async () => {
    const user = userEvent.setup();
    montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    const vista = screen.getByRole('region', { name: 'Esto es lo que va a ver anadev' });
    expect(within(vista).getByText(turnos().titulo)).toBeInTheDocument();
    expect(within(vista).getByText('Todavía no escribiste el mensaje.')).toBeInTheDocument();

    await user.type(campoMensaje(), 'Hola');
    expect(within(vista).getByText('Hola')).toBeInTheDocument();
  });
});

describe('Enviar mensaje: varios proyectos', () => {
  test('arranca sin elegir, pide el proyecto y al cambiarlo rearma los perfiles', async () => {
    const user = userEvent.setup();
    conDosProyectos();
    montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    const proyecto = screen.getByRole('combobox', { name: /Desde qué proyecto/ });
    expect(proyecto).toHaveValue('');
    await user.type(campoMensaje(), 'Hola');
    await user.click(botonEnviar());
    expect(await screen.findByText('Elegí desde qué proyecto le escribís.')).toBeInTheDocument();
    expect(proyecto).toHaveFocus();

    await user.selectOptions(proyecto, ID.proyecto.turnos);
    const perfiles = screen.getByRole('combobox', { name: /Para qué perfil/ });
    await user.selectOptions(perfiles, turnos().perfiles[0].id);
    await user.selectOptions(proyecto, 'otro-proyecto');
    expect(perfiles).toHaveValue('');
    expect(within(perfiles).getAllByRole('option')).toHaveLength(1); // solo «Ninguno en particular»
    expect(screen.getByText('0 perfiles en Padrón de familias')).toBeInTheDocument();
  });
});

describe('Enviar mensaje: validación', () => {
  test('sin texto, el error va junto al campo y el foco también', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarEnvio();
    montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    await user.click(botonEnviar());

    expect(await screen.findByText('Escribí el mensaje antes de enviarlo.')).toBeInTheDocument();
    expect(campoMensaje()).toHaveFocus();
    expect(campoMensaje()).toHaveAttribute('aria-invalid', 'true');
    expect(cuerpos).toHaveLength(0);
  });

  test('pasado de 1.000 caracteres dice cuántos sobran, y el contador lo dice en texto', async () => {
    const user = userEvent.setup();
    montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    await user.click(campoMensaje());
    await user.paste('a'.repeat(1035));
    expect(
      screen.getByText('1.035 de 1.000 caracteres · Te pasaste del máximo')
    ).toBeInTheDocument();
    expect(campoMensaje()).toHaveAccessibleDescription(/1\.035 de 1\.000 caracteres/);

    await user.click(botonEnviar());
    expect(
      await screen.findByText('El mensaje puede tener hasta 1.000 caracteres. Sacale 35.')
    ).toBeInTheDocument();
  });

  test('con dos errores, un resumen arriba se lleva el foco', async () => {
    const user = userEvent.setup();
    conDosProyectos();
    montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    await user.click(botonEnviar());

    const resumen = await screen.findByRole('group', { name: 'Revisá 2 campos antes de enviar.' });
    await waitFor(() => expect(resumen).toHaveFocus());
  });

  test('el campo del mensaje no usa el id del contenido principal y el resumen enlaza con él', async () => {
    const user = userEvent.setup();
    conDosProyectos();
    const { container } = montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    expect(campoMensaje().id).not.toBe('contenido');
    expect(container.querySelectorAll('#contenido')).toHaveLength(0);

    await user.click(botonEnviar());
    const resumen = await screen.findByRole('group', { name: 'Revisá 2 campos antes de enviar.' });
    const enlace = within(resumen).getByRole('link', {
      name: 'Escribí el mensaje antes de enviarlo.',
    });
    expect(enlace).toHaveAttribute('href', `#${campoMensaje().id}`);
  });
});

describe('Enviar mensaje: cancelar y borrador', () => {
  test('sin texto, «Cancelar» vuelve directo', async () => {
    const user = userEvent.setup();
    const { router } = montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(PERFIL));
  });

  test('con texto pregunta antes, con el foco en «Seguir escribiendo»', async () => {
    const user = userEvent.setup();
    const { router } = montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });
    await user.type(campoMensaje(), 'Hola');

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    const dialogo = await screen.findByRole('dialog', { name: '¿Descartar el mensaje?' });
    expect(within(dialogo).getByRole('button', { name: 'Seguir escribiendo' })).toHaveFocus();

    await user.click(within(dialogo).getByRole('button', { name: 'Descartar el mensaje' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(PERFIL));
    expect(leerBorrador(claveDeBorrador(ID.colectivo.comedor, ANA))).toBeNull();
  });

  test('lo escrito queda en el borrador y se repone al volver (sesión vencida, D9)', async () => {
    const user = userEvent.setup();
    const primera = montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });
    await user.type(campoMensaje(), 'Hola, quedó a medias');
    primera.unmount();

    montar();
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });
    expect(campoMensaje()).toHaveValue('Hola, quedó a medias');
  });
});

describe('Enviar mensaje: errores al enviar', () => {
  async function escribirYEnviar(user) {
    await screen.findByRole('heading', { level: 1, name: /^Escribirle a/ });
    await user.type(campoMensaje(), 'Hola');
    await user.click(botonEnviar());
  }

  test('sin respuesta no afirma que llegó, ofrece enviar de nuevo y conserva el texto', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/colaboradoras/:id/mensajes', { metodo: 'post' }));
    montar();
    await escribirYEnviar(user);

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No sabemos si el mensaje llegó.')).toBeInTheDocument();
    expect(within(aviso).getByRole('button', { name: 'Enviar de nuevo' })).toBeInTheDocument();
    expect(within(aviso).getByRole('link', { name: 'Volver al perfil' })).toHaveAttribute(
      'href',
      PERFIL
    );
    expect(campoMensaje()).toHaveValue('Hola');
  });

  test('un error del servidor conserva lo escrito y ofrece reintentar', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDelServidor('/api/colaboradoras/:id/mensajes', { metodo: 'post' }));
    montar();
    await escribirYEnviar(user);

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos enviar el mensaje')).toBeInTheDocument();
    expect(within(aviso).getByText('Lo que escribiste sigue acá.')).toBeInTheDocument();
    expect(within(aviso).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  test('un 403 pide elegir uno de sus proyectos', async () => {
    const user = userEvent.setup();
    server.use(escenarios.sinPermiso('/api/colaboradoras/:id/mensajes', { metodo: 'post' }));
    montar();
    await escribirYEnviar(user);

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText(FRASES.SIN_PERMISO)).toBeInTheDocument();
    expect(within(aviso).getByText('Elegí uno de tus proyectos.')).toBeInTheDocument();
  });

  test('si la persona dejó de recibir mensajes, usa la frase del código', async () => {
    const user = userEvent.setup();
    server.use(
      escenarios.conCodigo('/api/colaboradoras/:id/mensajes', 'MENSAJERIA_NO_ACEPTADA', {
        metodo: 'post',
      })
    );
    montar();
    await escribirYEnviar(user);

    expect(await screen.findByText(FRASES_POR_CODIGO.MENSAJERIA_NO_ACEPTADA)).toBeInTheDocument();
  });
});

describe('Enviar mensaje: no se puede escribir', () => {
  test('a una persona que no recibe mensajes: sin formulario, con «Volver al perfil»', async () => {
    const tomas = db.colaboradoras.find((c) => c.id === ID.colaboradora.tomas);
    montar({ id: tomas.id });

    expect(await screen.findByText(/no recibe mensajes por la plataforma\./)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al perfil' })).toHaveAttribute(
      'href',
      `/colaboradoras/${tomas.id}`
    );
  });

  test('sin proyectos activos: sin formulario, con «Nuevo proyecto»', async () => {
    server.use(escenarios.vacio('/api/colectivos/:id/proyectos'));
    montar();

    expect(await screen.findByText('Todavía no tenés proyectos activos')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nuevo proyecto' })).toHaveAttribute(
      'href',
      '/mis-proyectos/nuevo'
    );
  });

  test('a una persona que no existe: la 404 con «Volver a Buscar personas»', async () => {
    montar({ id: ID.inexistente });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos a esta persona' })
    ).toBeInTheDocument();
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { FRASES, FRASES_POR_CODIGO } from '../../lib/errores.js';
import { entrarComo, escenarios, ID } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { crearId } from '../../mocks/fixtures/ids.js';
import { server } from '../../mocks/server.js';
import { SesionContext } from '../../sesion/SesionContext.js';
import { renderConQuery } from '../../test/conQuery.jsx';
import ConfirmApplicationPage from './ConfirmApplicationPage.jsx';

const GET_PROYECTO = '/api/proyectos/:id';
const POST_POSTULAR = '/api/proyectos/:id/postulaciones';

// Una persona que colabora, con la sesión del front y la de los mocks (ver src/test/conQuery.jsx)
function sesionDeAna() {
  return entrarComo('colaboradora');
}

// `sesion`: un valor de SesionContext para la pantalla (por ejemplo, la sesión todavía cargando). Va por dentro del
// SesionProvider de renderConQuery, así que gana sobre `usuario`.
function montar({ proyectoId, perfilId, usuario, sesion }) {
  const router = createMemoryRouter(
    [
      { path: '/proyectos/:id/postular/:perfilId', element: <ConfirmApplicationPage /> },
      { path: '/mi-actividad/postulaciones', element: <h1>Mis postulaciones</h1> },
      { path: '/proyectos/:id', element: <h1>Página de proyecto</h1> },
      { path: '*', element: <h1>Otra página</h1> },
    ],
    { initialEntries: [`/proyectos/${proyectoId}/postular/${perfilId}`] }
  );
  const pagina = <RouterProvider router={router} />;
  const vista = renderConQuery(
    sesion ? <SesionContext.Provider value={sesion}>{pagina}</SesionContext.Provider> : pagina,
    { usuario }
  );
  return { router, ...vista };
}

// El perfil de «Tablero de la feria de la vendimia»: abierto, sin cupo y con la habilidad que tiene Ana
const FERIA = { proyectoId: ID.proyecto.feriaVendimia, perfilId: ID.perfil.feriaFrontend };
const NOMBRE_DEL_PERFIL = 'Tablero de puestos para pantalla grande';
const BOTON = `Postularme a ${NOMBRE_DEL_PERFIL}`;

const esperarElFormulario = () => screen.findByRole('button', { name: BOTON });

describe('Confirmación de postulación: camino feliz', () => {
  test('resume el perfil, dice qué se comparte y cuándo, y envía la postulación', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    const { router } = montar({ ...FERIA, usuario });

    // El título está desde el primer dibujo
    expect(
      screen.getByRole('heading', { level: 1, name: 'Confirmación de postulación' })
    ).toBeInTheDocument();

    const boton = await esperarElFormulario();

    const resumen = screen.getByRole('region', { name: 'Resumen del perfil' });
    expect(within(resumen).getByText('Tablero de la feria de la vendimia')).toBeInTheDocument();
    expect(within(resumen).getByText(NOMBRE_DEL_PERFIL)).toBeInTheDocument();
    const pide = within(resumen).getByRole('list', { name: 'Habilidades que pide' });
    expect(
      within(pide)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual(['Desarrollo web con React', 'Diseño UX/UI']);
    expect(within(resumen).getByText('0 lugares ocupados, sin límite')).toBeInTheDocument();
    expect(within(resumen).getByText('3 horas por semana')).toBeInTheDocument();
    expect(within(resumen).getByText('Con incentivo')).toBeInTheDocument();

    const compartir = screen.getByRole('region', { name: 'Qué se comparte y cuándo' });
    expect(
      within(compartir).getByText(
        'El colectivo ve tus habilidades y tu presentación. Todavía no ve tu nombre ni tu contacto.'
      )
    ).toBeInTheDocument();
    expect(within(compartir).getByText(/Si te aceptan, tu nombre figura/)).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Migas de pan' }).textContent).toContain(
      'Tablero de la feria de la vendimia'
    );

    await user.click(boton);

    const exito = await screen.findByRole('region', { name: 'Postulación enviada' });
    await waitFor(() => expect(exito).toHaveFocus());
    expect(within(exito).getByText('Pendiente')).toBeInTheDocument();
    expect(
      within(exito).getByText(/Quedó pendiente: el colectivo todavía no respondió/)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: BOTON })).not.toBeInTheDocument();

    // Quedó guardada, pendiente y no anónima
    const guardada = db.colaboraciones.find(
      (c) => c.perfilId === FERIA.perfilId && c.colaboradoraId === ID.colaboradora.ana
    );
    expect(guardada).toMatchObject({ estado: 'PENDIENTE', anonima: false });

    // «A dónde va»: a Mi actividad
    await user.click(within(exito).getByRole('link', { name: 'Ver mis postulaciones' }));
    expect(router.state.location.pathname).toBe('/mi-actividad/postulaciones');
  });

  test('con la casilla de anónima, lo dice y manda anonima: true', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    montar({ ...FERIA, usuario });
    const boton = await esperarElFormulario();

    const casilla = screen.getByRole('checkbox', { name: 'Postularme de forma anónima' });
    expect(casilla).not.toBeChecked();
    await user.click(casilla);
    expect(casilla).toBeChecked();
    expect(screen.getByText(/figurás como «Persona anónima»/)).toBeInTheDocument();

    await user.click(boton);
    await screen.findByRole('region', { name: 'Postulación enviada' });

    const guardada = db.colaboraciones.find(
      (c) => c.perfilId === FERIA.perfilId && c.colaboradoraId === ID.colaboradora.ana
    );
    expect(guardada.anonima).toBe(true);
  });

  test('mientras envía, el botón lo dice y no deja enviar dos veces', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    let pedidos = 0;
    server.use(
      http.post(POST_POSTULAR, async () => {
        pedidos += 1;
        await new Promise(() => {});
      })
    );
    montar({ ...FERIA, usuario });

    await user.click(await esperarElFormulario());
    const ocupado = await screen.findByRole('button', { name: 'Enviando postulación…' });
    expect(ocupado).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('checkbox', { name: 'Postularme de forma anónima' })).toBeDisabled();

    await user.click(ocupado);
    expect(pedidos).toBe(1);
  });
});

describe('Confirmación de postulación: la postulación enviada y la recarga del proyecto', () => {
  // El detalle del proyecto que quedó en la caché, para saber cuándo terminó una recarga
  const estadoDelDetalle = (client) =>
    client.getQueryState(['proyectos', 'detalle', FERIA.proyectoId])?.status;

  test('si la recarga que sigue al envío falla, la confirmación sigue y no hay aviso de error', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    // El primer GET (la carga) pasa a los handlers de base; el que dispara el envío al invalidar, falla
    let pedidos = 0;
    server.use(
      http.get(GET_PROYECTO, () => {
        pedidos += 1;
        return pedidos > 1 ? HttpResponse.error() : undefined;
      })
    );
    const { client } = montar({ ...FERIA, usuario });

    await user.click(await esperarElFormulario());

    const exito = await screen.findByRole('region', { name: 'Postulación enviada' });
    await waitFor(() => expect(estadoDelDetalle(client)).toBe('error'));
    expect(pedidos).toBeGreaterThan(1);
    expect(exito).toBeInTheDocument();
    expect(within(exito).getByText('Pendiente')).toBeInTheDocument();
    expect(screen.queryByText('No pudimos actualizar el perfil')).not.toBeInTheDocument();
    expect(screen.queryByText('No pudimos cargar el perfil')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('una recarga que falla con los datos a la vista va en un aviso arriba y el formulario sigue', async () => {
    const usuario = sesionDeAna();
    const { client } = montar({ ...FERIA, usuario });
    await esperarElFormulario();

    server.use(http.get(GET_PROYECTO, () => HttpResponse.error()));
    await client.invalidateQueries({ queryKey: ['proyectos', 'detalle', FERIA.proyectoId] });

    expect(await screen.findByText('No pudimos actualizar el perfil')).toBeInTheDocument();
    expect(screen.getByText(FRASES.RED)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: BOTON })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Resumen del perfil' })).toBeInTheDocument();
    expect(screen.queryByText('No pudimos cargar el perfil')).not.toBeInTheDocument();
  });
});

describe('Confirmación de postulación: el perfil ya no recibe postulaciones', () => {
  const CASOS = [
    {
      nombre: 'búsqueda cerrada',
      ids: { proyectoId: ID.proyecto.catalogoBibliotecas, perfilId: ID.perfil.bibliotecasBackend },
      titulo: 'La búsqueda de este proyecto está cerrada',
    },
    {
      nombre: 'convocatoria vencida',
      ids: { proyectoId: ID.proyecto.donaciones, perfilId: ID.perfil.donacionesFrontend },
      titulo: /^La convocatoria cerró el \d{1,2} de \w+ de 2026$/,
    },
    {
      nombre: 'proyecto finalizado',
      ids: { proyectoId: ID.proyecto.portalCooperativas, perfilId: ID.perfil.portalFrontend },
      titulo: 'Este proyecto ya finalizó',
    },
    {
      nombre: 'proyecto pausado',
      ids: { proyectoId: ID.proyecto.calidadDelAgua, perfilId: ID.perfil.aguaDatos },
      titulo: 'Este proyecto está pausado',
    },
    {
      nombre: 'proyecto cancelado',
      ids: { proyectoId: ID.proyecto.reservasDelSalon, perfilId: ID.perfil.reservasMobile },
      titulo: 'Este proyecto fue cancelado',
    },
    {
      nombre: 'cupo completo',
      ids: { proyectoId: ID.proyecto.mapaHuertas, perfilId: ID.perfil.mapaFrontend },
      titulo: 'Este perfil tiene el cupo completo',
    },
  ];

  test.each(CASOS)('$nombre: dice por qué y no hay botón', async ({ ids, titulo }) => {
    const usuario = sesionDeAna();
    montar({ ...ids, usuario });

    const aviso = await screen.findByRole('group', { name: titulo });
    expect(aviso).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Resumen del perfil' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Postularme a/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    // Un camino de vuelta
    expect(within(aviso).getAllByRole('link').length).toBeGreaterThan(0);
  });

  test('un perfil que no está en el proyecto', async () => {
    const usuario = sesionDeAna();
    montar({ proyectoId: ID.proyecto.feriaVendimia, perfilId: crearId('perfil', 9999), usuario });

    expect(
      await screen.findByRole('region', { name: 'No encontramos ese perfil' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al proyecto' })).toHaveAttribute(
      'href',
      `/proyectos/${ID.proyecto.feriaVendimia}`
    );
  });
});

describe('Confirmación de postulación: errores al enviar', () => {
  const CODIGOS = [
    ['POSTULACION_EN_CURSO', 'Ya tenés una postulación para este perfil'],
    ['POSTULACION_RECHAZADA', 'Tu postulación a este proyecto fue rechazada'],
    ['POSTULACION_DADA_DE_BAJA', 'Ya no podés postularte a este proyecto'],
    ['PROYECTO_FINALIZADO', 'Este proyecto ya finalizó'],
    ['BUSQUEDA_CERRADA', 'Este proyecto no recibe postulaciones ahora'],
    ['HABILIDAD_INCOMPATIBLE', 'Tus habilidades no cubren las de este perfil'],
    ['REFERENCIA_INEXISTENTE', 'Este perfil ya no está disponible'],
    ['SIN_PERMISO', 'Tu cuenta no puede postularse'],
  ];

  test.each(CODIGOS)('%s muestra su frase y saca el botón', async (codigo, titulo) => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    server.use(escenarios.conCodigo(POST_POSTULAR, codigo, { metodo: 'post' }));
    montar({ ...FERIA, usuario });

    await user.click(await esperarElFormulario());

    const aviso = await screen.findByRole('group', { name: titulo });
    expect(within(aviso).getByText(FRASES_POR_CODIGO[codigo])).toBeInTheDocument();
    // El aviso recibe el foco y se lee entero
    await waitFor(() => expect(aviso).toHaveFocus());
    // Reintentar no sirve: el botón no vuelve
    expect(screen.queryByRole('button', { name: BOTON })).not.toBeInTheDocument();
    expect(within(aviso).getAllByRole('link').length).toBeGreaterThan(0);
    // Nunca el código crudo
    expect(screen.queryByText(codigo)).not.toBeInTheDocument();
  });

  test('un cupo completo al enviar se dice desde quien se postula, no desde el colectivo', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    server.use(escenarios.conCodigo(POST_POSTULAR, 'CUPO_COMPLETO', { metodo: 'post' }));
    montar({ ...FERIA, usuario });

    await user.click(await esperarElFormulario());

    const aviso = await screen.findByRole('group', { name: 'Este perfil tiene el cupo completo' });
    expect(within(aviso).getByText(/por ahora no podés postularte/)).toBeInTheDocument();
    expect(within(aviso).queryByText(/ampliar el cupo/)).not.toBeInTheDocument();
    expect(within(aviso).getByRole('link', { name: 'Ver los otros perfiles' })).toHaveAttribute(
      'href',
      `/proyectos/${FERIA.proyectoId}#perfiles`
    );
  });

  test('ya hay una postulación en curso (los datos de los mocks): lleva a Mis postulaciones', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    // Ana ya está aceptada en este perfil
    montar({ proyectoId: ID.proyecto.turnos, perfilId: ID.perfil.turnosFrontend, usuario });

    await user.click(
      await screen.findByRole('button', {
        name: 'Postularme a Desarrollo de la interfaz de reserva con React',
      })
    );

    const aviso = await screen.findByRole('group', {
      name: 'Ya tenés una postulación para este perfil',
    });
    expect(within(aviso).getByRole('link', { name: 'Ver mis postulaciones' })).toHaveAttribute(
      'href',
      '/mi-actividad/postulaciones'
    );
  });

  test('el corte de red al enviar no afirma que se guardó ni que no, y deja volver a intentar', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    server.use(escenarios.errorDeRed(POST_POSTULAR, { metodo: 'post' }));
    montar({ ...FERIA, usuario });

    await user.click(await esperarElFormulario());

    const aviso = await screen.findByRole('group', { name: 'No pudimos confirmar tu postulación' });
    expect(within(aviso).getByText(FRASES.CORTE_AL_ENVIAR)).toBeInTheDocument();
    expect(within(aviso).getByRole('link', { name: 'Revisar en Mi actividad' })).toHaveAttribute(
      'href',
      '/mi-actividad/postulaciones'
    );
    // Lo que se eligió se conserva y el botón sigue
    expect(screen.getByRole('button', { name: BOTON })).toBeInTheDocument();
  });

  test('un error del servidor se muestra con la frase de error inesperado, sin el código', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    server.use(escenarios.errorDelServidor(POST_POSTULAR, { metodo: 'post' }));
    montar({ ...FERIA, usuario });

    await user.click(await esperarElFormulario());

    const aviso = await screen.findByRole('group', { name: 'No pudimos enviar tu postulación' });
    expect(within(aviso).getByText(FRASES.INESPERADO)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: BOTON })).toBeInTheDocument();
  });

  test('una sesión vencida al enviar lleva a ingresar y vuelve a esta pantalla', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    server.use(escenarios.sinSesion(POST_POSTULAR, { metodo: 'post' }));
    montar({ ...FERIA, usuario });

    await user.click(await esperarElFormulario());

    const aviso = await screen.findByRole('group', { name: 'Tu sesión venció' });
    const volver = `/proyectos/${FERIA.proyectoId}/postular/${FERIA.perfilId}`;
    expect(within(aviso).getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent(volver)}`
    );
  });
});

describe('Confirmación de postulación: errores al cargar', () => {
  test('cargando: el título está y la región queda ocupada', async () => {
    const usuario = sesionDeAna();
    server.use(escenarios.cargando(GET_PROYECTO));
    const { container } = montar({ ...FERIA, usuario });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Confirmación de postulación' })
    ).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Postularme a/ })).not.toBeInTheDocument();
  });

  test('error de red: Banner con «Reintentar», que vuelve a pedir', async () => {
    const user = userEvent.setup();
    const usuario = sesionDeAna();
    // Falla solo la primera vez
    server.use(http.get(GET_PROYECTO, () => HttpResponse.error(), { once: true }));
    montar({ ...FERIA, usuario });

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos cargar el perfil')).toBeInTheDocument();
    expect(within(aviso).getByText(FRASES.RED)).toBeInTheDocument();

    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));
    expect(await esperarElFormulario()).toBeInTheDocument();
  });

  test('404: dice que no encontramos el proyecto y ofrece explorar', async () => {
    const usuario = sesionDeAna();
    montar({ proyectoId: crearId('proyecto', 9999), perfilId: FERIA.perfilId, usuario });

    expect(
      await screen.findByRole('heading', { level: 2, name: 'No encontramos este proyecto' })
    ).toBeInTheDocument();
    // Las migas también llevan a Explorar: el botón de la página es el último
    const explorar = screen.getAllByRole('link', { name: 'Explorar proyectos' });
    expect(explorar.at(-1)).toHaveAttribute('data-variante', 'principal');
    expect(explorar.at(-1)).toHaveAttribute('href', '/proyectos');
    // Un solo <h1>
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  test('un enlace con un id mal formado (400) se trata como un proyecto que no existe', async () => {
    const usuario = sesionDeAna();
    montar({ proyectoId: '7', perfilId: '3', usuario });

    expect(
      await screen.findByRole('heading', { level: 2, name: 'No encontramos este proyecto' })
    ).toBeInTheDocument();
  });

  test('403: sin permiso, con camino de vuelta', async () => {
    const usuario = sesionDeAna();
    server.use(escenarios.sinPermiso(GET_PROYECTO));
    montar({ ...FERIA, usuario });

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'No tenés permiso para ver este proyecto',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toBeInTheDocument();
  });

  test('401 al cargar: sesión vencida, con ingreso que vuelve acá', async () => {
    const usuario = sesionDeAna();
    server.use(escenarios.sinSesion(GET_PROYECTO));
    montar({ ...FERIA, usuario });

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Tu sesión venció' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ingresar de nuevo' }).getAttribute('href')).toContain(
      encodeURIComponent(`/proyectos/${FERIA.proyectoId}/postular/${FERIA.perfilId}`)
    );
  });
});

describe('Confirmación de postulación: el título de la pestaña', () => {
  test.each([
    ['403', () => escenarios.sinPermiso(GET_PROYECTO), 'No tenés permiso para ver este proyecto'],
    ['404', () => escenarios.noEncontrado(GET_PROYECTO), 'No encontramos este proyecto'],
  ])('un %s al cargar no le cambia la pestaña a la pantalla', async (_caso, escenario, titulo) => {
    const usuario = sesionDeAna();
    server.use(escenario());
    montar({ ...FERIA, usuario });

    expect(await screen.findByRole('heading', { level: 2, name: titulo })).toBeInTheDocument();
    expect(document.title).toBe('Confirmación de postulación · Código a Voluntad');
  });
});

describe('Confirmación de postulación: mientras se averigua la sesión', () => {
  test.each([
    ['sin usuario todavía', null],
    ['con la persona que colabora', 'colaboradora'],
  ])('%s: Skeleton, sin «Ingresá…» ni el formulario', (_caso, rol) => {
    const usuario = rol ? entrarComo(rol) : null;
    const { container } = montar({
      ...FERIA,
      usuario,
      sesion: { usuario, cargando: true, salir: async () => {} },
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Confirmación de postulación' })
    ).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByText('Para postularte, ingresá con tu cuenta')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ingresar' })).not.toBeInTheDocument();
    expect(screen.queryByText('Esta cuenta no puede postularse')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Postularme a/ })).not.toBeInTheDocument();
  });
});

describe('Confirmación de postulación: sin cuenta de persona que colabora', () => {
  test('sin sesión: lleva a ingresar con ?volver= y no pide nada a la API', async () => {
    const pedidos = [];
    server.events.on('request:start', ({ request }) => pedidos.push(request.url));
    montar({ ...FERIA, usuario: null });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Confirmación de postulación' })
    ).toBeInTheDocument();
    const ingresar = screen.getByRole('link', { name: 'Ingresar' });
    expect(ingresar).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent(`/proyectos/${FERIA.proyectoId}/postular/${FERIA.perfilId}`)}`
    );
    expect(screen.getByRole('link', { name: 'Sumarme para colaborar' })).toHaveAttribute(
      'href',
      '/registro/colaboradora'
    );
    expect(screen.queryByRole('button', { name: /^Postularme a/ })).not.toBeInTheDocument();
    expect(pedidos).toEqual([]);
    server.events.removeAllListeners();
  });

  test('una cuenta de colectivo no puede postularse y no pide nada a la API', async () => {
    const pedidos = [];
    server.events.on('request:start', ({ request }) => pedidos.push(request.url));
    const colectivo = entrarComo('colectivo');
    montar({ ...FERIA, usuario: colectivo });

    expect(
      screen.getByRole('heading', { level: 2, name: 'Esta cuenta no puede postularse' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'href',
      '/mis-proyectos'
    );
    expect(pedidos).toEqual([]);
    server.events.removeAllListeners();
  });
});

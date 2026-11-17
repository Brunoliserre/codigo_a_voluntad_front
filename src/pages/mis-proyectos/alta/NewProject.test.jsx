import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../../components/Toast/ToastProvider.jsx';
import { FRASES } from '../../../lib/errores.js';
import { entrarComo, escenarios } from '../../../mocks';
import { server } from '../../../mocks/server.js';
import { renderConQuery } from '../../../test/conQuery.jsx';
import { claveDeBorrador } from './borrador.js';
import entrada from './NewProject.catalogo.jsx';
import NewProject from './NewProject.jsx';

// Integración del alta de un proyecto (ficha bruno-mis-proyectos.md): la pantalla con los hooks de src/api y MSW con
// los fixtures de src/mocks. Las habilidades salen del catálogo de los fixtures.

// Son recorridos de tres pasos con mucha escritura: con la suite entera corriendo en paralelo el límite de 5 s no alcanza
vi.setConfig({ testTimeout: 30_000 });

const API = '/api/proyectos';
const RUTA = '/mis-proyectos/nuevo';
const BACKEND = 'Desarrollo backend con Node';
const FRONTEND = 'Desarrollo web con React';

beforeAll(() => {
  window.scrollTo = vi.fn();
});

afterEach(() => {
  window.sessionStorage.clear();
});

function montar(quien = 'colectivo') {
  const usuario = entrarComo(quien);
  const router = createMemoryRouter(
    [
      { path: RUTA, element: <NewProject /> },
      { path: '/mis-proyectos', element: <p>Página de Mis proyectos</p> },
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

/** Anota el cuerpo de cada POST /proyectos y responde 201 como el backend. */
function espiarPublicacion() {
  const cuerpos = [];
  server.use(
    http.post(API, async ({ request }) => {
      const cuerpo = await request.json();
      cuerpos.push(cuerpo);
      return HttpResponse.json(
        { id: 'nuevo-1', titulo: cuerpo.titulo, ...cuerpo },
        { status: 201 }
      );
    })
  );
  return cuerpos;
}

const campo = (nombre) => screen.getByRole('textbox', { name: nombre });
const paso = (texto) => screen.getByRole('heading', { level: 2, name: texto });
const boton = (nombre) => screen.getByRole('button', { name: nombre });
const grupo = (nombre) => screen.getByRole('group', { name: nombre });
const siguiente = (user, nombre) => user.click(boton(nombre));
// El toast se dibuja y además se anuncia a los lectores de pantalla: el texto aparece más de una vez
const verElToast = async (texto) => expect(await screen.findAllByText(texto)).not.toHaveLength(0);

async function completarDatos(
  user,
  { titulo = 'Sistema de turnos', descripcion = 'Para el comedor' } = {}
) {
  await user.type(campo(/^Título/), titulo);
  await user.type(campo(/^Descripción/), descripcion);
}

async function completarPerfil(user, { nombre = 'Back-end', cantidad = '6', cupo } = {}) {
  await user.type(campo(/^Nombre del perfil/), nombre);
  await user.type(screen.getByRole('spinbutton', { name: /^Dedicación/ }), cantidad);
  await user.click(within(grupo('Modalidad')).getByRole('checkbox', { name: 'Gratuita' }));
  await user.click(
    await within(grupo('Habilidades requeridas')).findByRole('checkbox', { name: BACKEND })
  );
  if (cupo) await user.type(screen.getByRole('spinbutton', { name: /^Cupo/ }), cupo);
}

async function llegarAlPaso3(user, perfil) {
  await completarDatos(user);
  await siguiente(user, 'Siguiente: perfiles y cupo');
  await completarPerfil(user, perfil);
  await siguiente(user, 'Siguiente: convocatoria y revisión');
  await screen.findByRole('heading', { level: 2, name: 'Paso 3 de 3: Convocatoria y revisión' });
}

describe('Alta de proyecto: el recorrido', () => {
  test('arranca en el paso 1 con los campos de la ficha', () => {
    montar();

    expect(screen.getByRole('heading', { level: 1, name: 'Nuevo proyecto' })).toBeInTheDocument();
    expect(document.title).toBe('Nuevo proyecto · Código a Voluntad');
    expect(paso('Paso 1 de 3: Datos del proyecto')).toBeInTheDocument();
    expect(campo(/^Título/)).toBeInTheDocument();
    expect(campo(/^Descripción/)).toBeInTheDocument();
    expect(
      screen.getByText(
        'Qué problema resuelve y para quién. La leen las personas antes de postularse.'
      )
    ).toBeInTheDocument();
    expect(campo(/^Enlace al sistema/)).toBeInTheDocument();
    expect(campo(/^Enlace al código fuente/)).toBeInTheDocument();
  });

  test('publica el proyecto: manda el cuerpo de la API, avisa con un toast y vuelve a Mis proyectos', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarPublicacion();
    const { router } = montar();
    await completarDatos(user, { titulo: 'Sistema de turnos' });
    await user.type(campo(/^Enlace al sistema/), 'https://turnos.example.org');
    await siguiente(user, 'Siguiente: perfiles y cupo');
    await completarPerfil(user, { nombre: 'Back-end', cantidad: '6', cupo: '2' });
    await siguiente(user, 'Siguiente: convocatoria y revisión');
    await screen.findByRole('heading', { level: 2, name: 'Paso 3 de 3: Convocatoria y revisión' });

    await siguiente(user, 'Publicar proyecto');

    await waitFor(() => expect(router.state.location.pathname).toBe('/mis-proyectos'));
    expect(cuerpos).toHaveLength(1);
    expect(cuerpos[0]).toMatchObject({
      titulo: 'Sistema de turnos',
      descripcion: 'Para el comedor',
      enlaceSistema: 'https://turnos.example.org',
      perfiles: [
        {
          descripcion: 'Back-end',
          compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 6 },
          modalidades: ['GRATUITA'],
          cupo: 2,
          busquedaAbierta: true,
        },
      ],
    });
    expect(cuerpos[0]).not.toHaveProperty('busquedaAbierta');
    expect(cuerpos[0].perfiles[0]).not.toHaveProperty('busquedaHasta');
    expect(cuerpos[0]).not.toHaveProperty('enlaceCodigoFuente');
    await verElToast('Publicaste «Sistema de turnos». Ya recibe postulaciones.');
  });

  test('con la búsqueda cerrada, el toast dice cómo abrirla', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarPublicacion();
    montar();
    await llegarAlPaso3(user);

    await user.click(
      screen.getByRole('checkbox', { name: 'Recibir postulaciones apenas se publique' })
    );
    await siguiente(user, 'Publicar proyecto');

    await verElToast(/La búsqueda está cerrada: abrila en Perfiles y búsquedas/);
    expect(cuerpos[0].perfiles[0].busquedaAbierta).toBe(false);
  });

  test('la fecha de cierre sale al final del día, hora de Argentina', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarPublicacion();
    montar();
    await llegarAlPaso3(user);

    fireEvent.change(screen.getByLabelText(/^Fecha de cierre/), {
      target: { value: '2099-12-31' },
    });
    await siguiente(user, 'Publicar proyecto');

    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0].perfiles[0].busquedaHasta).toBe('2099-12-31T23:59:59-03:00');
  });

  test('«Atrás» y «Cambiar» vuelven a un paso sin perder lo escrito', async () => {
    const user = userEvent.setup();
    montar();
    await llegarAlPaso3(user);

    expect(
      screen.getByRole('region', { name: 'Resumen de los datos del proyecto' })
    ).toHaveTextContent('Sistema de turnos');
    await user.click(boton('Cambiar los datos del proyecto'));
    expect(paso('Paso 1 de 3: Datos del proyecto')).toBeInTheDocument();
    expect(campo(/^Título/)).toHaveValue('Sistema de turnos');

    await siguiente(user, 'Siguiente: perfiles y cupo');
    await user.click(boton('Atrás'));
    expect(campo(/^Título/)).toHaveValue('Sistema de turnos');
  });

  test('el resumen del paso 3 cuenta el perfil: dedicación, modalidad, cupo y habilidades', async () => {
    const user = userEvent.setup();
    montar();
    await llegarAlPaso3(user, { nombre: 'Back-end', cantidad: '6', cupo: '2' });

    const perfiles = screen.getByRole('region', { name: 'Resumen de los perfiles' });
    expect(within(perfiles).getByText('Back-end')).toBeInTheDocument();
    expect(
      within(perfiles).getByText('6 horas por semana · Gratuita · Cupo: 2 lugares')
    ).toBeInTheDocument();
    expect(within(perfiles).getByText(`Habilidades requeridas: ${BACKEND}`)).toBeInTheDocument();
  });
});

describe('Alta de proyecto: validación por paso', () => {
  test('con dos errores, el resumen los cuenta y cada enlace lleva a su campo', async () => {
    const user = userEvent.setup();
    montar();

    await siguiente(user, 'Siguiente: perfiles y cupo');

    expect(paso('Paso 1 de 3: Datos del proyecto')).toBeInTheDocument();
    const resumen = await screen.findByRole('group', { name: 'Revisá 2 campos antes de seguir.' });
    expect(resumen).toHaveFocus();
    await user.click(
      within(resumen).getByRole('link', {
        name: 'Contá en pocas líneas qué necesita el colectivo.',
      })
    );
    expect(campo(/^Descripción/)).toHaveFocus();
    // Cada frase también está junto a su campo
    expect(screen.getAllByText('Escribí un título para el proyecto.').length).toBeGreaterThan(1);
  });

  test('con un solo error no hay resumen: el foco va directo al campo', async () => {
    const user = userEvent.setup();
    montar();
    await user.type(campo(/^Título/), 'Turnos');

    await siguiente(user, 'Siguiente: perfiles y cupo');

    await waitFor(() => expect(campo(/^Descripción/)).toHaveFocus());
    expect(screen.queryByRole('group', { name: /Revisá \d+ campos/ })).not.toBeInTheDocument();
    expect(
      screen.getByText('Contá en pocas líneas qué necesita el colectivo.')
    ).toBeInTheDocument();
  });

  test('un enlace sin https:// no deja avanzar y dice cómo arreglarlo', async () => {
    const user = userEvent.setup();
    montar();
    await completarDatos(user);
    await user.type(campo(/^Enlace al sistema/), 'turnos.example.org');

    await siguiente(user, 'Siguiente: perfiles y cupo');

    expect(
      await screen.findByText('Revisá el enlace: tiene que empezar con https:// o http://.')
    ).toBeInTheDocument();
    expect(paso('Paso 1 de 3: Datos del proyecto')).toBeInTheDocument();
  });

  test('el paso 2 no avanza con el perfil vacío y marca cada campo con su frase', async () => {
    const user = userEvent.setup();
    montar();
    await completarDatos(user);
    await siguiente(user, 'Siguiente: perfiles y cupo');

    await siguiente(user, 'Siguiente: convocatoria y revisión');

    expect(paso('Paso 2 de 3: Perfiles y cupo')).toBeInTheDocument();
    expect(await screen.findAllByText('Escribí el nombre del perfil.')).not.toHaveLength(0);
    expect(
      screen.getAllByText('Indicá cuántas horas, con un número mayor a 0.').length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText('Elegí al menos una modalidad.').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Elegí al menos una habilidad requerida.').length).toBeGreaterThan(
      0
    );
  });

  test('un cupo que no es entero de 1 o más se rechaza', async () => {
    const user = userEvent.setup();
    montar();
    await completarDatos(user);
    await siguiente(user, 'Siguiente: perfiles y cupo');
    await completarPerfil(user, { cupo: '0' });

    await siguiente(user, 'Siguiente: convocatoria y revisión');

    expect(
      await screen.findAllByText(
        'El cupo tiene que ser un número entero, 1 o más. Dejalo vacío si no tiene límite.'
      )
    ).not.toHaveLength(0);
    expect(paso('Paso 2 de 3: Perfiles y cupo')).toBeInTheDocument();
  });

  test('una fecha de cierre pasada frena el envío y no llega a la API', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarPublicacion();
    montar();
    await llegarAlPaso3(user);

    fireEvent.change(screen.getByLabelText(/^Fecha de cierre/), {
      target: { value: '2020-01-01' },
    });
    await siguiente(user, 'Publicar proyecto');

    expect(
      await screen.findByText('La fecha de cierre tiene que ser hoy o después.')
    ).toBeInTheDocument();
    expect(cuerpos).toHaveLength(0);
  });
});

describe('Alta de proyecto: perfiles plegables', () => {
  async function enElPaso2(user) {
    montar();
    await completarDatos(user);
    await siguiente(user, 'Siguiente: perfiles y cupo');
  }

  test('«Listo» pliega el perfil como resumen y el foco va a su «Editar»', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end', cantidad: '6', cupo: '2' });

    await user.click(boton('Listo'));

    const editar = await screen.findByRole('button', { name: 'Editar el perfil Back-end' });
    await waitFor(() => expect(editar).toHaveFocus());
    expect(screen.queryByRole('textbox', { name: /^Nombre del perfil/ })).not.toBeInTheDocument();
    const plegado = screen.getByRole('region', { name: 'Perfil 1: Back-end' });
    expect(within(plegado).getByText('6 horas por semana · Cupo: 2 lugares')).toBeInTheDocument();
    expect(within(plegado).getByText(`Habilidades requeridas: ${BACKEND}`)).toBeInTheDocument();
  });

  test('«Listo» con el perfil incompleto no lo pliega y el foco va al primer error', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);

    await user.click(boton('Listo'));

    await waitFor(() => expect(campo(/^Nombre del perfil/)).toHaveFocus());
    expect(screen.getByText('Escribí el nombre del perfil.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Editar el perfil/ })).not.toBeInTheDocument();
  });

  test('«Editar» vuelve a abrir el perfil con lo que tenía', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end', cantidad: '6' });
    await user.click(boton('Listo'));

    await user.click(await screen.findByRole('button', { name: 'Editar el perfil Back-end' }));

    expect(campo(/^Nombre del perfil/)).toHaveValue('Back-end');
    expect(screen.getByRole('spinbutton', { name: /^Dedicación/ })).toHaveValue(6);
    expect(
      within(grupo('Habilidades requeridas')).getByRole('checkbox', { name: BACKEND })
    ).toBeChecked();
  });

  test('«Agregar otro perfil» pliega el abierto, si es válido, y abre uno nuevo', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end' });

    await user.click(boton('Agregar otro perfil'));

    expect(
      await screen.findByRole('button', { name: 'Editar el perfil Back-end' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Perfil 2' })).toBeInTheDocument();
    await waitFor(() => expect(campo(/^Nombre del perfil/)).toHaveFocus());
    expect(campo(/^Nombre del perfil/)).toHaveValue('');
  });

  test('«Agregar otro perfil» con el abierto incompleto no agrega nada', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);

    await user.click(boton('Agregar otro perfil'));

    await waitFor(() => expect(campo(/^Nombre del perfil/)).toHaveFocus());
    expect(screen.queryByRole('heading', { name: 'Perfil 2' })).not.toBeInTheDocument();
  });

  test('mientras se carga un perfil nuevo dice «Descartar este perfil» y no «Quitar»', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);
    expect(screen.queryByRole('button', { name: 'Quitar este perfil' })).not.toBeInTheDocument();
    expect(boton('Descartar este perfil')).toBeInTheDocument();

    await completarPerfil(user, { nombre: 'Back-end' });
    await user.click(boton('Agregar otro perfil'));
    await screen.findByRole('heading', { name: 'Perfil 2' });
    expect(screen.queryByRole('button', { name: 'Quitar este perfil' })).not.toBeInTheDocument();
  });

  test('al volver del paso 3, el perfil ya cargado dice «Quitar este perfil»', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end' });
    await siguiente(user, 'Siguiente: convocatoria y revisión');
    await screen.findByRole('heading', { level: 2, name: 'Paso 3 de 3: Convocatoria y revisión' });

    await user.click(boton('Atrás'));

    await screen.findByRole('heading', { level: 2, name: 'Paso 2 de 3: Perfiles y cupo' });
    expect(boton('Quitar este perfil')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Descartar este perfil' })).not.toBeInTheDocument();
  });

  test('«Descartar este perfil» saca el nuevo a medio cargar y el foco va al título del anterior', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end' });
    await user.click(boton('Agregar otro perfil'));
    await screen.findByRole('heading', { name: 'Perfil 2' });
    await user.type(campo(/^Nombre del perfil/), 'Front');

    await user.click(boton('Descartar este perfil'));

    expect(screen.queryByRole('heading', { name: /^Perfil 2/ })).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Perfil 1: Back-end' })).toHaveFocus()
    );
  });

  test('un perfil ya cargado se puede quitar aunque sea el único, y el foco va a «Agregar un perfil»', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end' });
    await user.click(boton('Listo'));
    await user.click(await screen.findByRole('button', { name: 'Editar el perfil Back-end' }));

    await user.click(boton('Quitar este perfil'));

    expect(screen.queryByRole('heading', { name: /^Perfil 1/ })).not.toBeInTheDocument();
    await waitFor(() => expect(boton('Agregar un perfil')).toHaveFocus());
  });

  test('«Quitar este perfil» con dos lleva el foco al título del anterior', async () => {
    const user = userEvent.setup();
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end' });
    await user.click(boton('Agregar otro perfil'));
    await screen.findByRole('heading', { name: 'Perfil 2' });
    await completarPerfil(user, { nombre: 'Front-end' });
    await user.click(boton('Listo'));
    await user.click(await screen.findByRole('button', { name: 'Editar el perfil Front-end' }));

    await user.click(boton('Quitar este perfil'));

    expect(screen.queryByRole('heading', { name: /^Perfil 2/ })).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Perfil 1: Back-end' })).toHaveFocus()
    );
  });

  test('con dos perfiles, publica los dos', async () => {
    const user = userEvent.setup();
    const cuerpos = espiarPublicacion();
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end' });
    await user.click(boton('Agregar otro perfil'));
    await completarPerfil(user, { nombre: 'Diseño' });
    await siguiente(user, 'Siguiente: convocatoria y revisión');
    await screen.findByRole('heading', { level: 2, name: 'Paso 3 de 3: Convocatoria y revisión' });

    await siguiente(user, 'Publicar proyecto');

    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0].perfiles.map((p) => p.descripcion)).toEqual(['Back-end', 'Diseño']);
  });

  test('un error del servidor en un perfil plegado lo despliega y le da el foco', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(API, () =>
        HttpResponse.json(
          {
            status: 'fail',
            codigo: 'DATOS_INVALIDOS',
            message: 'Datos inválidos',
            errores: [{ campo: 'perfiles.0.cupo', mensaje: 'Debe ser 1 o más' }],
          },
          { status: 400 }
        )
      )
    );
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end' });
    await user.click(boton('Listo'));
    await screen.findByRole('button', { name: 'Editar el perfil Back-end' });
    await siguiente(user, 'Siguiente: convocatoria y revisión');
    await screen.findByRole('heading', { level: 2, name: 'Paso 3 de 3: Convocatoria y revisión' });

    await siguiente(user, 'Publicar proyecto');

    const cupo = await screen.findByRole('spinbutton', { name: /^Cupo/ });
    await waitFor(() => expect(cupo).toHaveFocus());
    expect(
      screen.queryByRole('button', { name: 'Editar el perfil Back-end' })
    ).not.toBeInTheDocument();
  });

  test('un perfil plegado con errores del servidor lo dice en texto: «Tiene errores»', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(API, () =>
        HttpResponse.json(
          {
            status: 'fail',
            codigo: 'DATOS_INVALIDOS',
            message: 'Datos inválidos',
            errores: [
              { campo: 'perfiles.0.cupo', mensaje: 'Debe ser 1 o más' },
              { campo: 'perfiles.1.cupo', mensaje: 'Debe ser 1 o más' },
            ],
          },
          { status: 400 }
        )
      )
    );
    await enElPaso2(user);
    await completarPerfil(user, { nombre: 'Back-end' });
    await user.click(boton('Agregar otro perfil'));
    await screen.findByRole('heading', { name: 'Perfil 2' });
    await completarPerfil(user, { nombre: 'Diseño' });
    await siguiente(user, 'Siguiente: convocatoria y revisión');
    await screen.findByRole('heading', { level: 2, name: 'Paso 3 de 3: Convocatoria y revisión' });

    await siguiente(user, 'Publicar proyecto');

    // Se despliega el primero con error; el otro queda plegado y lo avisa en texto
    expect(await screen.findByText('Tiene errores')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar el perfil Diseño' })).toBeInTheDocument();
    expect(campo(/^Nombre del perfil/)).toHaveValue('Back-end');
  });

  test('las habilidades sin cargar: aviso con «Reintentar» y lo escrito sigue', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/habilidades'));
    await enElPaso2(user);
    await user.type(campo(/^Nombre del perfil/), 'Back-end');

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos cargar las habilidades.')).toBeInTheDocument();
    expect(campo(/^Nombre del perfil/)).toHaveValue('Back-end');

    server.resetHandlers();
    entrarComo('colectivo');
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));

    expect(
      await within(grupo('Habilidades requeridas')).findByRole('checkbox', { name: FRONTEND })
    ).toBeInTheDocument();
  });
});

describe('Alta de proyecto: borrador', () => {
  test('lo escrito queda guardado y, al volver, se ofrece seguir', async () => {
    const user = userEvent.setup();
    const primera = montar();
    await user.type(campo(/^Título/), 'Sistema de turnos');
    await waitFor(() =>
      expect(window.sessionStorage.getItem(claveDeBorrador(primera.usuario.colectivoId))).toContain(
        'Sistema de turnos'
      )
    );
    primera.unmount();

    montar();

    expect(
      await screen.findByRole('status', { name: 'Tenés un proyecto sin publicar' })
    ).toBeInTheDocument();
    // El guardado no se pisa mientras la persona no decide
    expect(window.sessionStorage.getItem(claveDeBorrador(primera.usuario.colectivoId))).toContain(
      'Sistema de turnos'
    );
    await user.click(boton('Seguir con el borrador'));
    expect(campo(/^Título/)).toHaveValue('Sistema de turnos');
    expect(
      screen.queryByRole('status', { name: 'Tenés un proyecto sin publicar' })
    ).not.toBeInTheDocument();
  });

  test('al seguir con el borrador, el perfil ya cargado dice «Quitar este perfil»', async () => {
    const user = userEvent.setup();
    const primera = montar();
    await completarDatos(user);
    await siguiente(user, 'Siguiente: perfiles y cupo');
    await completarPerfil(user, { nombre: 'Back-end' });
    await waitFor(() =>
      expect(window.sessionStorage.getItem(claveDeBorrador(primera.usuario.colectivoId))).toContain(
        'Back-end'
      )
    );
    primera.unmount();
    montar();

    await user.click(await screen.findByRole('button', { name: 'Seguir con el borrador' }));
    await siguiente(user, 'Siguiente: perfiles y cupo');

    await screen.findByRole('heading', { level: 2, name: 'Paso 2 de 3: Perfiles y cupo' });
    expect(campo(/^Nombre del perfil/)).toHaveValue('Back-end');
    expect(boton('Quitar este perfil')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Descartar este perfil' })).not.toBeInTheDocument();
  });

  test('al seguir con un borrador sin perfil cargado, el perfil vacío dice «Descartar este perfil»', async () => {
    const user = userEvent.setup();
    const primera = montar();
    await completarDatos(user);
    primera.unmount();
    montar();

    await user.click(await screen.findByRole('button', { name: 'Seguir con el borrador' }));
    await siguiente(user, 'Siguiente: perfiles y cupo');

    await screen.findByRole('heading', { level: 2, name: 'Paso 2 de 3: Perfiles y cupo' });
    expect(boton('Descartar este perfil')).toBeInTheDocument();
  });

  test('«Empezar de cero» descarta el borrador', async () => {
    const user = userEvent.setup();
    const primera = montar();
    await user.type(campo(/^Título/), 'Sistema de turnos');
    primera.unmount();
    montar();

    await user.click(await screen.findByRole('button', { name: 'Empezar de cero' }));

    expect(campo(/^Título/)).toHaveValue('');
    expect(window.sessionStorage.getItem(claveDeBorrador(primera.usuario.colectivoId))).toBeNull();
  });

  test('un formulario sin tocar no guarda nada', async () => {
    const { usuario } = montar();

    await screen.findByRole('textbox', { name: /^Título/ });
    expect(window.sessionStorage.getItem(claveDeBorrador(usuario.colectivoId))).toBeNull();
  });

  test('al publicar se borra el borrador', async () => {
    const user = userEvent.setup();
    espiarPublicacion();
    const { router, usuario } = montar();
    await llegarAlPaso3(user);
    expect(window.sessionStorage.getItem(claveDeBorrador(usuario.colectivoId))).not.toBeNull();

    await siguiente(user, 'Publicar proyecto');

    await waitFor(() => expect(router.state.location.pathname).toBe('/mis-proyectos'));
    expect(window.sessionStorage.getItem(claveDeBorrador(usuario.colectivoId))).toBeNull();
  });
});

describe('Alta de proyecto: errores al publicar', () => {
  const responder = (cuerpo, status) =>
    server.use(http.post(API, () => HttpResponse.json(cuerpo, { status })));

  test('un 400 con campos los marca junto a cada campo y vuelve al paso con error', async () => {
    const user = userEvent.setup();
    responder(
      {
        status: 'fail',
        codigo: 'DATOS_INVALIDOS',
        message: 'Datos inválidos',
        errores: [{ campo: 'perfiles.0.cupo', mensaje: 'Debe ser 1 o más' }],
      },
      400
    );
    montar();
    await llegarAlPaso3(user);

    await siguiente(user, 'Publicar proyecto');

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Paso 2 de 3: Perfiles y cupo' })
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        'El cupo tiene que ser un número entero, 1 o más. Dejalo vacío si no tiene límite.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText('Debe ser 1 o más')).not.toBeInTheDocument();
  });

  test('un 400 sin campos es una habilidad que ya no existe: vuelve al paso 2', async () => {
    const user = userEvent.setup();
    responder(
      { status: 'fail', codigo: 'DATOS_INVALIDOS', message: 'No existe la habilidad abc' },
      400
    );
    montar();
    await llegarAlPaso3(user);

    await siguiente(user, 'Publicar proyecto');

    expect(
      await screen.findByText(
        'Una de las habilidades elegidas ya no existe. Volvé a elegirlas en el paso 2.'
      )
    ).toBeInTheDocument();
    expect(paso('Paso 2 de 3: Perfiles y cupo')).toBeInTheDocument();
  });

  test('un corte al enviar no afirma que se guardó y manda a comprobarlo en Mis proyectos', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed(API, { metodo: 'post' }));
    montar();
    await llegarAlPaso3(user);

    await siguiente(user, 'Publicar proyecto');

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText(FRASES.CORTE_AL_ENVIAR)).toBeInTheDocument();
    expect(
      within(aviso).getByText(
        'Revisá Mis proyectos antes de volver a intentar, para no publicarlo dos veces.'
      )
    ).toBeInTheDocument();
    expect(within(aviso).getByRole('link', { name: 'Ir a Mis proyectos' })).toHaveAttribute(
      'href',
      '/mis-proyectos'
    );
    // Lo escrito sigue ahí
    expect(
      screen.getByRole('heading', { level: 2, name: 'Paso 3 de 3: Convocatoria y revisión' })
    ).toBeInTheDocument();
  });

  test('un error del servidor dice que no se pudo publicar, que lo escrito sigue y se puede reintentar', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDelServidor(API, { metodo: 'post' }));
    montar();
    await llegarAlPaso3(user);

    await siguiente(user, 'Publicar proyecto');

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByText('No pudimos publicar el proyecto')).toBeInTheDocument();
    expect(within(aviso).getByText(FRASES.INESPERADO)).toBeInTheDocument();
    expect(within(aviso).getByText('Lo que escribiste sigue acá.')).toBeInTheDocument();

    // Reintentar es volver a publicar: ahora responde bien
    server.resetHandlers();
    entrarComo('colectivo');
    espiarPublicacion();
    await siguiente(user, 'Publicar proyecto');
    await verElToast(/^Publicaste «Sistema de turnos»/);
  });
});

describe('vista de estados en /catalogo', () => {
  // Lo que tiene que verse en cada variante. Todas juntas en la misma página, como en /catalogo, dentro del router
  // de la app: cada una con su URL y su caché, sin pedir nada a la red.
  const ESPERADO = {
    'Paso 1: datos del proyecto': 'Paso 1 de 3: Datos del proyecto',
    'Paso 1 con errores': 'Revisá 2 campos antes de seguir.',
    'Paso 2: un perfil abierto': 'Agregar otro perfil',
    'Paso 2: perfiles plegados': 'Editar el perfil Diseño UX/UI',
    'Paso 2 con errores': 'Revisá 4 campos antes de seguir.',
    'Paso 2: habilidades sin cargar': 'No pudimos cargar las habilidades.',
    'Paso 3: convocatoria y revisión': 'Paso 3 de 3: Convocatoria y revisión',
    'Paso 3 con la fecha de cierre pasada': 'La fecha de cierre tiene que ser hoy o después.',
    'Borrador pendiente': 'Tenés un proyecto sin publicar',
    'Error del servidor al publicar': 'No pudimos publicar el proyecto',
    'Corte al enviar': FRASES.CORTE_AL_ENVIAR,
    'Una habilidad ya no existe':
      'Una de las habilidades elegidas ya no existe. Volvé a elegirlas en el paso 2.',
  };

  test('es una entrada de «Pantallas» con una variante por estado', () => {
    expect(entrada.grupo).toBe('Pantallas');
    expect(entrada.variantes.map((v) => v.nombre)).toEqual(Object.keys(ESPERADO));
  });

  test('todas las variantes a la vez muestran su estado, sin red, sin borrador y sin tocar la URL del catálogo', async () => {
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
      { initialEntries: ['/catalogo/new-project'] }
    );
    render(<RouterProvider router={catalogo} />);

    for (const [nombre, texto] of Object.entries(ESPERADO)) {
      const seccion = screen.getByRole('region', { name: nombre });
      expect(await within(seccion).findAllByText(texto)).not.toHaveLength(0);
    }
    expect(catalogo.state.location.pathname).toBe('/catalogo/new-project');
    expect(catalogo.state.location.search).toBe('');
    // Convención común (enMuestra.js): cada muestra baja dos niveles, así que empieza en <h3>
    expect(screen.queryAllByRole('heading', { level: 1 })).toHaveLength(0);
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
    const primera = screen.getByRole('region', { name: 'Paso 1: datos del proyecto' });
    expect(
      within(primera).getByRole('heading', { level: 3, name: 'Nuevo proyecto' })
    ).toBeInTheDocument();
    // Las muestras no guardan nada ni piden nada a la red, y no le roban el foco a la página
    expect(
      Object.keys(window.sessionStorage).filter((clave) =>
        clave.startsWith('borrador-alta-proyecto')
      )
    ).toEqual([]);
    expect(pedidos).toEqual([]);
    expect(document.body).toHaveFocus();
    server.events.removeListener('request:start', anotar);
  });
});

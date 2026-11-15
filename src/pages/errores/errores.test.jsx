import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { ErrorDeApi } from '../../api/cliente.js';
import { useProyecto } from '../../api/proyectos.js';
import { Rol } from '../../lib/enums.js';
import { FRASES, FRASES_POR_CODIGO } from '../../lib/errores.js';
import { entrarComo, escenarios, fixtures, ID } from '../../mocks';
import { server } from '../../mocks/server.js';
import { rutas } from '../../rutas.jsx';
import { renderConQuery } from '../../test/conQuery.jsx';
import ErrorDePantalla from './ErrorDePantalla.jsx';
import ErrorDeRed from './ErrorDeRed.jsx';
import entrada from './Errores.catalogo.jsx';
import NoExiste from './NoExiste.jsx';
import SesionVencida from './SesionVencida.jsx';
import SinPermiso from './SinPermiso.jsx';

// ScrollRestoration lleva la vista arriba al navegar; jsdom no implementa window.scrollTo.
beforeAll(() => {
  window.scrollTo = vi.fn();
});

const colectivo = {
  ...fixtures.usuarios.find((u) => u.rol === Rol.COLECTIVO),
  nombre: 'Comedor Alegre',
};
const colaboradora = {
  ...fixtures.usuarios.find((u) => u.rol === Rol.COLABORADORA),
  nombre: 'anadev',
};

const PROYECTO = fixtures.proyectos.find((p) => p.id === ID.proyecto.turnos);

/** La app entera (Layout y rutas reales) en una ruta, con la sesión del front que se pida. */
function montar(ruta, usuario = null) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  renderConQuery(<RouterProvider router={router} />, { usuario });
  return router;
}

/** Una pantalla mínima con datos: pide el proyecto con el hook de src/api y, si falla, muestra la página de error. */
function PantallaDeProyecto({ id }) {
  const proyecto = useProyecto(id);
  if (proyecto.isPending) return <p>Cargando proyecto…</p>;
  if (proyecto.isError) {
    return (
      <ErrorDePantalla
        error={proyecto.error}
        onReintentar={proyecto.refetch}
        reintentando={proyecto.isFetching}
        noExiste={{ titulo: 'No encontramos este proyecto' }}
      />
    );
  }
  return <h1>{proyecto.data.titulo}</h1>;
}

function montarPantalla(id = ID.proyecto.turnos, { usuario = null, ruta = '/proyectos/x' } = {}) {
  return renderConQuery(
    <MemoryRouter initialEntries={[ruta]}>
      <main>
        <PantallaDeProyecto id={id} />
      </main>
    </MemoryRouter>,
    { usuario }
  );
}

describe('no existe (404)', () => {
  test('la ruta comodín dice qué pasó y ofrece Explorar y el inicio', () => {
    montar('/esto/no/existe');
    const main = screen.getByRole('main');
    expect(
      within(main).getByRole('heading', { level: 1, name: 'No encontramos esta página' })
    ).toBeInTheDocument();
    expect(within(main).getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(within(main).getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
    expect(within(main).getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
    expect(document.title).toBe('No encontramos esta página · Código a Voluntad');
  });

  test('con sesión, «Ir al inicio» lleva al inicio del rol', () => {
    montar('/esto/no/existe', colaboradora);
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Ir al inicio' })
    ).toHaveAttribute('href', '/mi-actividad/postulaciones');
  });

  test('un recurso concreto lleva su título, su texto y sus caminos de vuelta', () => {
    renderConQuery(
      <MemoryRouter>
        <NoExiste
          titulo="No encontramos este proyecto"
          descripcion="Puede que el colectivo lo haya eliminado."
          acciones={[{ texto: 'Volver a Mis proyectos', href: '/mis-proyectos' }]}
        />
      </MemoryRouter>
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'No encontramos este proyecto' })
    ).toHaveFocus();
    expect(screen.getByText('Puede que el colectivo lo haya eliminado.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a Mis proyectos' })).toHaveAttribute(
      'href',
      '/mis-proyectos'
    );
    expect(screen.queryByRole('link', { name: 'Explorar proyectos' })).not.toBeInTheDocument();
    expect(document.title).toBe('No encontramos este proyecto · Código a Voluntad');
  });
});

describe('sin permiso (403)', () => {
  test('dice qué pasó y ofrece el inicio del rol y otra cuenta', () => {
    renderConQuery(
      <MemoryRouter>
        <SinPermiso />
      </MemoryRouter>,
      { usuario: colectivo }
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'No tenés permiso para ver esta página' })
    ).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'href',
      '/mis-proyectos'
    );
    expect(screen.getByRole('link', { name: 'Ingresar con otra cuenta' })).toHaveAttribute(
      'href',
      '/ingresar'
    );
    expect(document.title).toBe('Sin permiso · Código a Voluntad');
  });

  test('con tituloPestana null no toca la pestaña de la pantalla', () => {
    document.title = 'Mis postulaciones · Código a Voluntad';
    renderConQuery(
      <MemoryRouter>
        <SinPermiso tituloPestana={null} />
      </MemoryRouter>
    );
    expect(document.title).toBe('Mis postulaciones · Código a Voluntad');
  });
});

describe('sesión vencida', () => {
  test('con ruta de origen: «Ingresar de nuevo» lleva a Ingresar conservando ?volver=', async () => {
    const user = userEvent.setup();
    const origen = '/mis-proyectos/7/equipo?tab=1#contacto';
    const router = montar(`/sesion-vencida?volver=${encodeURIComponent(origen)}`);

    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: 'Tu sesión venció' })).toBeVisible();
    expect(within(main).getByText(/volvés a la página donde estabas/)).toBeInTheDocument();
    expect(document.title).toBe('Sesión vencida · Código a Voluntad');

    await user.click(within(main).getByRole('link', { name: 'Ingresar de nuevo' }));
    expect(router.state.location.pathname).toBe('/ingresar');
    expect(new URLSearchParams(router.state.location.search).get('volver')).toBe(origen);
    expect(screen.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeInTheDocument();
  });

  test('la nota sobre lo escrito en un formulario no promete que se conserve', () => {
    montar(`/sesion-vencida?volver=${encodeURIComponent('/perfil')}`);
    expect(screen.getByText(/revisá si lo que escribiste sigue ahí/)).toBeInTheDocument();
    expect(screen.queryByText(/se conserva/)).not.toBeInTheDocument();
  });

  test.each([
    ['sin volver', ''],
    ['una dirección de otro sitio', `?volver=${encodeURIComponent('//sitio-malo.example')}`],
    ['un esquema', `?volver=${encodeURIComponent('https://sitio-malo.example')}`],
    ['una barra invertida', `?volver=${encodeURIComponent('/\\sitio-malo.example')}`],
  ])('con %s, va a /ingresar y no promete volver a ningún lado', (_caso, consulta) => {
    montar(`/sesion-vencida${consulta}`);
    const main = screen.getByRole('main');
    expect(within(main).getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      '/ingresar'
    );
    expect(within(main).queryByText(/volvés a la página donde estabas/)).not.toBeInTheDocument();
    expect(within(main).queryByText(/formulario/)).not.toBeInTheDocument();
  });

  test('el componente acepta la ruta de origen por prop y la valida igual', () => {
    const { rerender } = renderConQuery(
      <MemoryRouter>
        <SesionVencida volver="/mensajes" />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent('/mensajes')}`
    );

    rerender(
      <MemoryRouter>
        <SesionVencida volver="//sitio-malo.example" />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      '/ingresar'
    );
  });

  test('«Ir al inicio» lleva a la portada y deja un camino sin ingresar', () => {
    montar('/sesion-vencida');
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Ir al inicio' })
    ).toHaveAttribute('href', '/');
  });
});

describe('error de red (con los hooks de src/api y MSW)', () => {
  test('camino feliz: con datos, la pantalla muestra el proyecto y ninguna página de error', async () => {
    montarPantalla();
    expect(screen.getByText('Cargando proyecto…')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 1, name: PROYECTO.titulo })
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ir al inicio' })).not.toBeInTheDocument();
  });

  test('red caída: dice qué pasó y «Reintentar» vuelve a pedir y recupera la pantalla', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/proyectos/:id'));
    montarPantalla();

    const titulo = await screen.findByRole('heading', {
      level: 1,
      name: 'No pudimos cargar esta página',
    });
    expect(titulo).toHaveFocus();
    expect(screen.getByText(FRASES.RED)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
    expect(document.title).toBe('No pudimos cargar esta página · Código a Voluntad');

    // Vuelve la conexión: el mismo botón recupera la pantalla, sin recargar.
    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: PROYECTO.titulo })
    ).toBeInTheDocument();
    expect(screen.queryByText(FRASES.RED)).not.toBeInTheDocument();
  });

  test('si el reintento vuelve a fallar, la página sigue ahí y el botón se puede usar de nuevo', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/proyectos/:id'));
    montarPantalla();

    const boton = await screen.findByRole('button', { name: 'Reintentar' });
    await user.click(boton);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reintentar' })).toBeEnabled());
    expect(screen.getByText(FRASES.RED)).toBeInTheDocument();
  });

  test('error del servidor: la frase de error inesperado, sin código ni número de estado', async () => {
    server.use(escenarios.errorDelServidor('/api/proyectos/:id'));
    montarPantalla();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No pudimos cargar esta página' })
    ).toBeInTheDocument();
    expect(screen.getByText(FRASES.INESPERADO)).toBeInTheDocument();
    expect(screen.queryByText(/ERROR_INTERNO|500/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

describe('ErrorDePantalla elige la página según el error', () => {
  test('404 del recurso: la página de no existe con el título de la pantalla', async () => {
    server.use(escenarios.noEncontrado('/api/proyectos/:id'));
    montarPantalla();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos este proyecto' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });

  test('un id que no existe en la API real de los mocks también es 404', async () => {
    montarPantalla('00000000-0000-4000-8000-00000000dead');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos este proyecto' })
    ).toBeInTheDocument();
  });

  test('403: la página de sin permiso, con el inicio del rol', async () => {
    server.use(escenarios.sinPermiso('/api/proyectos/:id'));
    montarPantalla(ID.proyecto.turnos, { usuario: colectivo });

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'No tenés permiso para ver esta página',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'href',
      '/mis-proyectos'
    );
  });

  test('401: la sesión vencida con la ruta de origen en el botón', async () => {
    server.use(escenarios.sinSesion('/api/proyectos/:id'));
    montarPantalla(ID.proyecto.turnos, { ruta: '/proyectos/7?x=1#equipo' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tu sesión venció' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent('/proyectos/7?x=1#equipo')}`
    );
  });
});

describe('ErrorDeRed', () => {
  const errorDeRed = new ErrorDeApi({
    status: null,
    codigo: null,
    frase: FRASES.RED,
    sinRespuesta: true,
    cuerpo: null,
  });

  test('mientras reintenta, el botón dice «Reintentando…» y no vuelve a disparar', async () => {
    const user = userEvent.setup();
    const onReintentar = vi.fn();
    renderConQuery(
      <MemoryRouter>
        <ErrorDeRed error={errorDeRed} onReintentar={onReintentar} reintentando />
      </MemoryRouter>
    );
    const boton = screen.getByRole('button', { name: /Reintentando…/ });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    await user.click(boton);
    expect(onReintentar).not.toHaveBeenCalled();
  });

  test('sin onReintentar la página deja un solo camino, el inicio, como botón principal', () => {
    renderConQuery(
      <MemoryRouter>
        <ErrorDeRed error={errorDeRed} />
      </MemoryRouter>
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toBeInTheDocument();
  });

  test('en un aviso: qué pasó y «Reintentar», sin <h1> ni mover el título de la pestaña', async () => {
    const user = userEvent.setup();
    const onReintentar = vi.fn();
    document.title = 'Explorar proyectos · Código a Voluntad';
    renderConQuery(
      <MemoryRouter>
        <ErrorDeRed variante="banner" error={errorDeRed} onReintentar={onReintentar} />
      </MemoryRouter>
    );
    const aviso = screen.getByRole('alert', { name: 'No pudimos cargar esta sección' });
    expect(within(aviso).getByText(FRASES.RED)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    await user.click(within(aviso).getByRole('button', { name: 'Reintentar' }));
    expect(onReintentar).toHaveBeenCalledTimes(1);
    expect(document.title).toBe('Explorar proyectos · Código a Voluntad');
  });

  test('un corte al enviar no afirma que se guardó ni que no', () => {
    const corte = new ErrorDeApi({
      status: null,
      codigo: null,
      frase: FRASES.CORTE_AL_ENVIAR,
      sinRespuesta: true,
      cuerpo: null,
    });
    renderConQuery(
      <MemoryRouter>
        <ErrorDeRed variante="banner" error={corte} />
      </MemoryRouter>
    );
    expect(screen.getByText('No sabemos si se guardó')).toBeInTheDocument();
    expect(screen.getByText(FRASES.CORTE_AL_ENVIAR)).toBeInTheDocument();
  });

  test('un error sin frase (no es de la API) muestra la de error inesperado, nunca su mensaje', () => {
    renderConQuery(
      <MemoryRouter>
        <ErrorDeRed error={new Error('Cannot read properties of undefined')} />
      </MemoryRouter>
    );
    expect(screen.getByText(FRASES.INESPERADO)).toBeInTheDocument();
    expect(screen.queryByText(/Cannot read/)).not.toBeInTheDocument();
  });

  test('un código de la API sin frase propia de red usa la de su código', async () => {
    server.use(escenarios.conCodigo('/api/proyectos/:id', 'SERVICIO_EXTERNO'));
    montarPantalla();
    expect(await screen.findByText(FRASES_POR_CODIGO.SERVICIO_EXTERNO)).toBeInTheDocument();
  });
});

describe('integración con el marco', () => {
  test('en la app, el aviso de sesión vencida lleva el foco al <h1> al llegar', async () => {
    const router = montar('/proyectos');
    await act(() => router.navigate('/sesion-vencida'));
    expect(screen.getByRole('heading', { level: 1, name: 'Tu sesión venció' })).toHaveFocus();
  });

  test('con sesión de un colectivo, la cuenta sigue a la vista en la página de error', () => {
    entrarComo('colectivo');
    montar('/no/existe', colectivo);
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Cuenta de Comedor Alegre' })
    ).toBeInTheDocument();
  });
});

describe('vista de estados de /catalogo (MuestraDePantalla)', () => {
  test.each(entrada.variantes.map((variante) => [variante.nombre, variante.render]))(
    '«%s» se dibuja con un camino de vuelta, con su título desde <h3> y sin tocar el foco ni la pestaña',
    async (_nombre, render) => {
      const Muestra = render;
      document.title = 'Catálogo · Código a Voluntad';
      renderConQuery(
        <MemoryRouter>
          <Muestra />
        </MemoryRouter>
      );
      // La pantalla se dibuja en otra raíz de React: se espera a que aparezca su salida
      await waitFor(() =>
        expect(
          [...screen.queryAllByRole('link'), ...screen.queryAllByRole('button')].length
        ).toBeGreaterThan(0)
      );
      expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
      expect(document.title).toBe('Catálogo · Código a Voluntad');
      expect(document.body).toHaveFocus();
    }
  );

  test('las páginas dibujan el título como <h3> (dos niveles más que en la app)', async () => {
    const [, sinPermiso, sesion] = [
      entrada.variantes[0],
      entrada.variantes.find((v) => v.nombre === 'Sin permiso (403)'),
      entrada.variantes.find((v) => v.nombre === 'Sesión vencida con ruta de origen'),
    ];
    const SinPermisoMuestra = sinPermiso.render;
    const SesionMuestra = sesion.render;
    renderConQuery(
      <MemoryRouter>
        <SinPermisoMuestra />
        <SesionMuestra />
      </MemoryRouter>
    );
    expect(
      await screen.findByRole('heading', {
        level: 3,
        name: 'No tenés permiso para ver esta página',
      })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 3, name: 'Tu sesión venció' })
    ).toBeInTheDocument();
  });

  test('la sesión vencida de la muestra lee ?volver= de su propia ruta', async () => {
    const con = entrada.variantes.find((v) => v.nombre === 'Sesión vencida con ruta de origen');
    const sin = entrada.variantes.find((v) => v.nombre === 'Sesión vencida sin ruta de origen');
    const Con = con.render;
    const Sin = sin.render;
    renderConQuery(
      <MemoryRouter>
        <section aria-label="con">
          <Con />
        </section>
        <section aria-label="sin">
          <Sin />
        </section>
      </MemoryRouter>
    );
    const conRegion = screen.getByRole('region', { name: 'con' });
    const sinRegion = screen.getByRole('region', { name: 'sin' });
    expect(
      await within(conRegion).findByRole('link', { name: 'Ingresar de nuevo' })
    ).toHaveAttribute('href', `/ingresar?volver=${encodeURIComponent('/mis-proyectos/7/equipo')}`);
    expect(
      await within(sinRegion).findByRole('link', { name: 'Ingresar de nuevo' })
    ).toHaveAttribute('href', '/ingresar');
  });

  test('«Error de red»: «Reintentar» pasa a «Reintentando…» y vuelve', async () => {
    const user = userEvent.setup();
    const variante = entrada.variantes.find((v) => v.nombre === 'Error de red');
    const Muestra = variante.render;
    renderConQuery(
      <MemoryRouter>
        <Muestra />
      </MemoryRouter>
    );
    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('button', { name: /Reintentando…/ })).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Reintentar' }, { timeout: 3000 })
    ).toBeInTheDocument();
  });
});

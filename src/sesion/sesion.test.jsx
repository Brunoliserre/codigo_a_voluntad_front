import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import ProveedorDeConsultas from '../api/ProveedorDeConsultas.jsx';
import { api } from '../api/cliente.js';
import { crearQueryClientDePrueba } from '../api/queryClient.js';
import { Rol } from '../lib/enums.js';
import { CLAVE_DE_PRUEBA, entrarComo, escenarios } from '../mocks';
import { server } from '../mocks/server.js';
import destinoSeguro from './destinoSeguro.js';
import RutaPrivada from './RutaPrivada.jsx';
import SesionProvider from './SesionProvider.jsx';
import useSesion from './useSesion.js';

function QuienSoy() {
  const { usuario, cargando } = useSesion();
  return (
    <p>
      {usuario ? `Con sesión: ${usuario.rol}` : 'Sin sesión'}
      {cargando ? ' (cargando)' : ''}
    </p>
  );
}

// Deja la sesión a mano del test: `.current` es el valor de useSesion() en el último render.
function Espia({ alCambiar }) {
  const sesion = useSesion();
  useEffect(() => alCambiar(sesion), [sesion, alCambiar]);
  return <QuienSoy />;
}

function montarSesion(client = crearQueryClientDePrueba()) {
  const sesionRef = { current: null };
  const alCambiar = (sesion) => {
    sesionRef.current = sesion;
  };
  render(
    <ProveedorDeConsultas client={client}>
      <SesionProvider>
        <Espia alCambiar={alCambiar} />
      </SesionProvider>
    </ProveedorDeConsultas>
  );
  return sesionRef;
}

describe('SesionProvider de muestra (con la prop usuario)', () => {
  test('fuera de un SesionProvider no hay sesión', () => {
    render(<QuienSoy />);
    expect(screen.getByText('Sin sesión')).toBeInTheDocument();
  });

  test('entrega el usuario que recibe y no pide nada a la API', () => {
    render(
      <SesionProvider usuario={{ id: 'u1', email: 'a@b.example', rol: Rol.COLECTIVO }}>
        <QuienSoy />
      </SesionProvider>
    );
    expect(screen.getByText('Con sesión: COLECTIVO')).toBeInTheDocument();
  });
});

describe('SesionProvider real (GET /api/auth/yo)', () => {
  test('mientras pregunta está cargando; sin sesión (401) queda sin usuario', async () => {
    montarSesion();
    expect(screen.getByText('Sin sesión (cargando)')).toBeInTheDocument();
    expect(await screen.findByText('Sin sesión')).toBeInTheDocument();
  });

  test('con la cookie de sesión, el usuario es el de /auth/yo', async () => {
    entrarComo('colectivo');
    montarSesion();
    expect(await screen.findByText('Con sesión: COLECTIVO')).toBeInTheDocument();
  });

  test('si la red falla al cargar, se navega sin sesión', async () => {
    server.use(escenarios.errorDeRed('/api/auth/yo'));
    montarSesion();
    expect(await screen.findByText('Sin sesión')).toBeInTheDocument();
  });

  test('entrar() con los datos correctos deja la sesión iniciada', async () => {
    const sesion = montarSesion();
    await screen.findByText('Sin sesión');

    let usuario;
    await act(async () => {
      usuario = await sesion.current.entrar({ email: 'ana@mail.com', password: CLAVE_DE_PRUEBA });
    });

    expect(usuario.rol).toBe(Rol.COLABORADORA);
    expect(screen.getByText('Con sesión: COLABORADORA')).toBeInTheDocument();
  });

  test('entrar() con datos que no coinciden rechaza con 401 y no inicia sesión', async () => {
    const sesion = montarSesion();
    await screen.findByText('Sin sesión');

    await expect(
      sesion.current.entrar({ email: 'ana@mail.com', password: 'otraClave123' })
    ).rejects.toMatchObject({ status: 401 });
    expect(screen.getByText('Sin sesión')).toBeInTheDocument();
  });

  test('registrar() crea la cuenta y deja la sesión iniciada', async () => {
    const sesion = montarSesion();
    await screen.findByText('Sin sesión');

    await act(() =>
      sesion.current.registrar({
        tipo: Rol.COLECTIVO,
        email: 'nuevo@colectivo.org',
        password: CLAVE_DE_PRUEBA,
        colectivo: { nombre: 'Huerta Sur', descripcion: 'Una huerta', tipoColectivo: 'ONG' },
      })
    );

    expect(screen.getByText('Con sesión: COLECTIVO')).toBeInTheDocument();
  });

  test('registrar() con un email en uso rechaza con 409 y no inicia sesión', async () => {
    const sesion = montarSesion();
    await screen.findByText('Sin sesión');

    await expect(
      sesion.current.registrar({
        tipo: Rol.COLABORADORA,
        email: 'ana@mail.com',
        password: CLAVE_DE_PRUEBA,
        colaboradora: { nickname: 'otra' },
      })
    ).rejects.toMatchObject({ status: 409 });
    expect(screen.getByText('Sin sesión')).toBeInTheDocument();
  });

  test('salir() cierra la sesión recién cuando el backend respondió', async () => {
    entrarComo('colaboradora');
    const sesion = montarSesion();
    await screen.findByText('Con sesión: COLABORADORA');

    await act(() => sesion.current.salir());
    expect(screen.getByText('Sin sesión')).toBeInTheDocument();
  });

  test('si salir() falla, rechaza y la sesión sigue', async () => {
    entrarComo('colaboradora');
    const sesion = montarSesion();
    await screen.findByText('Con sesión: COLABORADORA');
    server.use(escenarios.errorDeRed('/api/auth/logout', { metodo: 'post' }));

    await expect(act(() => sesion.current.salir())).rejects.toMatchObject({ sinRespuesta: true });
    expect(screen.getByText('Con sesión: COLABORADORA')).toBeInTheDocument();
  });

  test('salir() vacía la caché de consultas: la próxima persona no ve datos de la anterior', async () => {
    entrarComo('colaboradora');
    const client = crearQueryClientDePrueba();
    client.setQueryData(['proyectos', 'listado', {}], { total: 3 });
    const sesion = montarSesion(client);
    await screen.findByText('Con sesión: COLABORADORA');

    await act(() => sesion.current.salir());

    expect(client.getQueryData(['proyectos', 'listado', {}])).toBeUndefined();
  });

  test('si salir() falla, la caché se conserva junto con la sesión', async () => {
    entrarComo('colaboradora');
    const client = crearQueryClientDePrueba();
    client.setQueryData(['proyectos', 'listado', {}], { total: 3 });
    const sesion = montarSesion(client);
    await screen.findByText('Con sesión: COLABORADORA');
    server.use(escenarios.errorDeRed('/api/auth/logout', { metodo: 'post' }));

    await expect(act(() => sesion.current.salir())).rejects.toMatchObject({ sinRespuesta: true });

    expect(client.getQueryData(['proyectos', 'listado', {}])).toEqual({ total: 3 });
  });
});

describe('RutaPrivada', () => {
  function DondeEstoy() {
    const { pathname, search } = useLocation();
    return <p>Estoy en {`${pathname}${search}`}</p>;
  }

  function montarRutas(ruta, sesion) {
    const router = createMemoryRouter(
      [
        {
          element: <RutaPrivada roles={[Rol.COLECTIVO]} />,
          children: [{ path: 'mis-proyectos/:id', element: <h1>Gestión del proyecto</h1> }],
        },
        {
          path: 'perfil',
          element: (
            <RutaPrivada roles={[Rol.COLABORADORA]}>
              <h1>Mi perfil</h1>
            </RutaPrivada>
          ),
        },
        { path: 'ingresar', element: <DondeEstoy /> },
      ],
      { initialEntries: [ruta] }
    );
    render(
      sesion === 'real' ? (
        <ProveedorDeConsultas>
          <SesionProvider>
            <RouterProvider router={router} />
          </SesionProvider>
        </ProveedorDeConsultas>
      ) : (
        <SesionProvider usuario={sesion}>
          <RouterProvider router={router} />
        </SesionProvider>
      )
    );
    return router;
  }

  test('con el rol correcto dibuja sus rutas hijas o sus children', () => {
    montarRutas('/mis-proyectos/7', { id: 'u1', email: 'c@b.example', rol: Rol.COLECTIVO });
    expect(screen.getByRole('heading', { name: 'Gestión del proyecto' })).toBeInTheDocument();
  });

  test('sin sesión lleva a Ingresar con la ruta de origen, sin dejarla en el historial', () => {
    const router = montarRutas('/mis-proyectos/7?estado=PENDIENTE#lista', null);
    expect(router.state.location.pathname).toBe('/ingresar');
    expect(router.state.location.search).toBe(
      `?volver=${encodeURIComponent('/mis-proyectos/7?estado=PENDIENTE#lista')}`
    );
    expect(router.state.historyAction).toBe('REPLACE');
  });

  test('con otro rol muestra «sin permiso» en el lugar, sin cambiar la URL', () => {
    const router = montarRutas('/perfil', { id: 'u1', email: 'c@b.example', rol: Rol.COLECTIVO });
    expect(
      screen.getByRole('heading', { name: 'No tenés permiso para ver esta página' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mi perfil' })).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/perfil');
    expect(document.title).toBe('Sin permiso · Código a Voluntad');
  });

  test('mientras carga la sesión no redirige; después decide', async () => {
    entrarComo('colectivo');
    const router = montarRutas('/mis-proyectos/7', 'real');
    expect(router.state.location.pathname).toBe('/mis-proyectos/7');
    expect(
      await screen.findByRole('heading', { name: 'Gestión del proyecto' })
    ).toBeInTheDocument();
  });

  test('si al cargar no hay sesión, recién ahí va a Ingresar', async () => {
    const router = montarRutas('/perfil', 'real');
    expect(router.state.location.pathname).toBe('/perfil');
    await waitFor(() => expect(router.state.location.pathname).toBe('/ingresar'));
  });
});

describe('sesión vencida (401 a mitad de uso)', () => {
  function DondeEstoy() {
    const { pathname, search } = useLocation();
    return <p>Estoy en {`${pathname}${search}`}</p>;
  }

  // Una página privada que hace un pedido con sesión al tocar el botón
  function PaginaPrivada() {
    return (
      <>
        <h1>Gestión del proyecto</h1>
        <button type="button" onClick={() => api.get('/prueba-privada').catch(() => {})}>
          Pedir algo
        </button>
      </>
    );
  }

  function montarConSesion(client = crearQueryClientDePrueba()) {
    const router = createMemoryRouter(
      [
        {
          element: <RutaPrivada roles={[Rol.COLECTIVO]} />,
          children: [{ path: 'mis-proyectos/:id', element: <PaginaPrivada /> }],
        },
        { path: 'sesion-vencida', element: <DondeEstoy /> },
        { path: 'ingresar', element: <DondeEstoy /> },
      ],
      { initialEntries: ['/mis-proyectos/7?seccion=equipo'] }
    );
    render(
      <ProveedorDeConsultas client={client}>
        <SesionProvider>
          <RouterProvider router={router} />
        </SesionProvider>
      </ProveedorDeConsultas>
    );
    return router;
  }

  test('un 401 con sesión lleva a /sesion-vencida con la ruta de origen', async () => {
    entrarComo('colectivo');
    server.use(escenarios.sinSesion('/api/prueba-privada'));
    const router = montarConSesion();

    await userEvent.click(await screen.findByRole('button', { name: 'Pedir algo' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/sesion-vencida'));
    expect(router.state.location.search).toBe(
      `?volver=${encodeURIComponent('/mis-proyectos/7?seccion=equipo')}`
    );
  });

  test('un 401 con sesión vacía la caché de consultas', async () => {
    entrarComo('colectivo');
    server.use(escenarios.sinSesion('/api/prueba-privada'));
    const client = crearQueryClientDePrueba();
    client.setQueryData(['proyectos', 'listado', {}], { total: 3 });
    const router = montarConSesion(client);

    await userEvent.click(await screen.findByRole('button', { name: 'Pedir algo' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/sesion-vencida'));
    expect(client.getQueryData(['proyectos', 'listado', {}])).toBeUndefined();
  });

  test('un pedido que no da 401 no vacía la caché', async () => {
    entrarComo('colectivo');
    server.use(escenarios.sinPermiso('/api/prueba-privada'));
    const client = crearQueryClientDePrueba();
    client.setQueryData(['proyectos', 'listado', {}], { total: 3 });
    montarConSesion(client);

    await userEvent.click(await screen.findByRole('button', { name: 'Pedir algo' }));

    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(client.getQueryData(['proyectos', 'listado', {}])).toEqual({ total: 3 });
  });

  test('un pedido que no da 401 no cierra la sesión', async () => {
    entrarComo('colectivo');
    server.use(escenarios.sinPermiso('/api/prueba-privada'));
    const router = montarConSesion();

    await userEvent.click(await screen.findByRole('button', { name: 'Pedir algo' }));

    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(router.state.location.pathname).toBe('/mis-proyectos/7');
    expect(screen.getByRole('heading', { name: 'Gestión del proyecto' })).toBeInTheDocument();
  });

  test('el 401 de un login fallido no cuenta como sesión vencida', async () => {
    const sesion = montarSesion();
    await screen.findByText('Sin sesión');

    await expect(
      sesion.current.entrar({ email: 'ana@mail.com', password: 'otraClave123' })
    ).rejects.toMatchObject({ status: 401 });
    expect(sesion.current.vencida).toBe(false);
  });
});

describe('destinoSeguro', () => {
  test.each([
    '/proyectos/7',
    '/mis-proyectos/3/postulaciones?estado=PENDIENTE#lista',
    '/',
    '/busqueda/%2F%2Fno-es-otro-sitio',
  ])('destinoSeguro acepta la ruta interna %s', (ruta) => {
    expect(destinoSeguro(ruta)).toBe(ruta);
  });

  test.each([
    null,
    undefined,
    '',
    'proyectos/7',
    '//sitio-malo.example',
    '//sitio-malo.example/proyectos',
    '/\\sitio-malo.example',
    '/\t/sitio-malo.example',
    '/\n/sitio-malo.example',
    'https://sitio-malo.example',
    'javascript:alert(1)',
    ' /proyectos',
  ])('destinoSeguro ignora %j (no es una ruta interna)', (volver) => {
    expect(destinoSeguro(volver)).toBeNull();
  });
});

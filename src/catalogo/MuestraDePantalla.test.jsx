import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { ErrorDeApi } from '../api/cliente.js';
import { sesionColaboradora } from '../layout/muestras.js';
import { CodigoDeError, FRASES, fraseDeError } from '../lib/errores.js';
import { escenarios, usuarioActual } from '../mocks';
import { db } from '../mocks/estado.js';
import { obtener } from '../mocks/pedir.js';
import { proyectoDTO } from '../mocks/serializadores.js';
import { rutas } from '../rutas.jsx';
import Encabezado from './Encabezado.jsx';
import { useEnMuestra } from './enMuestra.js';
import { errorDeMuestra, ponerCargando, ponerError } from './estadosDeConsulta.js';
import { muestrasConHandlers } from './mocksDeMuestra.js';
import MuestraDePantalla from './MuestraDePantalla.jsx';
import { claveDeEjemplo, prepararLista } from './datosDeEjemplo.js';
import PantallaDeEjemplo from './PantallaDeEjemplo.jsx';

const proyectos = () => db.proyectos.map(proyectoDTO);

function Ejemplo(props) {
  return (
    <MuestraDePantalla ruta="/proyectos" preparar={prepararLista(proyectos())} {...props}>
      <PantallaDeEjemplo />
    </MuestraDePantalla>
  );
}

describe('MuestraDePantalla', () => {
  test('dibuja la pantalla con su caché precargada, sin red, y sus encabezados desde <h3>', async () => {
    render(<Ejemplo />);

    const titulo = await screen.findByRole('heading', { level: 3, name: 'Proyectos de ejemplo' });
    expect(titulo).toBeInTheDocument();
    expect(screen.getByText('Mostrando 1 a 4 de 8 proyectos')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(4);
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(screen.getByText('Sin sesión.')).toBeInTheDocument();
  });

  test('anda dentro del router del catálogo, y cada muestra tiene su propia URL', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/catalogo/x']}>
        <section aria-label="Primera">
          <Ejemplo />
        </section>
        <section aria-label="Segunda">
          <Ejemplo />
        </section>
      </MemoryRouter>
    );
    const primera = screen.getByRole('region', { name: 'Primera' });
    const segunda = screen.getByRole('region', { name: 'Segunda' });
    await within(primera).findByText('Mostrando 1 a 4 de 8 proyectos');

    await user.click(within(primera).getByRole('link', { name: 'Página siguiente' }));

    expect(await within(primera).findByText('Mostrando 5 a 8 de 8 proyectos')).toBeInTheDocument();
    expect(within(segunda).getByText('Mostrando 1 a 4 de 8 proyectos')).toBeInTheDocument();
    expect(window.location.pathname).not.toContain('pagina');
  });

  test('el foco y el título de la pestaña no cambian al montarse; useEnMuestra lo dice', async () => {
    document.title = 'Catálogo';
    function Pregunta() {
      return <p>{useEnMuestra() ? 'en muestra' : 'en la app'}</p>;
    }
    render(
      <>
        <Pregunta />
        <MuestraDePantalla ruta="/x">
          <Pregunta />
        </MuestraDePantalla>
      </>
    );

    expect(await screen.findByText('en muestra')).toBeInTheDocument();
    expect(screen.getByText('en la app')).toBeInTheDocument();
    expect(document.title).toBe('Catálogo');
    expect(document.activeElement).toBe(document.body);
  });

  test('fuera de una muestra, Encabezado dibuja el nivel de la app', () => {
    render(
      <>
        <Encabezado nivel={1}>Uno</Encabezado>
        <Encabezado nivel={5}>Cinco</Encabezado>
      </>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Uno' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 5, name: 'Cinco' })).toBeInTheDocument();
  });

  test('dentro de una muestra, Encabezado baja dos niveles sin pasar de <h6>', async () => {
    render(
      <MuestraDePantalla ruta="/x">
        <Encabezado nivel={2}>Dos</Encabezado>
        <Encabezado nivel={5}>Cinco</Encabezado>
      </MuestraDePantalla>
    );

    expect(await screen.findByRole('heading', { level: 4, name: 'Dos' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 6, name: 'Cinco' })).toBeInTheDocument();
  });

  test('cargando y error: los estados de la consulta salen de preparar', async () => {
    render(
      <>
        <section aria-label="Cargando">
          <MuestraDePantalla
            ruta="/proyectos"
            preparar={(client) => ponerCargando(client, claveDeEjemplo(1))}
          >
            <PantallaDeEjemplo />
          </MuestraDePantalla>
        </section>
        <section aria-label="Error">
          <MuestraDePantalla
            ruta="/proyectos"
            preparar={(client) => ponerError(client, claveDeEjemplo(1), errorDeMuestra.red())}
          >
            <PantallaDeEjemplo />
          </MuestraDePantalla>
        </section>
      </>
    );

    const cargando = screen.getByRole('region', { name: 'Cargando' });
    const error = screen.getByRole('region', { name: 'Error' });
    expect(await within(cargando).findByRole('status')).toHaveTextContent('Cargando proyectos');
    expect(await within(error).findByRole('alert')).toHaveTextContent(FRASES.RED);
  });

  test('un enlace a otra pantalla no sale de la muestra y se puede volver', async () => {
    const user = userEvent.setup();
    render(<Ejemplo />);
    const [primero] = proyectos();

    await user.click(await screen.findByRole('link', { name: primero.titulo }));

    expect(await screen.findByText(`/proyectos/${primero.id}`)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Volver a la muestra' }));
    expect(await screen.findByText('Mostrando 1 a 4 de 8 proyectos')).toBeInTheDocument();
  });

  test('usuario es la sesión del front y sesionMock la de MSW', async () => {
    render(<Ejemplo usuario={sesionColaboradora} sesionMock="colaboradora" />);

    expect(
      await screen.findByText(`Con la sesión de ${sesionColaboradora.nombre}.`)
    ).toBeInTheDocument();
    expect(usuarioActual()?.rol).toBe('COLABORADORA');
  });

  test('handlers de la variante: se dan de alta antes del primer pedido y de baja al desmontarse', async () => {
    const { unmount } = render(
      <MuestraDePantalla
        ruta="/proyectos?pagina=3"
        handlers={[escenarios.conCantidad('/api/proyectos', 30)]}
      >
        <PantallaDeEjemplo />
      </MuestraDePantalla>
    );

    expect(await screen.findByText('Mostrando 9 a 12 de 30 proyectos')).toBeInTheDocument();
    expect(muestrasConHandlers()).toBe(1);

    unmount();

    expect(muestrasConHandlers()).toBe(0);
    const { cuerpo } = await obtener('/api/proyectos');
    expect(cuerpo.total).toBe(db.proyectos.length);
  });

  test('dos muestras con handlers distintos para rutas distintas no se pisan', async () => {
    render(
      <>
        <section aria-label="Treinta">
          <MuestraDePantalla
            ruta="/proyectos"
            handlers={[escenarios.conCantidad('/api/proyectos', 30)]}
          >
            <PantallaDeEjemplo />
          </MuestraDePantalla>
        </section>
        <section aria-label="Base">
          <Ejemplo />
        </section>
      </>
    );

    const treinta = screen.getByRole('region', { name: 'Treinta' });
    const base = screen.getByRole('region', { name: 'Base' });
    expect(await within(treinta).findByText('Mostrando 1 a 4 de 30 proyectos')).toBeInTheDocument();
    expect(within(base).getByText('Mostrando 1 a 4 de 8 proyectos')).toBeInTheDocument();
  });

  test('con red={false} lo que no se precargó no sale a la red', async () => {
    render(
      <MuestraDePantalla ruta="/proyectos" red={false}>
        <PantallaDeEjemplo />
      </MuestraDePantalla>
    );

    expect(await screen.findByText('Cargando proyectos…')).toBeInTheDocument();
    await new Promise((resolver) => setTimeout(resolver, 50));
    expect(screen.getByText('Cargando proyectos…')).toBeInTheDocument();
  });
});

describe('errorDeMuestra', () => {
  test('arma ErrorDeApi reales, con la frase de src/api/cliente.js', () => {
    const red = errorDeMuestra.red();
    const corte = errorDeMuestra.corteAlEnviar();
    const cupo = errorDeMuestra.conCodigo('CUPO_COMPLETO');
    const sinCodigo = errorDeMuestra.conEstado(409);

    expect(red).toBeInstanceOf(ErrorDeApi);
    expect(red).toMatchObject({
      status: null,
      codigo: null,
      sinRespuesta: true,
      frase: FRASES.RED,
    });
    expect(corte.frase).toBe(FRASES.CORTE_AL_ENVIAR);
    expect(cupo).toMatchObject({ status: 409, codigo: 'CUPO_COMPLETO', sinRespuesta: false });
    expect(cupo.frase).toBe(fraseDeError({ codigo: 'CUPO_COMPLETO', status: 409 }));
    expect(sinCodigo).toMatchObject({ status: 409, codigo: null });
    expect(sinCodigo.frase).toBe(FRASES.CONFLICTO_SIN_CODIGO);
    expect(errorDeMuestra.sinSesion()).toMatchObject({
      status: 401,
      codigo: CodigoDeError.NO_AUTENTICADO,
    });
    expect(errorDeMuestra.sinPermiso().status).toBe(403);
    expect(errorDeMuestra.noEncontrado().status).toBe(404);
    expect(errorDeMuestra.delServidor().status).toBe(500);
  });

  test('avisa si el código o el estado no existen', () => {
    expect(() => errorDeMuestra.conCodigo('NO_EXISTE')).toThrow(/NO_EXISTE/);
    expect(() => errorDeMuestra.conEstado(200)).toThrow(/200/);
  });
});

describe('entrada del catálogo', () => {
  test('/catalogo/muestra-de-pantalla dibuja cada variante con la pantalla desde <h3>', async () => {
    const router = createMemoryRouter(rutas, { initialEntries: ['/catalogo/muestra-de-pantalla'] });
    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Muestra de pantalla' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Cargando' })).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getAllByRole('heading', { level: 3, name: 'Proyectos de ejemplo' })
      ).toHaveLength(9)
    );
    expect(await screen.findByText('Mostrando 9 a 12 de 30 proyectos')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});

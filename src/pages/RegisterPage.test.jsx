import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import ProveedorDeConsultas from '../api/ProveedorDeConsultas.jsx';
import { FRASES_POR_CODIGO } from '../lib/errores.js';
import { escenarios } from '../mocks';
import { server } from '../mocks/server.js';
import { rutas } from '../rutas.jsx';
import SesionProvider from '../sesion/SesionProvider.jsx';

// Flujos largos (tres pasos con muchos campos): con la suite completa en paralelo tardan más que el límite por defecto
vi.setConfig({ testTimeout: 20000 });

// ScrollRestoration lleva la vista arriba al navegar; jsdom no implementa window.scrollTo.
beforeAll(() => {
  window.scrollTo = vi.fn();
});

// El borrador vive en sessionStorage: cada test arranca sin borrador
afterEach(() => sessionStorage.clear());

// Con la sesión real: el registro, /auth/yo, las habilidades y las provincias los responde MSW. La sesión real vacía
// la caché de consultas al salir, así que va dentro de <ProveedorDeConsultas> (como en App.jsx y LoginPage.test.jsx)
function montar(ruta) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  const vista = render(
    <ProveedorDeConsultas>
      <SesionProvider>
        <RouterProvider router={router} />
      </SesionProvider>
    </ProveedorDeConsultas>
  );
  return { router, vista };
}

// Los tres pasos están montados a la vez, así que el DOM es grande. Las consultas por rol calculan la accesibilidad de
// todo el árbol en cada intento y, con la suite completa en paralelo, no llegan a tiempo. El título del paso se busca
// por su texto en el <h2>, que es mucho más rápido, y con más margen
const tituloDePaso = async (nombre) => {
  try {
    return await screen.findByText(nombre, { selector: 'h2' }, { timeout: 5000 });
  } catch (error) {
    throw new Error(`No apareció «${nombre}».\n${diagnostico()}`, { cause: error });
  }
};

// Si un paso no avanza, qué se ve en la pantalla: el paso, los campos con error y los valores del formulario
// (el borrador en sessionStorage es la copia de los valores, sin la contraseña)
function diagnostico() {
  const paso = [...document.querySelectorAll('h2')].map((h) => h.textContent).join(' | ');
  const conError = [...document.querySelectorAll('[aria-invalid="true"]')].map(
    (campo) => campo.name
  );
  const avisos = [...document.querySelectorAll('[role="alert"], [role="group"]')].map(
    (aviso) => aviso.textContent
  );
  const borradores = Object.keys(sessionStorage).map(
    (clave) => `${clave} = ${sessionStorage.getItem(clave)}`
  );
  return [
    `Títulos h2: ${paso}`,
    `Campos con error: ${JSON.stringify(conError)}`,
    `Avisos: ${JSON.stringify(avisos)}`,
    `Valores: ${borradores.join(' ; ')}`,
  ].join('\n');
}

// «Email» a secas: el paso 2 de quien colabora tiene también «Email de contacto», montado aunque esté oculto
const campoEmail = () => screen.findByLabelText(/^Email \(obligatorio\)/);
const siguiente = (user, texto) => user.click(screen.getByRole('button', { name: texto }));

// Pasa al paso siguiente y espera a que el cambio termine: el Stepper lleva el foco al título del paso nuevo en un
// efecto. Si se escribe antes (pasa con la suite completa, que va más lenta), el foco salta al título en el medio y
// las teclas se pierden: el campo queda vacío
async function avanzar(user, boton, titulo) {
  await siguiente(user, boton);
  const encabezado = await tituloDePaso(titulo);
  await waitFor(() => expect(encabezado).toHaveFocus());
}

async function completarCuenta(user, email = 'nueva@mail.com') {
  await user.type(await campoEmail(), email);
  await user.type(screen.getByLabelText(/^Contraseña/), 'unaClaveSegura');
}

describe('Registro: pasos y validación', () => {
  test('con dos errores en el paso muestra el resumen con el foco y no avanza', async () => {
    const user = userEvent.setup();
    const { router } = montar('/registro/colaboradora');

    await tituloDePaso('Paso 1 de 3: Tu cuenta');
    await siguiente(user, 'Siguiente: tu perfil');

    const resumen = await screen.findByRole('group', {
      name: 'Revisá estos datos antes de seguir',
    });
    expect(resumen).toHaveFocus();
    expect(within(resumen).getByRole('link', { name: 'Escribí tu email.' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });

  test('con un solo error el foco va a ese campo', async () => {
    const user = userEvent.setup();
    montar('/registro/colaboradora');

    await user.type(await campoEmail(), 'nueva@mail.com');
    await user.type(screen.getByLabelText(/^Contraseña/), 'corta');
    await siguiente(user, 'Siguiente: tu perfil');

    expect(
      await screen.findByText('La contraseña tiene que tener al menos 8 caracteres.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Contraseña/)).toHaveFocus();
  });

  test('«Siguiente» suma ?paso=2 al historial y el «atrás» del navegador vuelve con lo escrito', async () => {
    const user = userEvent.setup();
    const { router } = montar('/registro/colaboradora');

    await completarCuenta(user);
    await siguiente(user, 'Siguiente: tu perfil');

    // El Stepper mueve el foco en un efecto, después de dibujar el paso nuevo
    const titulo = await tituloDePaso('Paso 2 de 3: Tu perfil');
    await waitFor(() => expect(titulo).toHaveFocus());
    expect(router.state.location.search).toBe('?paso=2');

    await act(() => router.navigate(-1));
    expect(await tituloDePaso('Paso 1 de 3: Tu cuenta')).toBeInTheDocument();
    expect(await campoEmail()).toHaveValue('nueva@mail.com');
  });

  test('un ?paso= que salta pasos sin completar vuelve al primero incompleto', async () => {
    const { router } = montar('/registro/colectivo?paso=3');

    expect(await tituloDePaso('Paso 1 de 3: Tu cuenta')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?paso=1');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  test('sin alias ni nombre y apellido no pasa del perfil', async () => {
    const user = userEvent.setup();
    montar('/registro/colaboradora');

    await completarCuenta(user);
    await avanzar(user, 'Siguiente: tu perfil', 'Paso 2 de 3: Tu perfil');
    await siguiente(user, 'Siguiente: revisar');

    expect(
      await screen.findByText('Completá un alias, o tu nombre y tu apellido.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Alias/)).toHaveFocus();
  });

  test('el borrador se repone al volver, sin la contraseña', async () => {
    const user = userEvent.setup();
    const primera = montar('/registro/colaboradora');
    await completarCuenta(user);
    primera.vista.unmount();

    montar('/registro/colaboradora');

    expect(await campoEmail()).toHaveValue('nueva@mail.com');
    expect(screen.getByLabelText(/^Contraseña/)).toHaveValue('');
  });
});

describe('Registro: crear la cuenta', () => {
  test('quien colabora: revisa el resumen, crea la cuenta y llega a su inicio con el aviso', async () => {
    const user = userEvent.setup();
    const { router } = montar('/registro/colaboradora');

    await completarCuenta(user);
    await avanzar(user, 'Siguiente: tu perfil', 'Paso 2 de 3: Tu perfil');
    await user.type(screen.getByLabelText(/^Alias/), 'nuevadev');
    await user.click(await screen.findByLabelText('Desarrollo web con React'));
    await user.type(screen.getByLabelText(/^Usuario de GitHub/), 'https://github.com/nuevadev');
    await siguiente(user, 'Siguiente: revisar');

    await tituloDePaso('Paso 3 de 3: Revisá y creá');
    const resumen = screen.getByRole('region', { name: 'Tu perfil' });
    expect(within(resumen).getByText('Desarrollo web con React')).toBeInTheDocument();
    // El alias y el usuario de GitHub, ya recortado de la dirección pegada
    expect(within(resumen).getAllByText('nuevadev')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Crear la cuenta' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis postulaciones' })
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/mi-actividad/postulaciones');
    // El toast se anuncia por su región viva (role="status"); el texto visible va aria-hidden. Mis postulaciones
    // tiene otra región viva, la de su carga, así que se busca la que trae el aviso
    const regiones = screen.getAllByRole('status');
    expect(regiones.some((region) => region.textContent.includes('Creaste tu cuenta.'))).toBe(true);
    expect(sessionStorage.length).toBe(0);
  });

  test('un colectivo con ubicación llega a Mis proyectos', async () => {
    const user = userEvent.setup();
    const { router } = montar('/registro/colectivo');

    await completarCuenta(user, 'huerta@sur.org');
    await avanzar(user, 'Siguiente: el colectivo', 'Paso 2 de 3: El colectivo');
    await user.type(screen.getByLabelText(/^Nombre del colectivo/), 'Huerta Sur');
    await user.selectOptions(screen.getByLabelText(/^Tipo de organización/), 'ONG');
    await user.type(screen.getByLabelText(/^Qué hace el colectivo/), 'Una huerta comunitaria');
    await waitFor(() => expect(screen.getByLabelText(/^Provincia/)).toBeEnabled());
    await user.selectOptions(screen.getByLabelText(/^Provincia/), '02');
    await waitFor(() => expect(screen.getByLabelText(/^Localidad/)).toBeEnabled());
    await user.selectOptions(screen.getByLabelText(/^Localidad/), '0200101002');
    await siguiente(user, 'Siguiente: revisar');

    await tituloDePaso('Paso 3 de 3: Revisá y creá');
    expect(screen.getByText('Villa Crespo, Ciudad Autónoma de Buenos Aires')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Crear la cuenta' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis proyectos' })
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/mis-proyectos');
  });

  test('con un email ya registrado no pasa del paso 1: error, enlace y foco en Email', async () => {
    const user = userEvent.setup();
    const { router } = montar('/registro/colaboradora');

    await completarCuenta(user, 'ANA@mail.com');
    await siguiente(user, 'Siguiente: tu perfil');

    expect(await screen.findByText(FRASES_POR_CODIGO.EMAIL_EN_USO)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ingresar con ese email' })).toHaveAttribute(
      'href',
      '/ingresar'
    );
    const email = await campoEmail();
    await waitFor(() => expect(email).toHaveFocus());
    expect(router.state.location.search).toBe('');

    // Con otro email sigue al perfil
    await user.clear(email);
    await user.type(email, 'nueva@mail.com');
    await avanzar(user, 'Siguiente: tu perfil', 'Paso 2 de 3: Tu perfil');
  });

  test('si la consulta del email falla, deja seguir al perfil', async () => {
    const user = userEvent.setup();
    server.use(escenarios.errorDeRed('/api/auth/email-disponible'));
    montar('/registro/colaboradora');

    await completarCuenta(user);
    await avanzar(user, 'Siguiente: tu perfil', 'Paso 2 de 3: Tu perfil');
  });

  test('si otra persona toma el email antes de crear (409), vuelve al paso 1 con el error y el foco en Email', async () => {
    const user = userEvent.setup();
    const { router } = montar('/registro/colaboradora');

    await completarCuenta(user);
    await avanzar(user, 'Siguiente: tu perfil', 'Paso 2 de 3: Tu perfil');
    await user.type(screen.getByLabelText(/^Alias/), 'otra');
    await siguiente(user, 'Siguiente: revisar');
    await tituloDePaso('Paso 3 de 3: Revisá y creá');
    server.use(escenarios.conEstado('/api/auth/registro', 409, { metodo: 'post' }));
    await user.click(screen.getByRole('button', { name: 'Crear la cuenta' }));

    await tituloDePaso('Paso 1 de 3: Tu cuenta');
    expect(router.state.location.search).toBe('?paso=1');
    expect(screen.getByText(FRASES_POR_CODIGO.EMAIL_EN_USO)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ingresar con ese email' })).toBeInTheDocument();
    const email = await campoEmail();
    await waitFor(() => expect(email).toHaveFocus());
  });

  test('si se corta la conexión al crear, no afirma nada y ofrece reintentar o probar ingresar', async () => {
    const user = userEvent.setup();
    montar('/registro/colectivo');

    await completarCuenta(user, 'huerta@sur.org');
    await avanzar(user, 'Siguiente: el colectivo', 'Paso 2 de 3: El colectivo');
    await user.type(screen.getByLabelText(/^Nombre del colectivo/), 'Huerta Sur');
    await user.selectOptions(screen.getByLabelText(/^Tipo de organización/), 'ONG');
    await user.type(screen.getByLabelText(/^Qué hace el colectivo/), 'Una huerta comunitaria');
    await waitFor(() => expect(screen.getByLabelText(/^Provincia/)).toBeEnabled());
    await siguiente(user, 'Siguiente: revisar');
    await tituloDePaso('Paso 3 de 3: Revisá y creá');
    server.use(escenarios.errorDeRed('/api/auth/registro', { metodo: 'post' }));

    await user.click(screen.getByRole('button', { name: 'Crear la cuenta' }));

    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('No sabemos si se creó la cuenta');
    expect(within(aviso).getByRole('button', { name: 'Volver a intentar' })).toBeInTheDocument();
    expect(within(aviso).getByRole('link', { name: 'Probar ingresar' })).toHaveAttribute(
      'href',
      '/ingresar'
    );
  });
});

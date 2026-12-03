import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import ProveedorDeConsultas from '../api/ProveedorDeConsultas.jsx';
import { FRASES, FRASES_POR_CODIGO } from '../lib/errores.js';
import { CLAVE_DE_PRUEBA, entrarComo, escenarios } from '../mocks';
import { server } from '../mocks/server.js';
import { rutas } from '../rutas.jsx';
import SesionProvider from '../sesion/SesionProvider.jsx';

// ScrollRestoration lleva la vista arriba al navegar; jsdom no implementa window.scrollTo.
beforeAll(() => {
  window.scrollTo = vi.fn();
});

// Con la sesión real: GET /auth/yo y POST /auth/login responden los mocks de MSW.
function montar(ruta) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  render(
    <ProveedorDeConsultas>
      <SesionProvider>
        <RouterProvider router={router} />
      </SesionProvider>
    </ProveedorDeConsultas>
  );
  return router;
}

async function completar(user, email, password) {
  await user.type(await screen.findByLabelText(/^Email/), email);
  await user.type(screen.getByLabelText(/^Contraseña/), password);
  await user.click(screen.getByRole('button', { name: 'Ingresar' }));
}

describe('Ingresar', () => {
  test('con datos correctos va al inicio del rol', async () => {
    const user = userEvent.setup();
    const router = montar('/ingresar');

    await completar(user, 'ana@mail.com', CLAVE_DE_PRUEBA);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis postulaciones' })
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/mi-actividad/postulaciones');
  });

  test('con ?volver= interno vuelve a la página de origen', async () => {
    const user = userEvent.setup();
    const router = montar(`/ingresar?volver=${encodeURIComponent('/mis-proyectos/7/equipo')}`);

    await completar(user, 'contacto@comedoralegre.example', CLAVE_DE_PRUEBA);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Equipo y contactos' })
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/mis-proyectos/7/equipo');
  });

  test('un ?volver= a otro sitio se ignora y va al inicio del rol', async () => {
    const user = userEvent.setup();
    const router = montar(`/ingresar?volver=${encodeURIComponent('//sitio-malo.example')}`);

    await completar(user, 'contacto@comedoralegre.example', CLAVE_DE_PRUEBA);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis proyectos' })
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/mis-proyectos');
  });

  test('ADMIN va a /admin', async () => {
    const user = userEvent.setup();
    const router = montar('/ingresar');

    await completar(user, 'admin@codigoavoluntad.example', CLAVE_DE_PRUEBA);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Administración' })
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin');
  });

  test('con 401 avisa, conserva el email y borra la contraseña', async () => {
    const user = userEvent.setup();
    montar('/ingresar');

    await completar(user, 'ana@mail.com', 'otraClave123');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      FRASES_POR_CODIGO.CREDENCIALES_INVALIDAS
    );
    expect(screen.getByLabelText(/^Email/)).toHaveValue('ana@mail.com');
    expect(screen.getByLabelText(/^Contraseña/)).toHaveValue('');
  });

  test('sin conexión avisa con «Reintentar» y conserva lo escrito', async () => {
    const user = userEvent.setup();
    montar('/ingresar');
    server.use(escenarios.errorDeRed('/api/auth/login', { metodo: 'post' }));

    await completar(user, 'ana@mail.com', CLAVE_DE_PRUEBA);

    expect(await screen.findByRole('alert')).toHaveTextContent(FRASES.RED);
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Contraseña/)).toHaveValue(CLAVE_DE_PRUEBA);
  });

  test('con dos errores muestra el resumen arriba y le da el foco', async () => {
    const user = userEvent.setup();
    montar('/ingresar');

    await user.click(await screen.findByRole('button', { name: 'Ingresar' }));

    const resumen = await screen.findByRole('group', {
      name: 'Revisá estos datos antes de seguir',
    });
    expect(resumen).toHaveFocus();
    expect(within(resumen).getByRole('link', { name: 'Escribí tu email.' })).toBeInTheDocument();
    expect(
      within(resumen).getByRole('link', { name: 'Escribí tu contraseña.' })
    ).toBeInTheDocument();
    // Y cada error, también junto a su campo
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute('aria-invalid', 'true');

    await user.click(within(resumen).getByRole('link', { name: 'Escribí tu contraseña.' }));
    expect(screen.getByLabelText(/^Contraseña/)).toHaveFocus();
  });

  test('con un solo error no hay resumen y el foco va a ese campo', async () => {
    const user = userEvent.setup();
    montar('/ingresar');

    await user.type(await screen.findByLabelText(/^Email/), 'ana@mail.com');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('Escribí tu contraseña.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Contraseña/)).toHaveFocus();
    expect(screen.queryByRole('group', { name: /Revisá estos datos/ })).not.toBeInTheDocument();
  });

  test('con sesión, /ingresar redirige al inicio del rol', async () => {
    entrarComo('colectivo');
    const router = montar('/ingresar');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis proyectos' })
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/mis-proyectos');
  });
});

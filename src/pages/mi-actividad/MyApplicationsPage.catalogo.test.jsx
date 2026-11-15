import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import entrada from './MyApplicationsPage.catalogo.jsx';

// La vista de estados de /catalogo (N-205): cada variante dibuja la pantalla real dentro de <MuestraDePantalla>.
// Se prueba que cada estado se ve como dice su descripción, con los encabezados desde <h3> y sin tocar el título
// de la pestaña ni el foco.

// El retiro simulado tarda 1,2 s para que se vea «Retirando postulación…»
const ESPERA = { timeout: 4000 };

const variante = (nombre) => entrada.variantes.find((item) => item.nombre === nombre);
const mostrar = (nombre) => render(<MemoryRouter>{variante(nombre).render()}</MemoryRouter>);

describe('Mis postulaciones en /catalogo', () => {
  test('tiene las once variantes de la pantalla', () => {
    expect(entrada.variantes.map((item) => item.nombre)).toEqual([
      'Con datos',
      'Retiro con error',
      'Varias páginas',
      'Una sola postulación',
      'Vacío',
      'Cargando',
      'Error de red',
      'Error con la lista a la vista',
      'Sin permiso (403)',
      'No existe (404)',
      'Sin sesión (401)',
    ]);
  });

  test('con datos: encabezados desde <h3>, sin <h1> ni <h2>, y el título de la pestaña sin tocar', async () => {
    document.title = 'Catálogo';
    mostrar('Con datos');

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Mis postulaciones' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: '6 postulaciones' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 5 })).toHaveLength(6);
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(document.title).toBe('Catálogo');
  });

  test('con datos: retirar una pendiente la pasa a Cancelada y baja el contador', async () => {
    const user = userEvent.setup();
    mostrar('Con datos');
    await screen.findByText('2 pendientes, 1 aceptada, 1 rechazada, 1 finalizada y 1 cancelada');

    await user.click(screen.getAllByRole('button', { name: /^Retirar postulación a / })[0]);
    const dialogo = await screen.findByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Retirar postulación' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), ESPERA);
    expect(
      await screen.findByText(
        '1 pendiente, 1 aceptada, 1 rechazada, 1 finalizada y 2 canceladas',
        {},
        ESPERA
      )
    ).toBeInTheDocument();
  });

  test('retiro con error: el diálogo sigue abierto con la frase del conflicto', async () => {
    const user = userEvent.setup();
    mostrar('Retiro con error');
    await screen.findByRole('heading', { level: 3, name: 'Mis postulaciones' });

    await user.click(screen.getAllByRole('button', { name: /^Retirar postulación a / })[0]);
    const dialogo = await screen.findByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Retirar postulación' }));

    expect(await within(dialogo).findByRole('alert', {}, ESPERA)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('varias páginas: la página 2 de 3 con su tramo y el paginador', async () => {
    mostrar('Varias páginas');

    expect(
      await screen.findByRole('heading', {
        level: 4,
        name: 'Mostrando 11 a 20 de 24 postulaciones',
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/^En esta página: /)).toBeInTheDocument();
  });

  test('una sola: no hay desplegable de orden', async () => {
    mostrar('Una sola postulación');
    expect(
      await screen.findByRole('heading', { level: 4, name: '1 postulación' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Ordenar por' })).not.toBeInTheDocument();
  });

  test('vacío: dice qué significa y lleva a Explorar proyectos', async () => {
    mostrar('Vacío');
    expect(
      await screen.findByRole('heading', {
        level: 4,
        name: 'Todavía no te postulaste a ningún proyecto',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
  });

  test('cargando: esqueleto con su nombre accesible', async () => {
    mostrar('Cargando');
    expect(
      await screen.findByRole('heading', { level: 3, name: 'Mis postulaciones' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 4 })).not.toBeInTheDocument();
  });

  test('error de red: Banner con «Reintentar», que sigue fallando con la red caída', async () => {
    const user = userEvent.setup();
    mostrar('Error de red');

    expect(await screen.findByText('No pudimos cargar tus postulaciones')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Reintentar' })).not.toHaveAttribute(
        'aria-busy',
        'true'
      )
    );
    expect(screen.getByText('No pudimos cargar tus postulaciones')).toBeInTheDocument();
  });

  test('error con la lista a la vista: el Banner y las tres postulaciones', async () => {
    mostrar('Error con la lista a la vista');

    expect(await screen.findByText('No pudimos cargar tus postulaciones')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: '3 postulaciones' })).toBeInTheDocument();
  });

  test.each([
    ['Sin permiso (403)', 'No tenés permiso para ver tus postulaciones'],
    ['No existe (404)', 'No encontramos tus postulaciones'],
    ['Sin sesión (401)', 'Tu sesión venció'],
  ])('%s: reemplaza a la pantalla con un <h3> y sin mover el foco', async (nombre, titulo) => {
    mostrar(nombre);

    const encabezado = await screen.findByRole('heading', { level: 3, name: titulo });
    expect(encabezado).not.toHaveFocus();
    expect(document.activeElement).toBe(document.body);
  });
});

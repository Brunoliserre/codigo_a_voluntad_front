import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import { salir } from '../../mocks/sesion.js';
import entrada from './Admin.catalogo.jsx';
import { MENSAJES } from './habilidad.js';

// La vista de estados de /catalogo (N-404): cada variante dibuja la pantalla real dentro de <MuestraDePantalla>,
// con la caché precargada. Se prueba que cada estado se ve como dice su descripción.

beforeAll(() => {
  window.scrollTo = vi.fn();
});

const variante = (nombre) => entrada.variantes.find((item) => item.nombre === nombre);
const mostrar = (nombre) => render(<MemoryRouter>{variante(nombre).render()}</MemoryRouter>);

describe('Administración en /catalogo', () => {
  test('dibuja todas las variantes sin romperse', async () => {
    for (const { nombre } of entrada.variantes) {
      const { unmount } = mostrar(nombre);
      expect(await screen.findAllByRole('heading', { level: 3 })).not.toHaveLength(0);
      unmount();
    }
  });

  test('con datos: encabezados desde <h3>, sin <h1> ni <h2>, y el título de la pestaña sin tocar', async () => {
    document.title = 'Catálogo';
    mostrar('Colectivos con datos');

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Administración' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: 'Colectivos' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(document.title).toBe('Catálogo');
  });

  test('varias páginas: contador de tramo de la página pedida', async () => {
    mostrar('Colectivos en varias páginas');
    expect(await screen.findByText('Mostrando 11 a 20 de 25 colectivos')).toBeInTheDocument();
  });

  test('error de red: aviso con «Reintentar» y la frase de la red', async () => {
    mostrar('Colectivos con error de red');
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.getByText(FRASES.RED)).toBeInTheDocument();
  });

  test('alta de una que ya existe: el error va junto al nombre', async () => {
    mostrar('Alta de una habilidad que ya existe');
    const nombre = await screen.findByRole('textbox', { name: /Nombre/ });
    expect(nombre).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(MENSAJES.duplicada)).toBeInTheDocument();
  });

  test('alta con la sesión vencida: «Ingresar de nuevo» vuelve a la sección de habilidades', async () => {
    mostrar('Alta con la sesión vencida');
    const ingresar = await screen.findByRole('link', { name: 'Ingresar de nuevo' });
    expect(ingresar).toHaveAttribute(
      'href',
      `/ingresar?volver=${encodeURIComponent('/admin?seccion=habilidades')}`
    );
    expect(screen.getByText(/lo que escribiste no se guarda/)).toBeInTheDocument();
  });

  test('alta sin permiso: el aviso lleva «Ir al inicio»', async () => {
    mostrar('Alta sin permiso');
    expect(await screen.findByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
  });

  test('alta que se puede probar: crea con la sesión de administración aunque otra muestra la haya cambiado', async () => {
    const user = userEvent.setup();
    mostrar('Alta que se puede probar');
    const nombre = await screen.findByRole('textbox', { name: /Nombre/ });
    // Lo que hacía fallar la variante: la sesión de MSW es global y otra cosa la cierra después de montarse
    salir();

    await user.type(nombre, 'Testing con Cypress');
    await user.type(
      screen.getByRole('textbox', { name: /Qué abarca/ }),
      'Pruebas de punta a punta.'
    );
    await user.click(screen.getByRole('button', { name: 'Agregar habilidad' }));
    await user.click(await screen.findByRole('button', { name: 'Agregar la habilidad' }));

    await waitFor(() =>
      expect(
        screen.getAllByText('Agregaste la habilidad «Testing con Cypress».').length
      ).toBeGreaterThan(0)
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('cambio de nombre abierto: el campo con el nombre actual, sin robar el foco', async () => {
    mostrar('Cambio de nombre abierto');
    const campo = await screen.findByRole('textbox', { name: /Nombre nuevo/ });
    expect(campo).toHaveValue('Accesibilidad web');
    expect(campo).not.toHaveFocus();
    expect(screen.getByRole('button', { name: 'Guardar el nombre' })).toBeInTheDocument();
    // Las demás habilidades siguen con su botón
    expect(
      screen.getByRole('button', { name: 'Editar el nombre de «Bases de datos»' })
    ).toBeInTheDocument();
  });

  test('cambio de nombre a uno que ya existe: el error va junto al campo y lo escrito sigue', async () => {
    mostrar('Cambio de nombre a uno que ya existe');
    const campo = await screen.findByRole('textbox', { name: /Nombre nuevo/ });
    expect(campo).toHaveValue('testing  AUTOMATIZADO');
    await waitFor(() => expect(campo).toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getByText(MENSAJES.duplicadaAlRenombrar)).toBeInTheDocument();
  });

  test('cambio de nombre que se puede probar: guarda con la sesión de administración aunque otra muestra la haya cambiado', async () => {
    const user = userEvent.setup();
    mostrar('Cambio de nombre que se puede probar');
    await user.click(
      await screen.findByRole('button', { name: 'Editar el nombre de «Bases de datos»' })
    );
    salir();

    const campo = screen.getByRole('textbox', { name: /Nombre nuevo/ });
    await user.clear(campo);
    await user.type(campo, 'Bases de datos relacionales');
    await user.click(screen.getByRole('button', { name: 'Guardar el nombre' }));
    await user.click(await screen.findByRole('button', { name: 'Cambiar el nombre' }));

    await waitFor(() =>
      expect(
        screen.getAllByText(
          'Cambiaste el nombre de «Bases de datos» a «Bases de datos relacionales».'
        ).length
      ).toBeGreaterThan(0)
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('sin permiso: la pantalla entera se reemplaza', async () => {
    mostrar('Sin permiso');
    expect(await screen.findByRole('heading', { level: 3, name: /permiso/ })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Secciones de administración' })).toBeNull();
  });

  test('sección que no existe: abre Colectivos con la navegación a la vista', async () => {
    mostrar('Sección que no existe');
    const nav = await screen.findByRole('navigation', { name: 'Secciones de administración' });
    expect(within(nav).getByRole('link', { name: 'Colectivos' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });
});

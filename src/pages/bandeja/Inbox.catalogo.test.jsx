import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import entrada from './Inbox.catalogo.jsx';

// Cada variante de /catalogo se monta sola, como en Catalog.jsx (<MuestraDePantalla> trae su propio router, su
// QueryClient y su sesión), y muestra lo suyo aunque las demás ya hayan registrado sus escenarios: no dependen del
// orden.
const CASOS = {
  'Con datos': () => screen.findByText('2 mensajes sin leer'),
  'Con varias páginas': () => screen.findByText('Mostrando 1 a 10 de 14 mensajes'),
  Vacío: () => screen.findByRole('heading', { name: 'Todavía no recibiste mensajes' }),
  Cargando: () => screen.findByRole('heading', { name: 'Mensajes' }),
  'Error de red': () => screen.findByText(FRASES.RED),
  'Sin permiso (403)': () =>
    screen.findByRole('heading', { name: 'No tenés permiso para ver esta bandeja' }),
  'No existe (404)': () => screen.findByRole('heading', { name: 'No encontramos tu bandeja' }),
  'Sesión vencida (401)': () => screen.findByRole('heading', { name: 'Tu sesión venció' }),
  'Sin sesión': () => screen.findByRole('heading', { name: 'Ingresá para ver tus mensajes' }),
  'Cuenta de un colectivo': () =>
    screen.findByRole('heading', { name: 'Tu cuenta no tiene bandeja de mensajes' }),
  'Falla al marcar como leído': () => screen.findByText('2 mensajes sin leer'),
  'Falla al marcar como no leído': () => screen.findByText('2 mensajes sin leer'),
};

function montar(variante) {
  const { render: Variante } = variante;
  return render(<Variante />);
}

describe('Bandeja en /catalogo', () => {
  test('tiene una variante por cada estado', () => {
    expect(entrada.grupo).toBe('Pantallas');
    expect(entrada.variantes.map((v) => v.nombre)).toEqual(Object.keys(CASOS));
  });

  test.each(entrada.variantes.map((v) => [v.nombre, v]))(
    '«%s» se dibuja',
    async (nombre, variante) => {
      montar(variante);
      expect(await CASOS[nombre]()).toBeInTheDocument();
    }
  );

  test('dentro de la muestra el título baja a <h3> y no pisa el título de la pestaña', async () => {
    document.title = 'Catálogo';
    montar(entrada.variantes.find((v) => v.nombre === 'Con datos'));
    expect(await screen.findByRole('heading', { level: 3, name: 'Mensajes' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(await screen.findByText('2 mensajes sin leer')).toBeInTheDocument();
    expect(document.title).toBe('Catálogo');
  });

  test('«Con varias páginas»: el paginador cambia la página de la muestra', async () => {
    montar(entrada.variantes.find((v) => v.nombre === 'Con varias páginas'));
    expect(await screen.findByText('Mostrando 1 a 10 de 14 mensajes')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: /2/ }));
    expect(await screen.findByText('Mostrando 11 a 14 de 14 mensajes')).toBeInTheDocument();
  });

  test('«Cargando» deja la región ocupada y «Falla al marcar como leído» avisa al abrir uno sin leer', async () => {
    const cargando = montar(entrada.variantes.find((v) => v.nombre === 'Cargando'));
    await waitFor(() =>
      expect(cargando.container.querySelector('[aria-busy="true"]')).not.toBeNull()
    );
    cargando.unmount();

    montar(entrada.variantes.find((v) => v.nombre === 'Falla al marcar como leído'));
    const lista = await screen.findByRole('list', { name: 'Mensajes recibidos' });
    await userEvent.click(within(lista).getAllByRole('button', { name: /Sin leer/ })[0]);
    expect(await screen.findByText('No pudimos marcar el mensaje como leído')).toBeInTheDocument();
  });

  test('«Falla al marcar como no leído» avisa, deja el mensaje leído y el foco en el botón', async () => {
    montar(entrada.variantes.find((v) => v.nombre === 'Falla al marcar como no leído'));
    const lista = await screen.findByRole('list', { name: 'Mensajes recibidos' });
    const leidos = within(lista)
      .getAllByRole('button', { expanded: false })
      .filter((fila) => !/Sin leer/.test(fila.textContent));
    await userEvent.click(leidos[0]);
    const boton = screen.getByRole('button', { name: /^Marcar como no leído/ });
    await userEvent.click(boton);

    expect(
      await screen.findByText('No pudimos marcar el mensaje como no leído')
    ).toBeInTheDocument();
    expect(boton).toHaveFocus();
    expect(screen.getByText('2 mensajes sin leer')).toBeInTheDocument();
  });
});

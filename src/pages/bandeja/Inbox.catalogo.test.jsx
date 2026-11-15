import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import ProveedorDeConsultas from '../../api/ProveedorDeConsultas.jsx';
import { FRASES } from '../../lib/errores.js';
import entrada from './Inbox.catalogo.jsx';

// Cada variante de /catalogo se monta sola, como en Catalog.jsx (con su propio QueryClient), y muestra lo suyo
// aunque las demás ya hayan registrado sus escenarios: no dependen del orden.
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
};

function montar(variante) {
  const { render: Variante } = variante;
  return render(
    <MemoryRouter>
      <ProveedorDeConsultas>
        <Variante />
      </ProveedorDeConsultas>
    </MemoryRouter>
  );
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
});

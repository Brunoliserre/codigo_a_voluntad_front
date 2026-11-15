import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { server } from '../../mocks/server.js';
import entrada from './ProjectView.catalogo.jsx';

// La vista de estados de /catalogo no sale a la red: cada variante es una MuestraDePantalla con su caché precargada.

const TITULOS = {
  'Con datos': 'Sistema de turnos para el comedor',
  'Con sesión de una persona colaboradora': 'Mapa de huertas comunitarias',
  'Búsqueda cerrada': 'Catálogo compartido de bibliotecas populares',
  'Búsqueda vencida': 'Registro de donaciones',
  'Proyecto finalizado': 'Portal de la cooperativa',
  'Proyecto pausado': 'Alertas de calidad del agua',
  'Vista del colectivo dueño': 'Sistema de turnos para el comedor',
  Vacío: 'Tablero de la feria de la vendimia',
  'Datos incompletos': 'Sistema de turnos para el comedor',
  Cargando: 'Cargando el proyecto',
  'Error de red': 'No pudimos cargar este proyecto',
  'Sin permiso (403)': 'No tenés permiso para ver este proyecto',
  'No existe (404)': 'No encontramos este proyecto',
};

let pedidos = [];
const anotar = ({ request }) => pedidos.push(request.url);

beforeEach(() => {
  pedidos = [];
  server.events.on('request:start', anotar);
});
afterEach(() => {
  server.events.removeListener('request:start', anotar);
});

describe('vista de estados de la página de proyecto', () => {
  test('es una entrada de «Pantallas» con una variante por estado', () => {
    expect(entrada.grupo).toBe('Pantallas');
    expect(entrada.variantes.map((v) => v.nombre)).toEqual(Object.keys(TITULOS));
  });

  test.each(entrada.variantes.map((v) => [v.nombre, v]))(
    '«%s» se dibuja sin pedir nada a la red, con el título un nivel debajo de la vista',
    async (nombre, variante) => {
      const Render = variante.render;
      render(
        <MemoryRouter initialEntries={['/catalogo/project-view']}>
          <Render />
        </MemoryRouter>
      );
      expect(
        await screen.findByRole('heading', { level: 3, name: TITULOS[nombre] })
      ).toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
      expect(document.title).not.toContain(TITULOS[nombre]);
      expect(pedidos).toEqual([]);
    }
  );

  test('los encabezados de la pantalla bajan dos niveles dentro de la muestra', async () => {
    const Render = entrada.variantes.find((v) => v.nombre === 'Con datos').render;
    render(<Render />);
    await screen.findByRole('heading', { level: 3, name: TITULOS['Con datos'] });
    expect(screen.getByRole('heading', { level: 4, name: 'Perfiles' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 5,
        name: 'Desarrollo de la interfaz de reserva con React',
      })
    ).toBeInTheDocument();
  });
});

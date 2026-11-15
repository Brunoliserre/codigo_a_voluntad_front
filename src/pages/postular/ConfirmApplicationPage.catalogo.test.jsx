import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import { renderConQuery } from '../../test/conQuery.jsx';
import entrada from './ConfirmApplicationPage.catalogo.jsx';

/*
 * Humo de la vista de estados: cada variante se dibuja sola (sin las demás y en cualquier orden) y muestra lo
 * suyo. En /catalogo los handlers van al worker de MSW; acá el worker es el server de Vitest, y cargar.js no
 * arranca nada (Catalog lo hace en el navegador).
 */
vi.mock('../../catalogo/cargar.js', () => ({ mocks: { arrancar: async () => {} } }));
vi.mock('../../mocks/browser.js', async () => {
  const { server } = await import('../../mocks/server.js');
  return { worker: { use: (...handlers) => server.use(...handlers) } };
});

const NOMBRES = entrada.variantes.map((variante) => variante.nombre);
const dibujar = (nombre) => {
  const { render: Variante } = entrada.variantes.find((variante) => variante.nombre === nombre);
  return renderConQuery(
    <MemoryRouter>
      <Variante />
    </MemoryRouter>
  );
};

describe('vista de estados de la confirmación de postulación', () => {
  test('es una entrada del grupo Pantallas, con una variante por estado y nombres distintos', () => {
    expect(entrada.grupo).toBe('Pantallas');
    expect(entrada.titulo).toBe('Confirmación de postulación');
    expect(new Set(NOMBRES).size).toBe(NOMBRES.length);
    expect(NOMBRES).toEqual(
      expect.arrayContaining([
        'Con datos',
        'Cargando',
        'Error de red',
        'Sin permiso (403)',
        'No existe (404)',
        'Sin sesión',
      ])
    );
  });

  test('con datos: el envío simulado llega a «Postulación enviada»', async () => {
    const user = userEvent.setup();
    dibujar('Con datos');

    await user.click(
      await screen.findByRole('button', {
        name: 'Postularme a Tablero de puestos para pantalla grande',
      })
    );

    expect(await screen.findByRole('region', { name: 'Postulación enviada' })).toBeInTheDocument();
  });

  test('cargando: el título está y no aparece el formulario', async () => {
    dibujar('Cargando');

    expect(
      await screen.findByRole('heading', { name: 'Confirmación de postulación' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Postularme a/ })).not.toBeInTheDocument();
  });

  test.each([
    ['Error de red', () => screen.findByRole('alert')],
    ['Sin permiso (403)', () => screen.findByText('No tenés permiso para ver esta página')],
    ['No existe (404)', () => screen.findByText('No encontramos este proyecto')],
    ['Sesión vencida (401)', () => screen.findAllByText('Tu sesión venció')],
    [
      'Vacío: el perfil no existe',
      () => screen.findByRole('region', { name: 'No encontramos ese perfil' }),
    ],
    ['Sin sesión', () => screen.findByRole('link', { name: 'Ingresar' })],
    ['Cuenta de colectivo', () => screen.findByText('Esta cuenta no puede postularse')],
  ])('%s: muestra su estado', async (nombre, esperar) => {
    dibujar(nombre);
    expect(await esperar()).toBeTruthy();
  });

  test.each([
    ['Cupo completo', 'Este perfil tiene el cupo completo'],
    ['Búsqueda cerrada', 'La búsqueda de este proyecto está cerrada'],
    ['Convocatoria vencida', /^La convocatoria cerró el /],
    ['Proyecto pausado', 'Este proyecto está pausado'],
    ['Proyecto cancelado', 'Este proyecto fue cancelado'],
    ['Proyecto finalizado', 'Este proyecto ya finalizó'],
  ])('%s: avisa por qué no se puede postular y no hay botón', async (nombre, titulo) => {
    dibujar(nombre);

    expect(await screen.findByRole('group', { name: titulo })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Postularme a/ })).not.toBeInTheDocument();
  });

  test.each([
    ['Ya hay una postulación en curso', 'Ya tenés una postulación para este perfil'],
    ['Habilidades que no alcanzan', 'Tus habilidades no cubren las de este perfil'],
    ['Corte al enviar', 'No pudimos confirmar tu postulación'],
  ])('%s: al tocar el botón aparece su aviso', async (nombre, titulo) => {
    const user = userEvent.setup();
    dibujar(nombre);

    await user.click(await screen.findByRole('button', { name: /^Postularme a/ }));

    expect(await screen.findByRole('group', { name: titulo })).toBeInTheDocument();
  });
});

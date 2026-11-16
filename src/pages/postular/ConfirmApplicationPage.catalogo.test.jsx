import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { muestrasConHandlers } from '../../catalogo/mocksDeMuestra.js';
import entrada from './ConfirmApplicationPage.catalogo.jsx';

/*
 * Humo de la vista de estados: cada variante se dibuja sola (sin las demás y en cualquier orden) y muestra lo
 * suyo. Cada una va dentro de <MuestraDePantalla>, que trae su router, su caché, su sesión y sus handlers; en
 * Vitest los handlers van al server de src/mocks/server.js.
 */

const NOMBRES = entrada.variantes.map((variante) => variante.nombre);
const dibujar = (nombre) => {
  const { render: Variante } = entrada.variantes.find((variante) => variante.nombre === nombre);
  return render(<Variante />);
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
      await screen.findByRole('heading', { level: 3, name: 'Confirmación de postulación' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Postularme a/ })).not.toBeInTheDocument();
  });

  test.each([
    ['Error de red', () => screen.findByRole('alert')],
    ['Sin permiso (403)', () => screen.findByText('No tenés permiso para ver este proyecto')],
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

  test('dentro de la muestra los encabezados bajan dos niveles, sin tocar el foco ni la pestaña', async () => {
    document.title = 'Catálogo';
    dibujar('Con datos');

    const boton = await screen.findByRole('button', { name: /^Postularme a/ });

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Confirmación de postulación' })
    ).toBeVisible();
    expect(screen.getByRole('heading', { level: 4, name: 'Resumen del perfil' })).toBeVisible();
    expect(
      screen.getByRole('heading', { level: 4, name: 'Qué se comparte y cuándo' })
    ).toBeVisible();
    expect(document.title).toBe('Catálogo');
    expect(document.activeElement).toBe(document.body);
    expect(boton).not.toHaveFocus();
  });

  test('con datos: las habilidades del resumen son listas de chips', async () => {
    dibujar('Con datos');
    const resumen = await screen.findByRole('region', { name: 'Resumen del perfil' });

    const pide = within(resumen).getByRole('list', { name: 'Habilidades que pide' });
    expect(
      within(pide)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual(['Desarrollo web con React', 'Diseño UX/UI']);
  });

  test('los handlers de una variante se dan de baja al desmontarla', async () => {
    const { unmount } = dibujar('Corte al enviar');
    await screen.findByRole('button', { name: /^Postularme a/ });
    expect(muestrasConHandlers()).toBe(1);

    unmount();

    await waitFor(() => expect(muestrasConHandlers()).toBe(0));
  });
});

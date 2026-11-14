import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import catalogo from './LogroList.catalogo.jsx';
import LogroList from './LogroList.jsx';
import { avanceDeLogros, leerPorcentaje, ordenarLogros } from './logros.js';

const proyecto = (id) => proyectoDTO(db.proyectos.find((p) => p.id === id));
const turnos = proyecto(ID.proyecto.turnos);

const campoDescripcion = () => screen.getByRole('textbox', { name: /Qué se logró/ });
const campoPorcentaje = () => screen.getByRole('textbox', { name: /Avance del proyecto/ });

describe('LogroList', () => {
  test('lista los logros del más viejo al más nuevo, con avance y fecha en texto', () => {
    render(<LogroList logros={[...turnos.logros].reverse()} />);

    const lista = screen.getByRole('list', { name: '2 logros cumplidos' });
    const items = within(lista).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Maqueta navegable validada con diez familias del barrio');
    expect(items[0]).toHaveTextContent('Avance al 20 %');
    expect(items[0]).toHaveTextContent('12 de agosto de 2026');
    expect(items[1]).toHaveTextContent('Avance al 45 %');
  });

  test('el progreso total va en texto y en una barra con nombre', () => {
    render(<LogroList logros={turnos.logros} porcentajeActual={turnos.porcentajeActual} />);

    expect(screen.getByText('45 %')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Avance' })).toHaveAttribute(
      'aria-valuenow',
      '45'
    );
  });

  test('sin logros lo dice y no dibuja una lista ni una barra vacías', () => {
    render(<LogroList logros={[]} />);

    expect(screen.getByText('Todavía no hay logros cargados.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  test('sin onAgregar es de solo lectura: no hay formulario', () => {
    render(<LogroList logros={turnos.logros} />);
    expect(screen.queryByRole('form')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('alta: los errores se ven junto al campo y el foco va al primero', async () => {
    const user = userEvent.setup();
    const onAgregar = vi.fn();
    render(<LogroList logros={turnos.logros} onAgregar={onAgregar} />);

    expect(screen.getByRole('form', { name: 'Cargar un logro' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Agregar logro' }));

    expect(onAgregar).not.toHaveBeenCalled();
    expect(campoDescripcion()).toHaveAttribute('aria-invalid', 'true');
    expect(campoDescripcion()).toHaveAccessibleDescription(/Escribí qué se logró\./);
    expect(campoPorcentaje()).toHaveAccessibleDescription(/número de 0 a 100/);
    expect(campoDescripcion()).toHaveFocus();
  });

  test('alta: un porcentaje fuera de rango se marca y no se envía', async () => {
    const user = userEvent.setup();
    const onAgregar = vi.fn();
    render(<LogroList logros={turnos.logros} onAgregar={onAgregar} />);

    await user.type(campoDescripcion(), 'Reporte mensual');
    await user.type(campoPorcentaje(), '140');
    await user.keyboard('{Enter}');

    expect(onAgregar).not.toHaveBeenCalled();
    expect(campoPorcentaje()).toHaveAttribute('aria-invalid', 'true');
    expect(campoPorcentaje()).toHaveFocus();
  });

  test('alta con teclado: avisa por callback con el cuerpo de la API y vacía el formulario', async () => {
    const user = userEvent.setup();
    const onAgregar = vi.fn().mockResolvedValue(undefined);
    render(<LogroList logros={turnos.logros} onAgregar={onAgregar} />);

    await user.tab();
    expect(campoDescripcion()).toHaveFocus();
    await user.keyboard('  Reporte mensual para el municipio ');
    await user.tab();
    await user.keyboard('62,5');
    await user.keyboard('{Enter}');

    expect(onAgregar).toHaveBeenCalledWith({
      descripcion: 'Reporte mensual para el municipio',
      porcentajeConcrecion: 62.5,
    });
    expect(campoDescripcion()).toHaveValue('');
    expect(campoPorcentaje()).toHaveValue('');
  });

  test('alta: si la pantalla falla, lo escrito no se pierde', async () => {
    const user = userEvent.setup();
    const onAgregar = vi.fn().mockRejectedValue(new Error('red'));
    render(<LogroList logros={turnos.logros} onAgregar={onAgregar} />);

    await user.type(campoDescripcion(), 'Reporte mensual');
    await user.type(campoPorcentaje(), '60');
    await user.click(screen.getByRole('button', { name: 'Agregar logro' }));

    expect(onAgregar).toHaveBeenCalledTimes(1);
    expect(campoDescripcion()).toHaveValue('Reporte mensual');
  });

  test('mientras agrega, el botón queda ocupado y no vuelve a enviar', async () => {
    const user = userEvent.setup();
    const onAgregar = vi.fn();
    render(<LogroList logros={turnos.logros} onAgregar={onAgregar} agregando />);

    await user.type(campoDescripcion(), 'Reporte mensual');
    await user.type(campoPorcentaje(), '60');
    const boton = screen.getByRole('button', { name: 'Agregando logro…' });
    expect(boton).toHaveAttribute('aria-busy', 'true');
    await user.click(boton);
    expect(onAgregar).not.toHaveBeenCalled();
  });

  test('ayudantes: orden y avance', () => {
    expect(avanceDeLogros([])).toBe(0);
    expect(avanceDeLogros([...turnos.logros].reverse())).toBe(45);
    expect(leerPorcentaje('42,5')).toBe(42.5);
    expect(leerPorcentaje('-3')).toBeNull();
    expect(leerPorcentaje('abc')).toBeNull();
    expect(ordenarLogros(turnos.logros).map((l) => l.porcentajeConcrecion)).toEqual([20, 45]);
  });

  test('toda variante del catálogo se monta', () => {
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { unmount } = render(<Muestra />);
      expect(screen.getByText(/^Avance$/)).toBeInTheDocument();
      unmount();
    }
  });
});

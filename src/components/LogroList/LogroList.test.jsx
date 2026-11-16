import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import catalogo from './LogroList.catalogo.jsx';
import LogroList from './LogroList.jsx';
import { avanceDeLogros, leerPorcentaje, ordenarLogros } from './logros.js';

const logro = (id, porcentajeConcrecion, fecha) => ({
  id,
  descripcion: `Logro ${id}`,
  porcentajeConcrecion,
  fecha,
});

const proyecto = (id) => proyectoDTO(db.proyectos.find((p) => p.id === id));
const turnos = proyecto(ID.proyecto.turnos);

const campoDescripcion = () => screen.getByRole('textbox', { name: /Qué se logró/ });
const campoPorcentaje = () => screen.getByRole('textbox', { name: /Avance del proyecto/ });

describe('LogroList', () => {
  test('lista los logros del más nuevo al más viejo (orden de carga), con fecha y avance en texto', () => {
    render(<LogroList logros={turnos.logros} />);

    const lista = screen.getByRole('list', { name: '2 logros cumplidos' });
    const items = within(lista).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('El proyecto llegó al 45 %');
    expect(items[1]).toHaveTextContent('Maqueta navegable validada con diez familias del barrio');
    expect(items[1]).toHaveTextContent('12 de agosto de 2026');
    expect(items[1]).toHaveTextContent('El proyecto llegó al 20 %');
  });

  test('el logro recién cargado aparece arriba', () => {
    const { rerender } = render(<LogroList logros={turnos.logros} />);
    rerender(<LogroList logros={[...turnos.logros, logro('nuevo', 60, '2026-11-12')]} />);

    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('Logro nuevo');
  });

  test('el avance es el del último logro cargado, aunque su fecha sea más vieja', () => {
    // Cargado último pero con fecha vieja (80 %); otro anterior con fecha de hoy (40 %).
    const logros = [logro('a', 40, '2026-11-10'), logro('b', 80, '2026-01-05')];
    render(<LogroList logros={logros} />);

    expect(screen.getByRole('progressbar', { name: 'Avance' })).toHaveAttribute(
      'aria-valuenow',
      '80'
    );
    expect(screen.getByText(/Según el último logro/)).toHaveTextContent(
      'Según el último logro, del 5 de enero de 2026.'
    );
    expect(avanceDeLogros(logros)).toBe(80);
  });

  test('logros en null cuenta como sin logros', () => {
    render(<LogroList logros={null} />);
    expect(screen.getByText('todavía sin logros cargados.', { exact: false })).toBeInTheDocument();
    expect(ordenarLogros(null)).toEqual([]);
    expect(avanceDeLogros(null)).toBe(0);
  });

  test('accionesDe dibuja las acciones de cada logro', () => {
    render(
      <LogroList
        logros={turnos.logros}
        accionesDe={(l) => <button type="button">Corregir el logro {l.descripcion}</button>}
      />
    );

    expect(
      screen.getByRole('button', {
        name: 'Corregir el logro Maqueta navegable validada con diez familias del barrio',
      })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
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

    expect(screen.getByText('todavía sin logros cargados.', { exact: false })).toBeInTheDocument();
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
    expect(campoPorcentaje()).toHaveAccessibleDescription(
      /Indicá el avance con un número de 0 a 100\./
    );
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

  test('alta: «Fecha (opcional)» es un campo de fecha con etiqueta visible; si se completa, va en el cuerpo', async () => {
    const user = userEvent.setup();
    const onAgregar = vi.fn().mockResolvedValue(undefined);
    render(<LogroList logros={turnos.logros} onAgregar={onAgregar} />);

    const fecha = screen.getByLabelText('Fecha (opcional)');
    expect(fecha).toHaveAttribute('type', 'date');
    expect(fecha).toHaveAccessibleDescription('Si la dejás vacía, se usa la de hoy.');

    await user.type(campoDescripcion(), 'Reporte mensual');
    await user.type(campoPorcentaje(), '60');
    await user.type(fecha, '2026-11-10');
    await user.click(screen.getByRole('button', { name: 'Agregar logro' }));

    expect(onAgregar).toHaveBeenCalledWith({
      descripcion: 'Reporte mensual',
      porcentajeConcrecion: 60,
      fecha: '2026-11-10',
    });
    expect(fecha).toHaveValue('');
  });

  test('alta: una fecha que no se puede leer se marca y no se envía', async () => {
    const user = userEvent.setup();
    const onAgregar = vi.fn();
    render(<LogroList logros={turnos.logros} onAgregar={onAgregar} />);

    const fecha = screen.getByLabelText('Fecha (opcional)');
    Object.defineProperty(fecha, 'validity', { value: { badInput: true } });
    await user.type(campoDescripcion(), 'Reporte mensual');
    await user.type(campoPorcentaje(), '60');
    await user.click(screen.getByRole('button', { name: 'Agregar logro' }));

    expect(onAgregar).not.toHaveBeenCalled();
    expect(fecha).toHaveAttribute('aria-invalid', 'true');
    expect(fecha).toHaveAccessibleDescription(/Revisá la fecha\./);
    expect(fecha).toHaveFocus();
  });

  test('alta: el error de un campo se quita apenas se corrige', async () => {
    const user = userEvent.setup();
    render(<LogroList logros={turnos.logros} onAgregar={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Agregar logro' }));
    expect(campoDescripcion()).toHaveAttribute('aria-invalid', 'true');
    expect(campoPorcentaje()).toHaveAttribute('aria-invalid', 'true');

    await user.type(campoDescripcion(), 'R');
    expect(campoDescripcion()).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText(/Escribí qué se logró\./)).toBeNull();
    // el otro campo sigue con su error hasta que se corrija
    expect(campoPorcentaje()).toHaveAttribute('aria-invalid', 'true');
    await user.type(campoPorcentaje(), '5');
    expect(campoPorcentaje()).not.toHaveAttribute('aria-invalid');
  });

  test('alta: un porcentaje menor que el avance actual avisa sin bloquear ni marcar error', async () => {
    const user = userEvent.setup();
    const onAgregar = vi.fn().mockResolvedValue(undefined);
    render(<LogroList logros={turnos.logros} onAgregar={onAgregar} />);

    await user.type(campoDescripcion(), 'Reporte mensual');
    await user.type(campoPorcentaje(), '30');

    expect(campoPorcentaje()).not.toHaveAttribute('aria-invalid');
    expect(campoPorcentaje()).toHaveAccessibleDescription(
      /Es menos que el avance actual \(45\s%\)\. Si lo guardás, el avance del proyecto baja a 30\s%\./
    );
    await user.click(screen.getByRole('button', { name: 'Agregar logro' }));
    expect(onAgregar).toHaveBeenCalledTimes(1);

    // con un porcentaje mayor, el aviso no va
    await user.type(campoDescripcion(), 'Otro');
    await user.type(campoPorcentaje(), '70');
    expect(campoPorcentaje()).not.toHaveAccessibleDescription(/Es menos/);
  });

  test('alta: sin pasar `agregando`, dos Enter seguidos no crean dos logros', async () => {
    const user = userEvent.setup();
    let resolver;
    const onAgregar = vi.fn(() => new Promise((r) => (resolver = r)));
    render(<LogroList logros={turnos.logros} onAgregar={onAgregar} />);

    await user.type(campoDescripcion(), 'Reporte mensual');
    await user.type(campoPorcentaje(), '60');
    await user.keyboard('{Enter}{Enter}');

    expect(onAgregar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Agregando logro…' })).toHaveAttribute(
      'aria-busy',
      'true'
    );

    resolver();
    expect(await screen.findByRole('button', { name: 'Agregar logro' })).toBeInTheDocument();
    expect(campoDescripcion()).toHaveValue('');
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
    expect(avanceDeLogros(turnos.logros)).toBe(45);
    expect(leerPorcentaje('42,5')).toBe(42.5);
    expect(leerPorcentaje('-3')).toBeNull();
    expect(leerPorcentaje('abc')).toBeNull();
    expect(ordenarLogros(turnos.logros).map((l) => l.porcentajeConcrecion)).toEqual([45, 20]);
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

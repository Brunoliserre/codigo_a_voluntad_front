import { act, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import Skeleton from './Skeleton.jsx';
import useRetraso from './useRetraso.js';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function avanzar(ms) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('useRetraso', () => {
  test('pasa a true recién cuando la espera cumple el retraso', () => {
    const { result } = renderHook(() => useRetraso(true, 300));

    expect(result.current).toBe(false);
    avanzar(299);
    expect(result.current).toBe(false);
    avanzar(1);
    expect(result.current).toBe(true);
  });

  test('si la espera termina antes, nunca se muestra', () => {
    const { result, rerender } = renderHook(({ activo }) => useRetraso(activo, 300), {
      initialProps: { activo: true },
    });

    avanzar(200);
    rerender({ activo: false });
    avanzar(1000);

    expect(result.current).toBe(false);
  });

  test('una espera nueva vuelve a empezar de cero', () => {
    const { result, rerender } = renderHook(({ activo }) => useRetraso(activo, 300), {
      initialProps: { activo: true },
    });
    avanzar(300);
    expect(result.current).toBe(true);

    rerender({ activo: false });
    expect(result.current).toBe(false);

    rerender({ activo: true });
    expect(result.current).toBe(false);
    avanzar(300);
    expect(result.current).toBe(true);
  });
});

describe('Skeleton', () => {
  test('la región queda ocupada desde el primer momento, pero el esqueleto espera 300 ms', () => {
    const { container } = render(<Skeleton etiqueta="Cargando proyectos…" />);
    const region = container.querySelector('[aria-busy]');

    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Cargando proyectos…')).not.toBeInTheDocument();
    expect(container.querySelector('ul')).not.toBeInTheDocument();

    avanzar(299);
    expect(screen.queryByText('Cargando proyectos…')).not.toBeInTheDocument();

    avanzar(1);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando proyectos…');
    expect(container.querySelector('ul')).toBeInTheDocument();
  });

  test('una respuesta rápida no muestra nada y entrega el contenido', () => {
    const { container, rerender } = render(
      <Skeleton cargando etiqueta="Cargando proyectos…">
        <p>Tres proyectos</p>
      </Skeleton>
    );

    avanzar(100);
    rerender(
      <Skeleton cargando={false} etiqueta="Cargando proyectos…">
        <p>Tres proyectos</p>
      </Skeleton>
    );
    avanzar(1000);

    expect(container.querySelector('[aria-busy]')).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByText('Tres proyectos')).toBeInTheDocument();
    expect(screen.queryByText('Cargando proyectos…')).not.toBeInTheDocument();
  });

  test('mientras carga no muestra el contenido y al terminar desaparece el esqueleto', () => {
    const { container, rerender } = render(
      <Skeleton cargando etiqueta="Cargando proyectos…">
        <p>Tres proyectos</p>
      </Skeleton>
    );
    avanzar(500);

    expect(screen.queryByText('Tres proyectos')).not.toBeInTheDocument();
    expect(screen.getByText('Cargando proyectos…')).toBeInTheDocument();

    rerender(
      <Skeleton cargando={false} etiqueta="Cargando proyectos…">
        <p>Tres proyectos</p>
      </Skeleton>
    );

    expect(screen.getByText('Tres proyectos')).toBeInTheDocument();
    expect(screen.queryByText('Cargando proyectos…')).not.toBeInTheDocument();
    expect(container.querySelector('ul')).not.toBeInTheDocument();
  });

  test('las formas son decorativas: quedan ocultas a los lectores de pantalla', () => {
    const { container } = render(<Skeleton etiqueta="Cargando…" forma="lista" cantidad={3} />);
    avanzar(300);

    const lista = container.querySelector('ul');
    expect(lista).toHaveAttribute('aria-hidden', 'true');
    expect(lista.children).toHaveLength(3);
  });

  test.each([
    ['lista', 4, 'ul'],
    ['tarjeta', undefined, '[aria-hidden="true"]'],
    ['lineas', 5, '[aria-hidden="true"]'],
  ])('forma %s', (forma, cantidad, selector) => {
    const { container } = render(
      <Skeleton etiqueta="Cargando…" forma={forma} cantidad={cantidad} />
    );
    avanzar(300);

    const forma_ = container.querySelector(selector);
    expect(forma_).toBeInTheDocument();
    if (forma === 'lista') expect(forma_.children).toHaveLength(4);
    if (forma === 'lineas') expect(forma_.children).toHaveLength(5);
    if (forma === 'tarjeta') expect(forma_.children).toHaveLength(4);
  });

  test('con detalle, la etiqueta y el detalle se ven una vez pasado el retraso', () => {
    render(
      <Skeleton
        etiqueta="Cargando el proyecto…"
        detalle="Si es la primera visita del día, puede tardar un poco más. No hace falta recargar."
      />
    );
    avanzar(300);

    const estado = screen.getByRole('status');
    expect(estado).toHaveTextContent('Cargando el proyecto…');
    expect(estado).toHaveTextContent('No hace falta recargar.');
    expect(estado).not.toHaveClass('visually-hidden');
  });

  test('sin detalle, el texto es solo para lectores de pantalla', () => {
    render(<Skeleton etiqueta="Cargando proyectos…" />);
    avanzar(300);

    expect(screen.getByRole('status')).toHaveClass('visually-hidden');
  });

  test('el status no está adentro de la región ocupada (aria-busy)', () => {
    const { container } = render(<Skeleton etiqueta="Cargando proyectos…" />);
    avanzar(300);

    const ocupada = container.querySelector('[aria-busy="true"]');
    const estado = screen.getByRole('status');
    expect(estado).toHaveTextContent('Cargando proyectos…');
    expect(ocupada).not.toContainElement(estado);
  });

  test('el status tampoco queda adentro de la región ocupada con detalle visible', () => {
    const { container } = render(<Skeleton etiqueta="Cargando…" detalle="Puede tardar un poco." />);
    avanzar(300);

    expect(container.querySelector('[aria-busy]')).not.toContainElement(screen.getByRole('status'));
  });

  test('el retraso se puede cambiar', () => {
    render(<Skeleton etiqueta="Cargando…" retraso={1000} />);

    avanzar(999);
    expect(screen.queryByText('Cargando…')).not.toBeInTheDocument();
    avanzar(1);
    expect(screen.getByText('Cargando…')).toBeInTheDocument();
  });
});

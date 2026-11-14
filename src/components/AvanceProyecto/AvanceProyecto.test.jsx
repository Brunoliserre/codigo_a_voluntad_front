import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import AvanceProyecto from './AvanceProyecto.jsx';
import catalogo from './AvanceProyecto.catalogo.jsx';

describe('AvanceProyecto', () => {
  test('solo con el porcentaje: «Avance: 40 %» visible y barra con su rótulo y su valor', () => {
    const { container } = render(<AvanceProyecto porcentaje={40} />);

    expect(container).toHaveTextContent('Avance: 40 %');
    const barra = screen.getByRole('progressbar', { name: 'Avance' });
    expect(barra).toHaveAttribute('aria-valuemin', '0');
    expect(barra).toHaveAttribute('aria-valuemax', '100');
    expect(barra).toHaveAttribute('aria-valuenow', '40');
    // el valor hablado lleva el espacio sin corte entre el número y el símbolo
    expect(barra).toHaveAttribute('aria-valuetext', '40\u00A0%');
  });

  test('con logros: «3 de 7 logros cumplidos · 43 %»', () => {
    const { container } = render(<AvanceProyecto cumplidos={3} total={7} />);

    expect(container).toHaveTextContent('Avance: 3 de 7 logros cumplidos · 43 %');
    const barra = screen.getByRole('progressbar', { name: 'Avance' });
    expect(barra).toHaveAttribute('aria-valuenow', '43');
    expect(barra).toHaveAttribute('aria-valuetext', '3 de 7 logros cumplidos, 43\u00A0%');
  });

  test('el porcentaje usa formato argentino: coma decimal y espacio sin corte antes del símbolo', () => {
    const { container } = render(<AvanceProyecto porcentaje={42.5} />);

    expect(container.querySelector('b').textContent).toBe('42,5\u00A0%');
  });

  test('0 de N y todos cumplidos', () => {
    const { container, rerender } = render(<AvanceProyecto cumplidos={0} total={5} />);
    expect(container).toHaveTextContent('Avance: 0 de 5 logros cumplidos · 0 %');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

    rerender(<AvanceProyecto cumplidos={6} total={6} />);
    expect(container).toHaveTextContent('Avance: 6 de 6 logros cumplidos · 100 %');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });

  test('con un solo logro va en singular', () => {
    const { container } = render(<AvanceProyecto cumplidos={1} total={1} />);

    expect(container).toHaveTextContent('1 de 1 logro cumplido · 100 %');
    expect(container).not.toHaveTextContent('logros');
  });

  test('sin logros cargados se dice en palabras y no hay barra', () => {
    const { container } = render(<AvanceProyecto cumplidos={0} total={0} />);

    expect(container).toHaveTextContent('Avance: Todavía no hay logros cargados.');
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  test('acota los valores fuera de rango', () => {
    const { rerender } = render(<AvanceProyecto porcentaje={150} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');

    rerender(<AvanceProyecto porcentaje={-10} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

    rerender(<AvanceProyecto cumplidos={9} total={4} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuetext',
      '4 de 4 logros cumplidos, 100\u00A0%'
    );
  });

  test('el ancho de la barra es un dato en la custom property --avance', () => {
    render(<AvanceProyecto cumplidos={3} total={7} />);

    const relleno = screen.getByRole('progressbar').firstElementChild;
    expect(relleno.style.getPropertyValue('--avance')).toBe('43%');
  });

  test('el rótulo es visible y se puede cambiar; nunca hay barra sin rótulo', () => {
    render(<AvanceProyecto rotulo="Avance del relevamiento" porcentaje={10} />);

    expect(screen.getByText('Avance del relevamiento')).toBeVisible();
    expect(
      screen.getByRole('progressbar', { name: 'Avance del relevamiento' })
    ).toBeInTheDocument();
  });

  test('dos barras en la misma pantalla se rotulan cada una con su propio texto', () => {
    render(
      <>
        <AvanceProyecto rotulo="Logros" porcentaje={10} />
        <AvanceProyecto rotulo="Etapa" porcentaje={90} />
      </>
    );

    expect(screen.getByRole('progressbar', { name: 'Logros' })).toHaveAttribute(
      'aria-valuenow',
      '10'
    );
    expect(screen.getByRole('progressbar', { name: 'Etapa' })).toHaveAttribute(
      'aria-valuenow',
      '90'
    );
  });

  test('toda variante del catálogo se monta con su valor en texto', () => {
    expect(catalogo.variantes.length).toBeGreaterThan(0);
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { container, unmount } = render(<Muestra />);
      expect(container.textContent).toMatch(/Avance|Todavía no hay logros/);
      for (const barra of container.querySelectorAll('[role="progressbar"]')) {
        expect(barra).toHaveAccessibleName();
        expect(barra).toHaveAttribute('aria-valuetext');
      }
      unmount();
    }
  });
});

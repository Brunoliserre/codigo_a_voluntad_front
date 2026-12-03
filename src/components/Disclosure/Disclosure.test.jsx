import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import Disclosure from './Disclosure.jsx';

function montar(props = {}) {
  return render(
    <Disclosure titulo="De qué se trata, horarios y enlaces" {...props}>
      <p>El equipo se reúne por videollamada los jueves a las 19 h.</p>
    </Disclosure>
  );
}

const resumen = () => screen.getByText('De qué se trata, horarios y enlaces').closest('summary');

describe('Disclosure', () => {
  test('usa <details> y <summary> nativos y arranca cerrado', () => {
    const { container } = montar();

    const details = container.querySelector('details');
    expect(details).toBeInTheDocument();
    expect(details).not.toHaveAttribute('open');
    expect(resumen().tagName).toBe('SUMMARY');
    expect(resumen().parentElement).toBe(details);
  });

  test('puede arrancar abierto', () => {
    const { container } = montar({ abiertoInicial: true });

    expect(container.querySelector('details')).toHaveAttribute('open');
  });

  test('el clic abre y cierra', async () => {
    const usuario = userEvent.setup();
    const { container } = montar();
    const details = container.querySelector('details');

    await usuario.click(resumen());
    expect(details).toHaveAttribute('open');

    await usuario.click(resumen());
    expect(details).not.toHaveAttribute('open');
  });

  // Enter y Espacio sobre un <summary> los resuelve el navegador; jsdom y user-event no los traducen en un clic,
  // así que acá solo se comprueba lo que sí depende del componente: que el resumen entre en el orden de Tab y
  // que el contenido siga el estado de <details>.
  test('el resumen es alcanzable con Tab y, abierto, deja el contenido a mano de quien teclea', async () => {
    const usuario = userEvent.setup();
    render(
      <>
        <Disclosure titulo="Ver los horarios" abiertoInicial>
          <a href="#horarios">Ir a los horarios</a>
        </Disclosure>
        <button type="button">Después</button>
      </>
    );

    await usuario.tab();
    expect(screen.getByText('Ver los horarios').closest('summary')).toHaveFocus();
    await usuario.tab();
    expect(screen.getByRole('link', { name: 'Ir a los horarios' })).toHaveFocus();
    await usuario.tab();
    expect(screen.getByRole('button', { name: 'Después' })).toHaveFocus();
  });

  test('avisa con true o false cuando la persona abre o cierra', async () => {
    const usuario = userEvent.setup();
    const onToggle = vi.fn();
    montar({ onToggle });

    await usuario.click(resumen());
    await usuario.click(resumen());

    expect(onToggle.mock.calls.map(([abierto]) => abierto)).toEqual([true, false]);
  });

  test('el contenido está en el documento y el título es el nombre del resumen', () => {
    montar();

    expect(screen.getByText(/videollamada los jueves/)).toBeInTheDocument();
    expect(resumen()).toHaveTextContent('De qué se trata, horarios y enlaces');
  });
});

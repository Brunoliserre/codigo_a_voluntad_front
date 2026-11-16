import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { afterEach, describe, expect, test, vi } from 'vitest';
import Checkbox from './Checkbox.jsx';
import catalogo from './Checkbox.catalogo.jsx';

afterEach(() => vi.restoreAllMocks());

describe('Checkbox', () => {
  test('es un <input type="checkbox"> nativo con su etiqueta', () => {
    render(<Checkbox etiqueta="Postularme de forma anónima" />);

    const casilla = screen.getByRole('checkbox', { name: 'Postularme de forma anónima' });
    expect(casilla.tagName).toBe('INPUT');
    expect(casilla).toHaveAttribute('type', 'checkbox');
    expect(casilla).not.toBeChecked();
  });

  test('tocar el texto de la etiqueta marca y desmarca la casilla', async () => {
    const usuario = userEvent.setup();
    render(<Checkbox etiqueta="Postularme de forma anónima" />);
    const casilla = screen.getByRole('checkbox', { name: 'Postularme de forma anónima' });

    await usuario.click(screen.getByText('Postularme de forma anónima'));
    expect(casilla).toBeChecked();

    await usuario.click(screen.getByText('Postularme de forma anónima'));
    expect(casilla).not.toBeChecked();
  });

  test('Espacio la marca cuando tiene el foco, y se llega con Tab', async () => {
    const usuario = userEvent.setup();
    render(<Checkbox etiqueta="Postularme de forma anónima" />);

    await usuario.tab();
    const casilla = screen.getByRole('checkbox', { name: 'Postularme de forma anónima' });
    expect(casilla).toHaveFocus();
    await usuario.keyboard(' ');

    expect(casilla).toBeChecked();
  });

  test('avisa con onChange y respeta defaultChecked', async () => {
    const alCambiar = vi.fn();
    render(<Checkbox etiqueta="Recibir mensajes" defaultChecked onChange={alCambiar} />);
    const casilla = screen.getByRole('checkbox', { name: 'Recibir mensajes' });
    expect(casilla).toBeChecked();

    await userEvent.click(casilla);

    expect(alCambiar).toHaveBeenCalledTimes(1);
    expect(casilla).not.toBeChecked();
  });

  test('la ayuda queda como descripción de la casilla', () => {
    render(
      <Checkbox
        etiqueta="Postularme de forma anónima"
        ayuda="Es opcional. El colectivo no ve tu nombre hasta que te acepte."
      />
    );

    expect(
      screen.getByRole('checkbox', { name: 'Postularme de forma anónima' })
    ).toHaveAccessibleDescription('Es opcional. El colectivo no ve tu nombre hasta que te acepte.');
  });

  test('el error se enlaza junto con la ayuda y marca aria-invalid, con «✕» y «Error» además del color', () => {
    render(
      <Checkbox
        etiqueta="Acepto"
        ayuda="Hace falta para seguir."
        error="Marcá la casilla para poder seguir."
      />
    );

    const casilla = screen.getByRole('checkbox', { name: 'Acepto' });
    expect(casilla).toHaveAttribute('aria-invalid', 'true');
    expect(casilla).toHaveAccessibleDescription(
      'Hace falta para seguir. Error: Marcá la casilla para poder seguir.'
    );
    const mensaje = screen.getByText('Marcá la casilla para poder seguir.').closest('p');
    expect(mensaje).toHaveTextContent('✕');
  });

  test('sin ayuda ni error no hay aria-describedby ni aria-invalid', () => {
    render(<Checkbox etiqueta="Acepto" />);

    const casilla = screen.getByRole('checkbox', { name: 'Acepto' });
    expect(casilla).not.toHaveAttribute('aria-describedby');
    expect(casilla).not.toHaveAttribute('aria-invalid');
  });

  test('required: es obligatoria y la etiqueta lo dice en palabras', () => {
    render(<Checkbox etiqueta="Acepto" required />);

    expect(screen.getByRole('checkbox', { name: 'Acepto' })).toBeRequired();
    expect(screen.getByText(/\(obligatorio\)/)).toBeVisible();
  });

  test('opcional lo dice en palabras', () => {
    render(<Checkbox etiqueta="Avisos afuera" opcional />);

    expect(screen.getByText(/\(opcional\)/)).toBeVisible();
  });

  test('la etiqueta puede llevar un nodo React, como un enlace', () => {
    render(
      <Checkbox
        etiqueta={
          <>
            Leí las <a href="/reglas">reglas de la plataforma</a>
          </>
        }
      />
    );

    expect(screen.getByRole('link', { name: 'reglas de la plataforma' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  test('deshabilitada no se puede marcar', async () => {
    render(<Checkbox etiqueta="Postularme de forma anónima" disabled />);
    const casilla = screen.getByRole('checkbox', { name: 'Postularme de forma anónima' });

    await userEvent.click(screen.getByText('Postularme de forma anónima'));

    expect(casilla).toBeDisabled();
    expect(casilla).not.toBeChecked();
  });

  test('genera ids distintos y respeta el que viene', () => {
    render(
      <>
        <Checkbox etiqueta="Uno" />
        <Checkbox etiqueta="Dos" id="reg-dos" />
      </>
    );

    expect(screen.getByRole('checkbox', { name: 'Uno' }).id).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Dos' })).toHaveAttribute('id', 'reg-dos');
  });

  test('ref llega al input, className al contenedor y el resto de las props al input', () => {
    const ref = createRef();
    render(<Checkbox etiqueta="Acepto" ref={ref} className="mi-clase" name="acepto" value="si" />);

    const casilla = screen.getByRole('checkbox', { name: 'Acepto' });
    expect(ref.current).toBe(casilla);
    expect(casilla).toHaveAttribute('name', 'acepto');
    expect(casilla).toHaveAttribute('value', 'si');
    expect(casilla.closest('div')).toHaveClass('mi-clase');
  });

  test('funciona con react-hook-form', async () => {
    const alEnviar = vi.fn();
    function Formulario() {
      const { register, handleSubmit } = useForm({ defaultValues: { anonima: false } });
      return (
        <form onSubmit={handleSubmit(alEnviar)}>
          <Checkbox etiqueta="Postularme de forma anónima" {...register('anonima')} />
          <button type="submit">Postularme</button>
        </form>
      );
    }
    const usuario = userEvent.setup();
    render(<Formulario />);

    await usuario.click(screen.getByRole('checkbox', { name: 'Postularme de forma anónima' }));
    await usuario.click(screen.getByRole('button', { name: 'Postularme' }));

    expect(alEnviar).toHaveBeenCalledTimes(1);
    expect(alEnviar.mock.calls[0][0]).toEqual({ anonima: true });
  });

  test('sin etiqueta avisa en desarrollo', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Checkbox />);

    expect(aviso).toHaveBeenCalled();
  });
});

describe('entrada de /catalogo', () => {
  test.each(catalogo.variantes.map((variante) => [variante.nombre, variante.render]))(
    'la variante «%s» se monta sin errores',
    (_nombre, Muestra) => {
      const { container } = render(<Muestra />);

      expect(container.querySelector('input[type="checkbox"]')).toBeInTheDocument();
    }
  );
});

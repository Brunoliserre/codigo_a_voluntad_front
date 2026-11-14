import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { afterEach, describe, expect, test, vi } from 'vitest';
import Field from './Field.jsx';
import catalogo from './Field.catalogo.jsx';

afterEach(() => vi.restoreAllMocks());

describe('Field', () => {
  test('la etiqueta es visible y está enlazada al campo', async () => {
    render(<Field etiqueta="Nombre del colectivo" />);

    const campo = screen.getByLabelText('Nombre del colectivo');
    expect(campo.tagName).toBe('INPUT');
    expect(campo).toHaveAttribute('type', 'text');

    await userEvent.click(screen.getByText('Nombre del colectivo'));
    expect(campo).toHaveFocus();
  });

  test('el placeholder no reemplaza a la etiqueta ni al nombre accesible', () => {
    render(<Field etiqueta="Localidad" placeholder="Por ejemplo, Villa Lugano" />);

    expect(screen.getByRole('textbox', { name: 'Localidad' })).toHaveAttribute(
      'placeholder',
      'Por ejemplo, Villa Lugano'
    );
  });

  test('genera un id con useId si no viene y es distinto en cada campo', () => {
    render(
      <>
        <Field etiqueta="Uno" />
        <Field etiqueta="Dos" />
      </>
    );

    const uno = screen.getByLabelText('Uno');
    const dos = screen.getByLabelText('Dos');
    expect(uno.id).toBeTruthy();
    expect(dos.id).toBeTruthy();
    expect(uno.id).not.toBe(dos.id);
  });

  test('usa el id que viene', () => {
    render(<Field etiqueta="Email" id="ing-email" />);

    expect(screen.getByLabelText('Email')).toHaveAttribute('id', 'ing-email');
  });

  test('la ayuda queda como descripción del campo', () => {
    render(<Field etiqueta="Email" ayuda="Con este email vas a ingresar." />);

    const campo = screen.getByLabelText('Email');
    expect(campo).toHaveAccessibleDescription('Con este email vas a ingresar.');
    expect(campo).not.toHaveAttribute('aria-invalid');
  });

  test('el error va junto al campo, enlazado con aria-describedby, con la ayuda, y marca aria-invalid', () => {
    render(
      <Field
        etiqueta="Email"
        ayuda="Con este email vas a ingresar."
        error="Revisá el email: falta el dominio."
      />
    );

    const campo = screen.getByLabelText('Email');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription(
      'Con este email vas a ingresar. Error: Revisá el email: falta el dominio.'
    );
    // Ayuda y error, en ese orden
    const ids = campo.getAttribute('aria-describedby').split(' ');
    expect(ids).toHaveLength(2);
    expect(document.getElementById(ids[0])).toHaveTextContent('Con este email vas a ingresar.');
    expect(document.getElementById(ids[1])).toHaveTextContent('Revisá el email');
  });

  test('el error dice «Error» en palabras y no solo con color', () => {
    render(<Field etiqueta="Email" error="Escribí tu email." />);

    const mensaje = screen.getByText('Escribí tu email.').closest('p');
    expect(mensaje).toHaveTextContent('✕');
    expect(mensaje).toHaveTextContent('Error:');
  });

  test('sin error no hay aria-describedby sobrante, y al corregir desaparece', () => {
    const { rerender } = render(<Field etiqueta="Email" error="Escribí tu email." />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-describedby');

    rerender(<Field etiqueta="Email" />);

    const campo = screen.getByLabelText('Email');
    expect(campo).not.toHaveAttribute('aria-describedby');
    expect(campo).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText('Escribí tu email.')).not.toBeInTheDocument();
  });

  test('conserva el aria-describedby que ya traía el campo', () => {
    render(
      <>
        <Field etiqueta="Email" ayuda="Ayuda del campo." aria-describedby="nota-externa" />
        <p id="nota-externa">Nota de la pantalla.</p>
      </>
    );

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Nota de la pantalla. Ayuda del campo.'
    );
  });

  describe('obligatorio y opcional', () => {
    test('required marca el campo y lo dice en palabras, a la vista', () => {
      render(<Field etiqueta="Email" required />);

      const campo = screen.getByRole('textbox', { name: 'Email' });
      expect(campo).toBeRequired();
      expect(screen.getByText(/\(obligatorio\)/)).toBeVisible();
    });

    test('opcional lo dice en palabras y no pone required', () => {
      render(<Field etiqueta="Usuario de GitHub" opcional />);

      expect(screen.getByLabelText(/Usuario de GitHub/)).not.toBeRequired();
      expect(screen.getByText(/\(opcional\)/)).toBeVisible();
    });

    test('el lector de pantalla lo oye una sola vez (por required), no repetido en la etiqueta', () => {
      render(<Field etiqueta="Email" required />);

      expect(screen.getByRole('textbox', { name: 'Email' })).toBeRequired();
    });
  });

  describe('tipos', () => {
    test('email, number y tel', () => {
      render(
        <>
          <Field etiqueta="Email" type="email" />
          <Field etiqueta="Lugares" type="number" />
          <Field etiqueta="Teléfono" type="tel" />
        </>
      );

      expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
      expect(screen.getByLabelText('Lugares')).toHaveAttribute('type', 'number');
      expect(screen.getByLabelText('Teléfono')).toHaveAttribute('type', 'tel');
    });

    test('multilinea dibuja un textarea con la misma anatomía', () => {
      render(
        <Field
          etiqueta="Presentación"
          multilinea
          rows={4}
          ayuda="En pocas líneas."
          error="Muy corta."
        />
      );

      const campo = screen.getByRole('textbox', { name: 'Presentación' });
      expect(campo.tagName).toBe('TEXTAREA');
      expect(campo).toHaveAttribute('rows', '4');
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(campo).toHaveAccessibleDescription('En pocas líneas. Error: Muy corta.');
    });

    test('password tiene «Mostrar contraseña» que alterna el tipo y dice su estado con aria-pressed', async () => {
      const usuario = userEvent.setup();
      render(<Field etiqueta="Contraseña" type="password" />);

      const clave = screen.getByLabelText('Contraseña');
      const boton = screen.getByRole('button', { name: 'Mostrar contraseña' });
      expect(clave).toHaveAttribute('type', 'password');
      expect(boton).toHaveAttribute('aria-pressed', 'false');
      expect(boton).toHaveAttribute('aria-controls', clave.id);
      expect(boton).toHaveAttribute('type', 'button');

      await usuario.click(boton);
      expect(clave).toHaveAttribute('type', 'text');
      expect(boton).toHaveAttribute('aria-pressed', 'true');
      // El rótulo no cambia: lo que cambia es el estado
      expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toBe(boton);

      await usuario.click(boton);
      expect(clave).toHaveAttribute('type', 'password');
      expect(boton).toHaveAttribute('aria-pressed', 'false');
    });

    test('«Mostrar» se alcanza con Tab después del campo y se activa con el teclado', async () => {
      const usuario = userEvent.setup();
      render(<Field etiqueta="Contraseña" type="password" />);

      await usuario.tab();
      expect(screen.getByLabelText('Contraseña')).toHaveFocus();
      await usuario.tab();
      expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toHaveFocus();
      await usuario.keyboard('{Enter}');

      expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'text');
    });

    test('conBotonMostrar={false} quita el botón', () => {
      render(<Field etiqueta="Contraseña" type="password" conBotonMostrar={false} />);

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'password');
    });
  });

  describe('para formularios', () => {
    test('ref llega al campo, para react-hook-form y para enfocar por código', () => {
      const ref = createRef();
      render(<Field etiqueta="Email" ref={ref} />);

      expect(ref.current).toBe(screen.getByLabelText('Email'));
      ref.current.focus();
      expect(screen.getByLabelText('Email')).toHaveFocus();
    });

    test('el resto de las props va al campo y className al contenedor', async () => {
      const alCambiar = vi.fn();
      render(
        <Field
          etiqueta="Email"
          name="email"
          autoComplete="username"
          maxLength={20}
          disabled={false}
          onChange={alCambiar}
          className="mi-clase"
          data-prueba="x"
        />
      );

      const campo = screen.getByLabelText('Email');
      expect(campo).toHaveAttribute('name', 'email');
      expect(campo).toHaveAttribute('autocomplete', 'username');
      expect(campo).toHaveAttribute('maxlength', '20');
      expect(campo).toHaveAttribute('data-prueba', 'x');
      expect(campo.parentElement).toHaveClass('mi-clase');

      await userEvent.type(campo, 'ab');
      expect(alCambiar).toHaveBeenCalledTimes(2);
    });

    test('deshabilitado y solo lectura', () => {
      render(
        <>
          <Field etiqueta="Provincia" disabled />
          <Field etiqueta="Email de la cuenta" readOnly defaultValue="lucia@ejemplo.org" />
        </>
      );

      expect(screen.getByLabelText('Provincia')).toBeDisabled();
      expect(screen.getByLabelText('Email de la cuenta')).toHaveAttribute('readonly');
    });

    test('funciona con react-hook-form: registra, valida, muestra el error y lleva el foco', async () => {
      const alEnviar = vi.fn();
      function Formulario() {
        const {
          register,
          handleSubmit,
          setFocus,
          formState: { errors },
        } = useForm({ defaultValues: { email: '' } });
        return (
          <form
            noValidate
            onSubmit={handleSubmit(alEnviar, (fallos) => setFocus(Object.keys(fallos)[0]))}
          >
            <Field
              etiqueta="Email"
              type="email"
              required
              error={errors.email?.message}
              {...register('email', { required: 'Escribí tu email para poder ingresar.' })}
            />
            <button type="submit">Enviar</button>
          </form>
        );
      }
      const usuario = userEvent.setup();
      render(<Formulario />);

      await usuario.click(screen.getByRole('button', { name: 'Enviar' }));
      const campo = screen.getByLabelText(/Email/);
      expect(await screen.findByText('Escribí tu email para poder ingresar.')).toBeInTheDocument();
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(campo).toHaveFocus();
      expect(alEnviar).not.toHaveBeenCalled();

      await usuario.type(campo, 'lucia@ejemplo.org');
      await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

      expect(alEnviar).toHaveBeenCalledTimes(1);
      expect(alEnviar.mock.calls[0][0]).toEqual({ email: 'lucia@ejemplo.org' });
      expect(screen.queryByText('Escribí tu email para poder ingresar.')).not.toBeInTheDocument();
    });
  });

  test('sin etiqueta avisa en desarrollo', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Field placeholder="Email" />);

    expect(aviso).toHaveBeenCalled();
    expect(aviso.mock.calls[0][0]).toContain('etiqueta');
  });
});

describe('entrada de /catalogo', () => {
  test.each(catalogo.variantes.map((variante) => [variante.nombre, variante.render]))(
    'la variante «%s» se monta sin errores',
    (_nombre, Muestra) => {
      const { container } = render(<Muestra />);

      expect(container.querySelector('input, textarea')).toBeInTheDocument();
    }
  );
});

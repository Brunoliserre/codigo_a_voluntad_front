import { createRef } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { TipoColectivo, opciones, rotulo } from '../../lib/enums.js';
import Select from './Select.jsx';
import catalogo from './Select.catalogo.jsx';

afterEach(() => vi.restoreAllMocks());

const provincias = [
  { valor: 'BA', etiqueta: 'Buenos Aires' },
  { valor: 'CB', etiqueta: 'Córdoba' },
  { valor: 'SF', etiqueta: 'Santa Fe' },
];

describe('Select', () => {
  test('es un <select> nativo con la etiqueta enlazada', async () => {
    render(<Select etiqueta="Provincia" opciones={provincias} />);

    const lista = screen.getByRole('combobox', { name: 'Provincia' });
    expect(lista.tagName).toBe('SELECT');

    await userEvent.click(screen.getByText('Provincia'));
    expect(lista).toHaveFocus();
  });

  test('dibuja las opciones por props', () => {
    render(
      <Select
        etiqueta="Provincia"
        opciones={[...provincias, { valor: 'X', etiqueta: 'Sin lugares', deshabilitada: true }]}
      />
    );

    const lista = screen.getByRole('combobox', { name: 'Provincia' });
    expect(
      within(lista)
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual(['Buenos Aires', 'Córdoba', 'Santa Fe', 'Sin lugares']);
    expect(screen.getByRole('option', { name: 'Sin lugares' })).toBeDisabled();
  });

  test('acepta opciones(Enum) de lib/enums.js tal cual: { valor, rotulo }', () => {
    render(<Select etiqueta="Tipo de colectivo" opciones={opciones(TipoColectivo)} />);

    const lista = screen.getByRole('combobox', { name: 'Tipo de colectivo' });
    const textos = within(lista)
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(textos).toEqual(opciones(TipoColectivo).map((o) => o.rotulo));
    expect(textos.every((texto) => texto.length > 0)).toBe(true);
    expect(screen.getByRole('option', { name: rotulo(TipoColectivo, 'ONG') })).toHaveValue('ONG');
  });

  test('dibuja las opciones por children, también agrupadas', () => {
    render(
      <Select etiqueta="Perfil">
        <optgroup label="Desarrollo">
          <option value="front">Frontend</option>
        </optgroup>
        <option value="datos">Datos</option>
      </Select>
    );

    expect(screen.getByRole('group', { name: 'Desarrollo' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Frontend' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Datos' })).toBeInTheDocument();
  });

  test('placeholder es la primera opción, sin valor, y deja el campo sin elegir', () => {
    render(<Select etiqueta="Provincia" placeholder="Elegí una provincia" opciones={provincias} />);

    const lista = screen.getByRole('combobox', { name: 'Provincia' });
    expect(lista).toHaveValue('');
    expect(within(lista).getAllByRole('option')[0]).toHaveTextContent('Elegí una provincia');
  });

  test('elegir una opción cambia el valor y avisa con onChange', async () => {
    const alCambiar = vi.fn();
    render(<Select etiqueta="Provincia" opciones={provincias} onChange={alCambiar} />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Provincia' }), 'CB');

    expect(screen.getByRole('combobox', { name: 'Provincia' })).toHaveValue('CB');
    expect(alCambiar).toHaveBeenCalledTimes(1);
  });

  test('se alcanza con Tab (las flechas y las letras son las del navegador)', async () => {
    const usuario = userEvent.setup();
    render(<Select etiqueta="Provincia" opciones={provincias} />);

    await usuario.tab();

    expect(screen.getByRole('combobox', { name: 'Provincia' })).toHaveFocus();
  });

  test('la ayuda y el error quedan enlazados con aria-describedby y el campo es aria-invalid', () => {
    render(
      <Select
        etiqueta="Provincia"
        opciones={provincias}
        ayuda="Es donde queda el colectivo."
        error="Elegí una provincia para seguir."
      />
    );

    const lista = screen.getByRole('combobox', { name: 'Provincia' });
    expect(lista).toHaveAttribute('aria-invalid', 'true');
    expect(lista).toHaveAccessibleDescription(
      'Es donde queda el colectivo. Error: Elegí una provincia para seguir.'
    );
    const mensaje = screen.getByText('Elegí una provincia para seguir.').closest('p');
    expect(mensaje).toHaveTextContent('✕');
  });

  test('sin ayuda ni error no hay aria-describedby ni aria-invalid', () => {
    render(<Select etiqueta="Provincia" opciones={provincias} />);

    const lista = screen.getByRole('combobox', { name: 'Provincia' });
    expect(lista).not.toHaveAttribute('aria-describedby');
    expect(lista).not.toHaveAttribute('aria-invalid');
  });

  test('required: el campo es obligatorio y la etiqueta lo dice en palabras', () => {
    render(<Select etiqueta="Provincia" opciones={provincias} required />);

    expect(screen.getByRole('combobox', { name: 'Provincia' })).toBeRequired();
    expect(screen.getByText(/\(obligatorio\)/)).toBeVisible();
  });

  test('opcional lo dice en palabras', () => {
    render(<Select etiqueta="Medio preferido" opciones={provincias} opcional />);

    expect(screen.getByText(/\(opcional\)/)).toBeVisible();
  });

  test('genera ids distintos y respeta el que viene', () => {
    render(
      <>
        <Select etiqueta="Uno" opciones={provincias} />
        <Select etiqueta="Dos" opciones={provincias} id="sel-dos" />
      </>
    );

    expect(screen.getByLabelText('Uno').id).toBeTruthy();
    expect(screen.getByLabelText('Dos')).toHaveAttribute('id', 'sel-dos');
  });

  test('deshabilitado no se puede usar', () => {
    render(<Select etiqueta="Localidad" disabled placeholder="Primero elegí una provincia" />);

    expect(screen.getByRole('combobox', { name: 'Localidad' })).toBeDisabled();
  });

  test('ref llega al <select> y className al contenedor', () => {
    const ref = createRef();
    render(<Select etiqueta="Provincia" opciones={provincias} ref={ref} className="mi-clase" />);

    expect(ref.current).toBe(screen.getByRole('combobox', { name: 'Provincia' }));
    expect(ref.current.parentElement).toHaveClass('mi-clase');
  });

  test('funciona con react-hook-form', async () => {
    const alEnviar = vi.fn();
    function Formulario() {
      const {
        register,
        handleSubmit,
        formState: { errors },
      } = useForm({ defaultValues: { provincia: '' } });
      return (
        <form noValidate onSubmit={handleSubmit(alEnviar)}>
          <Select
            etiqueta="Provincia"
            placeholder="Elegí una provincia"
            opciones={provincias}
            required
            error={errors.provincia?.message}
            {...register('provincia', { required: 'Elegí una provincia para seguir.' })}
          />
          <button type="submit">Enviar</button>
        </form>
      );
    }
    const usuario = userEvent.setup();
    render(<Formulario />);

    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByText('Elegí una provincia para seguir.')).toBeInTheDocument();
    expect(alEnviar).not.toHaveBeenCalled();

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Provincia' }), 'SF');
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(alEnviar).toHaveBeenCalledTimes(1);
    expect(alEnviar.mock.calls[0][0]).toEqual({ provincia: 'SF' });
  });

  test('sin etiqueta avisa en desarrollo', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Select opciones={provincias} />);

    expect(aviso).toHaveBeenCalled();
  });
});

describe('entrada de /catalogo', () => {
  test.each(catalogo.variantes.map((variante) => [variante.nombre, variante.render]))(
    'la variante «%s» se monta sin errores',
    (_nombre, Muestra) => {
      const { container } = render(<Muestra />);

      expect(container.querySelector('select')).toBeInTheDocument();
    }
  );
});

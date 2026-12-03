import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import Stepper from './Stepper.jsx';
import entrada from './Stepper.catalogo.jsx';

const PASOS = [
  {
    titulo: 'Tu cuenta',
    rotulo: 'Cuenta',
    textoSiguiente: 'Siguiente: tu perfil',
    contenido: (
      <label>
        Correo electrónico <input type="email" name="correo" />
      </label>
    ),
  },
  {
    titulo: 'Tu perfil',
    rotulo: 'Perfil',
    contenido: (
      <label>
        Nombre <input name="nombre" />
      </label>
    ),
  },
  {
    titulo: 'Revisá y confirmá',
    rotulo: 'Resumen',
    contenido: ({ irAPaso }) => (
      <button type="button" onClick={() => irAPaso(1)}>
        Editar la cuenta
      </button>
    ),
  },
];

function Registro(props) {
  return (
    <Stepper
      pasos={PASOS}
      etiqueta="Pasos para crear la cuenta"
      textoTerminar="Crear la cuenta"
      textoTerminando="Creando la cuenta…"
      {...props}
    />
  );
}

function diferida() {
  let resolver;
  let rechazar;
  const promesa = new Promise((res, rej) => {
    resolver = res;
    rechazar = rej;
  });
  return { promesa, resolver, rechazar };
}

describe('Stepper', () => {
  test('muestra «Paso N de M» y marca el paso actual con aria-current', () => {
    render(<Registro />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Paso 1 de 3: Tu cuenta' })
    ).toBeInTheDocument();
    const lista = screen.getByRole('list', { name: 'Pasos para crear la cuenta' });
    const items = within(lista).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveAttribute('aria-current', 'step');
    expect(items[0]).toHaveTextContent('Cuenta, paso actual');
    expect(items[1]).not.toHaveAttribute('aria-current');
    expect(items[1]).toHaveTextContent('Perfil, pendiente');
  });

  test('no mueve el foco al montarse', () => {
    render(<Registro />);
    expect(document.body).toHaveFocus();
  });

  test('en StrictMode (que corre los efectos dos veces) tampoco mueve el foco al montarse', async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <Registro />
      </StrictMode>
    );
    expect(document.body).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Siguiente: tu perfil' }));
    expect(screen.getByRole('heading', { name: 'Paso 2 de 3: Tu perfil' })).toHaveFocus();
  });

  test('Siguiente avanza, marca el paso como completo en texto y lleva el foco al título', async () => {
    const user = userEvent.setup();
    const onPasoChange = vi.fn();
    render(<Registro onPasoChange={onPasoChange} />);

    await user.click(screen.getByRole('button', { name: 'Siguiente: tu perfil' }));

    const titulo = screen.getByRole('heading', { name: 'Paso 2 de 3: Tu perfil' });
    expect(titulo).toHaveFocus();
    expect(onPasoChange).toHaveBeenCalledWith(2);
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Cuenta, completo');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeInTheDocument();
  });

  test('Atrás vuelve sin perder lo escrito', async () => {
    const user = userEvent.setup();
    render(<Registro />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@ejemplo.com');
    await user.click(screen.getByRole('button', { name: 'Siguiente: tu perfil' }));
    expect(screen.queryByRole('button', { name: 'Atrás' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Atrás' }));

    expect(screen.getByRole('heading', { name: 'Paso 1 de 3: Tu cuenta' })).toHaveFocus();
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('ana@ejemplo.com');
    expect(screen.queryByRole('button', { name: 'Atrás' })).not.toBeInTheDocument();
  });

  test('Enter en un campo es lo mismo que el botón principal', async () => {
    const user = userEvent.setup();
    render(<Registro />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@ejemplo.com{Enter}');

    expect(screen.getByRole('heading', { name: 'Paso 2 de 3: Tu perfil' })).toHaveFocus();
  });

  test('en el último paso el botón dice qué pasa y llama a onTerminar', async () => {
    const user = userEvent.setup();
    const onTerminar = vi.fn();
    render(<Registro pasoInicial={3} onTerminar={onTerminar} />);

    expect(screen.getByRole('heading', { name: 'Paso 3 de 3: Revisá y confirmá' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Crear la cuenta' }));

    expect(onTerminar).toHaveBeenCalledTimes(1);
  });

  test('con puedeAvanzar=false el botón queda alcanzable, no avanza y dice por qué', async () => {
    const user = userEvent.setup();
    render(<Registro puedeAvanzar={false} motivoNoAvanza="Completá el correo para seguir." />);

    const boton = screen.getByRole('button', { name: 'Siguiente: tu perfil' });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    expect(boton).toHaveAccessibleDescription('Completá el correo para seguir.');
    await user.click(boton);

    expect(screen.getByRole('heading', { name: 'Paso 1 de 3: Tu cuenta' })).toBeInTheDocument();
  });

  test('si onSiguiente devuelve false, no avanza', async () => {
    const user = userEvent.setup();
    const onSiguiente = vi.fn(() => false);
    render(<Registro onSiguiente={onSiguiente} />);

    await user.click(screen.getByRole('button', { name: 'Siguiente: tu perfil' }));

    expect(onSiguiente).toHaveBeenCalledWith(1);
    expect(screen.getByRole('heading', { name: 'Paso 1 de 3: Tu cuenta' })).toBeInTheDocument();
  });

  test('espera la promesa de onSiguiente con el botón ocupado y avanza si se cumple', async () => {
    const user = userEvent.setup();
    const { promesa, resolver } = diferida();
    render(<Registro onSiguiente={() => promesa} />);

    await user.click(screen.getByRole('button', { name: 'Siguiente: tu perfil' }));
    const ocupado = screen.getByRole('button', { name: 'Revisando los datos…' });
    expect(ocupado).toHaveAttribute('aria-busy', 'true');

    resolver(true);

    // El foco se mueve en un efecto, después de dibujar el paso nuevo: en una máquina lenta (el CI) el título puede
    // aparecer antes de recibir el foco, así que se espera también el foco
    const titulo = await screen.findByRole('heading', { name: 'Paso 2 de 3: Tu perfil' });
    await waitFor(() => expect(titulo).toHaveFocus());
  });

  test('si onSiguiente falla, no avanza y avisa que no se pudo pasar', async () => {
    const user = userEvent.setup();
    const { promesa, rechazar } = diferida();
    render(<Registro onSiguiente={() => promesa} />);

    await user.click(screen.getByRole('button', { name: 'Siguiente: tu perfil' }));
    rechazar(new Error('sin conexión'));

    expect(
      await screen.findByRole('alert', { name: /No pudimos pasar al paso siguiente/ })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Paso 1 de 3: Tu cuenta' })).toBeInTheDocument();
  });

  test('si onTerminar falla, no afirma nada y dice que no sabe si se completó', async () => {
    const user = userEvent.setup();
    render(
      <Registro pasoInicial={3} onTerminar={() => Promise.reject(new Error('sin conexión'))} />
    );

    await user.click(screen.getByRole('button', { name: 'Crear la cuenta' }));

    expect(
      await screen.findByRole('alert', { name: /No sabemos si se completó/ })
    ).toBeInTheDocument();
  });

  test('muestra el error que decide la pantalla', () => {
    render(
      <Registro
        pasoInicial={3}
        error="Ya hay una cuenta con ese correo"
        detalleError="Ingresá con ese correo o volvé al paso 1 para usar otro."
      />
    );
    expect(screen.getByRole('alert', { name: /Ya hay una cuenta con ese correo/ })).toBeVisible();
  });

  test('irAPaso vuelve a un paso anterior desde el resumen', async () => {
    const user = userEvent.setup();
    render(<Registro pasoInicial={3} />);

    await user.click(screen.getByRole('button', { name: 'Editar la cuenta' }));

    expect(screen.getByRole('heading', { name: 'Paso 1 de 3: Tu cuenta' })).toHaveFocus();
  });

  test('controlado: pide el cambio y espera a que la pantalla cambie `paso`', async () => {
    const user = userEvent.setup();
    const pedido = vi.fn();
    const { rerender } = render(<Registro paso={1} onPasoChange={pedido} />);

    await user.click(screen.getByRole('button', { name: 'Siguiente: tu perfil' }));
    expect(pedido).toHaveBeenCalledWith(2);
    expect(screen.getByRole('heading', { name: 'Paso 1 de 3: Tu cuenta' })).toBeInTheDocument();

    rerender(<Registro paso={2} onPasoChange={pedido} />);
    expect(screen.getByRole('heading', { name: 'Paso 2 de 3: Tu perfil' })).toHaveFocus();
  });

  test('controlado con estado de la pantalla', async () => {
    function Pantalla() {
      const [paso, setPaso] = useState(1);
      return <Registro paso={paso} onPasoChange={setPaso} />;
    }
    const user = userEvent.setup();
    render(<Pantalla />);

    await user.click(screen.getByRole('button', { name: 'Siguiente: tu perfil' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByRole('heading', { name: 'Paso 3 de 3: Revisá y confirmá' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Crear la cuenta' })).toBeInTheDocument();
  });

  test('cada variante del catálogo se monta con su lista de pasos', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { unmount } = render(
        <MemoryRouter>
          <Render />
        </MemoryRouter>
      );
      expect(screen.getAllByRole('list').length).toBeGreaterThan(0);
      unmount();
    }
  });
});

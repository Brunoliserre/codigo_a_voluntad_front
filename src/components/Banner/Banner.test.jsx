import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import Banner from './Banner.jsx';
import Icon from '../Icon/Icon.jsx';
import entrada from './Banner.catalogo.jsx';

describe('Banner', () => {
  test('un error es una alerta con nombre: dice qué pasó y qué hacer', () => {
    render(
      <Banner titulo="No pudimos cargar el proyecto">
        <p>Revisá tu conexión y probá de nuevo.</p>
      </Banner>
    );

    const alerta = screen.getByRole('alert', { name: 'No pudimos cargar el proyecto' });
    expect(alerta).toHaveTextContent('Revisá tu conexión y probá de nuevo.');
  });

  test('«Reintentar» llama al callback y se puede usar con el teclado', async () => {
    const user = userEvent.setup();
    const onReintentar = vi.fn();
    render(<Banner titulo="No pudimos conectarnos con el servidor" onReintentar={onReintentar} />);

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onReintentar).toHaveBeenCalledTimes(3);
  });

  test('mientras reintenta, el botón lo dice y no responde', async () => {
    const user = userEvent.setup();
    const onReintentar = vi.fn();
    render(<Banner titulo="Sin conexión" onReintentar={onReintentar} reintentando />);

    const boton = screen.getByRole('button', { name: 'Reintentando…' });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    expect(boton).toHaveAttribute('aria-busy', 'true');
    await user.click(boton);
    expect(onReintentar).not.toHaveBeenCalled();
  });

  test('«Reintentar» es un Button de contorno chico', () => {
    render(<Banner titulo="Sin conexión" onReintentar={() => {}} />);

    const boton = screen.getByRole('button', { name: 'Reintentar' });
    expect(boton).toHaveAttribute('data-variante', 'contorno');
    expect(boton).toHaveAttribute('data-tamano', 'chico');
  });

  test('sin onReintentar no hay botón', () => {
    render(<Banner titulo="No pudimos cargar el proyecto" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('el aviso usa role="status" y el título lleva un ícono además del color', () => {
    render(<Banner tipo="aviso" titulo="Tu sesión venció" />);

    const estado = screen.getByRole('status', { name: 'Tu sesión venció' });
    expect(
      within(estado).getByText('Tu sesión venció').parentElement.querySelector('svg')
    ).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('anuncio="ninguno" + enfocar: toma el foco al aparecer y no es región viva', () => {
    render(
      <Banner titulo="Revisá estos datos antes de seguir" anuncio="ninguno" enfocar>
        <ul>
          <li>Falta el email</li>
        </ul>
      </Banner>
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    const banner = screen.getByText('Revisá estos datos antes de seguir').closest('[tabindex]');
    expect(banner).toHaveAttribute('tabindex', '-1');
    expect(banner).toHaveFocus();
  });

  test('anuncio="ninguno" es un grupo con el título como nombre accesible', () => {
    render(
      <Banner titulo="Revisá estos datos antes de seguir" anuncio="ninguno" enfocar>
        <p>Falta el email.</p>
      </Banner>
    );

    const grupo = screen.getByRole('group', { name: 'Revisá estos datos antes de seguir' });
    expect(grupo).toHaveFocus();
    expect(grupo).toHaveTextContent('Falta el email.');
  });

  test('un <Icon> por la prop icono reemplaza al ícono propio y no lleva su estilo de trazo', () => {
    render(<Banner tipo="aviso" titulo="Tu sesión venció" icono={<Icon nombre="check" />} />);

    const estado = screen.getByRole('status', { name: 'Tu sesión venció' });
    const icono = estado.querySelector('svg');
    expect(icono).toHaveAttribute('data-icono', 'check');
    expect(estado.querySelectorAll('svg')).toHaveLength(1);
  });

  test('las acciones extra quedan dentro del banner', () => {
    render(
      <MemoryRouter>
        <Banner
          titulo="No sabemos si se guardó tu postulación"
          acciones={<a href="/mi-actividad">Revisar en Mi actividad</a>}
        />
      </MemoryRouter>
    );

    expect(
      within(screen.getByRole('alert')).getByRole('link', { name: 'Revisar en Mi actividad' })
    ).toBeInTheDocument();
  });

  test('el catálogo incluye el corte de conexión al enviar y cada variante se monta', () => {
    expect(entrada.variantes.map((v) => v.nombre)).toContain('Corte de conexión al enviar');
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { container, unmount } = render(
        <MemoryRouter>
          <Render />
        </MemoryRouter>
      );
      expect(container).not.toBeEmptyDOMElement();
      unmount();
    }
    render(
      <MemoryRouter>
        {entrada.variantes.find((v) => v.nombre === 'Corte de conexión al enviar').render()}
      </MemoryRouter>
    );
    expect(screen.getByRole('alert')).toHaveTextContent('No sabemos si se guardó');
  });
});

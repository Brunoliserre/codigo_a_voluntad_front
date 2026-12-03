import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import Icon from './Icon.jsx';
import catalogo from './Icon.catalogo.jsx';
import { ICONOS } from './iconos.jsx';

afterEach(() => vi.restoreAllMocks());

describe('Icon', () => {
  test('por defecto es decorativo: oculto para el lector de pantalla y sin foco', () => {
    const { container } = render(<Icon nombre="pin" />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
    expect(svg).not.toHaveAttribute('role');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  test('con titulo es una imagen con ese nombre accesible', () => {
    render(<Icon nombre="mensajes" titulo="Mensajes" />);

    const imagen = screen.getByRole('img', { name: 'Mensajes' });
    expect(imagen).not.toHaveAttribute('aria-hidden');
  });

  test('dibuja cada ícono del sprite con su contenido', () => {
    for (const nombre of Object.keys(ICONOS)) {
      const { container, unmount } = render(<Icon nombre={nombre} />);
      const svg = container.querySelector('svg');

      expect(svg, nombre).toHaveAttribute('data-icono', nombre);
      expect(svg, nombre).toHaveAttribute('viewBox', '0 0 24 24');
      expect(svg.children.length, nombre).toBeGreaterThan(0);
      unmount();
    }
  });

  test('junta los íconos de todas las pantallas de la maqueta, sin duplicar', () => {
    const nombres = Object.keys(ICONOS);

    expect(nombres).toHaveLength(20);
    expect(new Set(nombres).size).toBe(nombres.length);
    expect(nombres).toEqual(
      expect.arrayContaining([
        'pin',
        'luna',
        'sol',
        'lista',
        'mapa',
        'check',
        'abajo',
        'arriba',
        'persona',
      ])
    );
  });

  test('desplegar (chevrón) y menu (hamburguesa) son íconos de línea, como los de la navegación', () => {
    for (const nombre of ['desplegar', 'menu']) {
      expect(ICONOS[nombre]?.trazo, nombre).toBe(true);
      const { container, unmount } = render(<Icon nombre={nombre} />);
      expect(
        container.querySelector(`svg[data-icono="${nombre}"] path`),
        nombre
      ).toBeInTheDocument();
      unmount();
    }
  });

  test('un nombre inexistente avisa por consola y no dibuja nada', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<Icon nombre="no-existe" />);

    expect(container).toBeEmptyDOMElement();
    expect(aviso).toHaveBeenCalledTimes(1);
    expect(aviso.mock.calls[0][0]).toContain('no-existe');
  });

  test('un nombre heredado de Object no cuenta como ícono', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<Icon nombre="toString" />);

    expect(container).toBeEmptyDOMElement();
    expect(aviso).toHaveBeenCalled();
  });

  test('pasa className y el resto de las props al svg', () => {
    const { container } = render(<Icon nombre="check" className="extra" data-prueba="x" />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveClass('extra');
    expect(svg).toHaveAttribute('data-prueba', 'x');
  });
});

describe('entrada de /catalogo', () => {
  test.each(catalogo.variantes.map((variante) => [variante.nombre, variante.render]))(
    'la variante «%s» se monta sin errores',
    (_nombre, Muestra) => {
      const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { container } = render(<Muestra />);

      expect(container.querySelector('svg')).toBeInTheDocument();
      expect(aviso).not.toHaveBeenCalled();
    }
  );
});

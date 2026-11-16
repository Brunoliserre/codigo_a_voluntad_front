import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import Icon from '../Icon/Icon.jsx';
import Button from './Button.jsx';
import catalogo from './Button.catalogo.jsx';

describe('Button', () => {
  test('es un <button> real con type="button" por defecto', () => {
    render(<Button>Guardar cambios</Button>);

    const boton = screen.getByRole('button', { name: 'Guardar cambios' });
    expect(boton.tagName).toBe('BUTTON');
    expect(boton).toHaveAttribute('type', 'button');
  });

  test('type="submit" envía el formulario', async () => {
    const alEnviar = vi.fn((e) => e.preventDefault());
    render(
      <form onSubmit={alEnviar}>
        <Button type="submit">Crear mi cuenta para colaborar</Button>
      </form>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Crear mi cuenta para colaborar' }));

    expect(alEnviar).toHaveBeenCalledTimes(1);
  });

  test('un botón por defecto no envía el formulario que lo contiene', async () => {
    const alEnviar = vi.fn((e) => e.preventDefault());
    render(
      <form onSubmit={alEnviar}>
        <Button>Cancelar</Button>
      </form>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(alEnviar).not.toHaveBeenCalled();
  });

  test('se activa con el mouse, con Enter y con Espacio', async () => {
    const alTocar = vi.fn();
    const usuario = userEvent.setup();
    render(<Button onClick={alTocar}>Aceptar a Juan Pérez</Button>);

    const boton = screen.getByRole('button', { name: 'Aceptar a Juan Pérez' });
    await usuario.click(boton);
    expect(alTocar).toHaveBeenCalledTimes(1);

    // Con el teclado: se llega con Tab desde fuera del botón
    boton.blur();
    await usuario.tab();
    expect(boton).toHaveFocus();
    await usuario.keyboard('{Enter}');
    expect(alTocar).toHaveBeenCalledTimes(2);
    await usuario.keyboard(' ');
    expect(alTocar).toHaveBeenCalledTimes(3);
  });

  test('cada variante y tamaño llega al elemento para el estilo', () => {
    render(
      <>
        <Button variante="principal">Uno</Button>
        <Button variante="peligro-lleno" tamano="chico">
          Dos
        </Button>
        <Button variante="inventada">Tres</Button>
      </>
    );

    expect(screen.getByRole('button', { name: 'Uno' })).toHaveAttribute(
      'data-variante',
      'principal'
    );
    const dos = screen.getByRole('button', { name: 'Dos' });
    expect(dos).toHaveAttribute('data-variante', 'peligro-lleno');
    expect(dos).toHaveAttribute('data-tamano', 'chico');
    // Una variante desconocida cae en la neutra, no rompe
    expect(screen.getByRole('button', { name: 'Tres' })).toHaveAttribute(
      'data-variante',
      'secundario'
    );
  });

  describe('deshabilitado', () => {
    test('disabled: no se activa y no recibe foco', async () => {
      const alTocar = vi.fn();
      const usuario = userEvent.setup();
      render(
        <Button disabled onClick={alTocar}>
          Postularme
        </Button>
      );

      const boton = screen.getByRole('button', { name: 'Postularme' });
      expect(boton).toBeDisabled();
      await usuario.click(boton);
      await usuario.tab();

      expect(alTocar).not.toHaveBeenCalled();
      expect(boton).not.toHaveFocus();
    });

    test('aria-disabled: sigue alcanzable con Tab, explica por qué y el clic no hace nada', async () => {
      const alTocar = vi.fn();
      const usuario = userEvent.setup();
      render(
        <>
          <Button aria-disabled="true" aria-describedby="motivo" onClick={alTocar}>
            Aceptar a Lucía Benítez
          </Button>
          <p id="motivo">Los lugares de este perfil están completos.</p>
        </>
      );

      await usuario.tab();
      const boton = screen.getByRole('button', { name: 'Aceptar a Lucía Benítez' });
      expect(boton).toHaveFocus();
      expect(boton).toHaveAccessibleDescription('Los lugares de este perfil están completos.');
      await usuario.keyboard('{Enter}');
      await usuario.click(boton);

      expect(alTocar).not.toHaveBeenCalled();
    });
  });

  describe('cargando', () => {
    function Envio({ alTocar = () => {}, cargando = true }) {
      return (
        <form onSubmit={(e) => e.preventDefault()}>
          <Button
            type="submit"
            variante="principal"
            cargando={cargando}
            textoCargando="Enviando postulación…"
            onClick={alTocar}
          >
            Postularme a Frontend
          </Button>
        </form>
      );
    }

    test('dice qué pasa con texto visible, aria-busy y aria-disabled', () => {
      render(<Envio />);

      const boton = screen.getByRole('button', { name: 'Enviando postulación…' });
      expect(boton).toHaveAttribute('aria-busy', 'true');
      expect(boton).toHaveAttribute('aria-disabled', 'true');
      expect(boton).not.toBeDisabled();
    });

    test('en reposo no está ocupado y su nombre es el de la acción', () => {
      render(<Envio cargando={false} />);

      const boton = screen.getByRole('button', { name: 'Postularme a Frontend' });
      expect(boton).not.toHaveAttribute('aria-busy');
      expect(boton).not.toHaveAttribute('aria-disabled');
    });

    test('no hace nada al tocarlo ni envía el formulario otra vez, y conserva el foco', async () => {
      const alTocar = vi.fn();
      const alEnviar = vi.fn((e) => e.preventDefault());
      const usuario = userEvent.setup();
      render(
        <form onSubmit={alEnviar}>
          <Button type="submit" cargando textoCargando="Enviando postulación…" onClick={alTocar}>
            Postularme a Frontend
          </Button>
        </form>
      );

      const boton = screen.getByRole('button', { name: 'Enviando postulación…' });
      await usuario.click(boton);
      await usuario.keyboard('{Enter}');

      expect(alTocar).not.toHaveBeenCalled();
      expect(alEnviar).not.toHaveBeenCalled();
      expect(boton).toHaveFocus();
    });

    test('anuncia el estado en una región de estado, que está antes de que haga falta', () => {
      const { rerender } = render(<Envio cargando={false} />);
      const region = screen.getByRole('status');
      expect(region).toBeEmptyDOMElement();

      rerender(<Envio cargando />);

      expect(screen.getByRole('status')).toBe(region);
      expect(region).toHaveTextContent('Enviando postulación…');
    });

    test('reserva el texto de las dos etapas: el botón no cambia de ancho', () => {
      const { container, rerender } = render(<Envio cargando={false} />);
      const textoEnReposo = container.querySelector('button').textContent;

      rerender(<Envio cargando />);
      const textoOcupado = container.querySelector('button').textContent;

      // Los dos textos siguen en el botón; el que no corresponde queda oculto para todos.
      expect(textoEnReposo).toContain('Postularme a Frontend');
      expect(textoEnReposo).toContain('Enviando postulación…');
      expect(textoOcupado).toBe(textoEnReposo);
      expect(container.querySelectorAll('button [aria-hidden="true"]').length).toBeGreaterThan(0);
    });

    test('sin textoCargando no hay región de estado extra', () => {
      render(<Button cargando>Guardar</Button>);

      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Guardar' })).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('como enlace', () => {
    test('con href dibuja un <a> con el mismo estilo y sin type', () => {
      render(
        <Button href="/proyectos/12" variante="sutil">
          Ver y postularme
        </Button>
      );

      const enlace = screen.getByRole('link', { name: 'Ver y postularme' });
      expect(enlace).toHaveAttribute('href', '/proyectos/12');
      expect(enlace).not.toHaveAttribute('type');
      expect(enlace).toHaveAttribute('data-variante', 'sutil');
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    test('se activa con Enter, como cualquier enlace', async () => {
      const alTocar = vi.fn((e) => e.preventDefault());
      const usuario = userEvent.setup();
      render(
        <Button href="/explorar" onClick={alTocar}>
          Explorar proyectos
        </Button>
      );

      await usuario.tab();
      expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveFocus();
      await usuario.keyboard('{Enter}');

      expect(alTocar).toHaveBeenCalledTimes(1);
    });

    test('as: dibuja el componente que se le pase, por ejemplo el Link del enrutador', () => {
      function Enlace({ to, children, ...rest }) {
        return (
          <a href={to} {...rest}>
            {children}
          </a>
        );
      }
      render(
        <Button as={Enlace} to="/mi-actividad">
          Ir a Mi actividad
        </Button>
      );

      const enlace = screen.getByRole('link', { name: 'Ir a Mi actividad' });
      expect(enlace).toHaveAttribute('href', '/mi-actividad');
      expect(enlace).not.toHaveAttribute('type');
    });
  });

  test('icono: se dibuja antes del texto y no cambia el nombre accesible', () => {
    const { container } = render(<Button icono={<Icon nombre="pin" />}>Ver en el mapa</Button>);

    expect(screen.getByRole('button', { name: 'Ver en el mapa' })).toBeInTheDocument();
    expect(container.querySelector('button svg[data-icono="pin"]')).toBeInTheDocument();
  });

  test('cargando reemplaza al ícono por el indicador, sin perder el lugar', () => {
    const { container } = render(
      <Button icono={<Icon nombre="check" />} cargando textoCargando="Guardando…">
        Guardar
      </Button>
    );

    // El ícono sigue ocupando su sitio (oculto) y el indicador va en el mismo lugar
    expect(container.querySelector('button svg[data-icono="check"]')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeInTheDocument();
  });

  test('soloIcono: se ve solo el ícono y el texto queda como nombre accesible', () => {
    render(
      <Button
        variante="plano"
        tamano="chico"
        soloIcono
        icono={<Icon nombre="menu" />}
        aria-expanded={false}
      >
        Menú
      </Button>
    );

    const boton = screen.getByRole('button', { name: 'Menú' });
    expect(boton.querySelector('svg[data-icono="menu"]')).toBeInTheDocument();
    // El texto sigue en el botón, visualmente oculto (no aria-hidden: es el nombre)
    const texto = screen.getByText('Menú');
    expect(texto).toHaveClass('visually-hidden');
    expect(texto.closest('[aria-hidden]')).toBeNull();
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(boton).toHaveAttribute('data-variante', 'plano');
  });

  test('sin soloIcono el texto se ve', () => {
    render(<Button icono={<Icon nombre="menu" />}>Menú</Button>);

    expect(screen.getByText('Menú')).not.toHaveClass('visually-hidden');
  });

  test('anchoCompleto, className y el resto de las props llegan al botón', () => {
    render(
      <Button anchoCompleto className="extra" data-prueba="x" aria-label="Cerrar aviso">
        ×
      </Button>
    );

    const boton = screen.getByRole('button', { name: 'Cerrar aviso' });
    expect(boton).toHaveClass('extra');
    expect(boton).toHaveAttribute('data-prueba', 'x');
  });
});

describe('entrada de /catalogo', () => {
  test.each(catalogo.variantes.map((variante) => [variante.nombre, variante.render]))(
    'la variante «%s» se monta sin errores',
    (_nombre, Muestra) => {
      const { container } = render(<Muestra />);

      expect(container.querySelector('button, a')).toBeInTheDocument();
    }
  );
});

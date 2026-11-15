import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import ErrorPage from './ErrorPage.jsx';

function montar(props) {
  return render(
    <MemoryRouter>
      <ErrorPage {...props} />
    </MemoryRouter>
  );
}

describe('ErrorPage', () => {
  test('por defecto es un 404: dice qué pasó y sugiere ir a Explorar', () => {
    montar({});

    expect(
      screen.getByRole('heading', { level: 1, name: 'No encontramos esta página' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
  });

  test('sin permiso (403): explica y ofrece volver o ingresar con otra cuenta', () => {
    montar({ tipo: 'sin-permiso' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'No tenés permiso para ver esta página' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ingresar con otra cuenta' })).toHaveAttribute(
      'href',
      '/ingresar'
    );
  });

  test('sesión vencida (401): lleva al login con la ruta recibida y dice que se vuelve al origen', () => {
    montar({ tipo: 'sesion-vencida', rutaIngreso: '/ingresar?volver=%2Fproyectos%2F7' });

    expect(screen.getByRole('heading', { level: 1, name: 'Tu sesión venció' })).toBeInTheDocument();
    expect(screen.getByText(/volvés a la página donde estabas/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ingresar de nuevo' })).toHaveAttribute(
      'href',
      '/ingresar?volver=%2Fproyectos%2F7'
    );
  });

  test('ningún tipo muestra códigos de estado crudos', () => {
    for (const tipo of [
      'no-existe',
      'sin-permiso',
      'sesion-vencida',
      'red',
      'servidor',
      'inesperado',
    ]) {
      const { container, unmount } = montar({ tipo, onReintentar: () => {} });
      expect(container.textContent).not.toMatch(/\b(401|403|404|500|503)\b/);
      unmount();
    }
  });

  test('sin reintento, ningún tipo muestra códigos de estado crudos', () => {
    for (const tipo of ['no-existe', 'sin-permiso', 'sesion-vencida']) {
      const { container, unmount } = montar({ tipo });
      expect(container.textContent).not.toMatch(/\b(401|403|404)\b/);
      unmount();
    }
  });

  test('un tipo desconocido cae en el 404', () => {
    montar({ tipo: 'otro' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'No encontramos esta página' })
    ).toBeInTheDocument();
  });

  test('titulo y descripcion reemplazan el texto del tipo', () => {
    montar({
      titulo: 'No encontramos este proyecto',
      descripcion: 'Puede que el colectivo lo haya eliminado.',
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'No encontramos este proyecto' })
    ).toBeInTheDocument();
    expect(screen.getByText('Puede que el colectivo lo haya eliminado.')).toBeInTheDocument();
  });

  test('acciones reemplaza los enlaces del tipo y el primero es el principal', () => {
    montar({ acciones: [{ texto: 'Volver al proyecto', href: '/proyectos/7' }] });

    const enlaces = screen.getAllByRole('link');
    expect(enlaces).toHaveLength(1);
    expect(enlaces[0]).toHaveAccessibleName('Volver al proyecto');
    expect(enlaces[0]).toHaveAttribute('href', '/proyectos/7');
  });

  test('los enlaces son Button: el primero principal y los demás de contorno', () => {
    montar({ tipo: 'sin-permiso' });

    const [primero, segundo] = screen.getAllByRole('link');
    expect(primero).toHaveAttribute('data-variante', 'principal');
    expect(segundo).toHaveAttribute('data-variante', 'contorno');
  });

  test('al montarse el foco va al h1, que es alcanzable por código pero no por Tab', () => {
    montar({ tipo: 'sesion-vencida' });

    const titulo = screen.getByRole('heading', { level: 1 });
    expect(titulo).toHaveFocus();
    expect(titulo).toHaveAttribute('tabindex', '-1');
  });

  test('con enfocar={false} no mueve el foco', () => {
    montar({ enfocar: false });

    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
  });

  test('tituloRef entrega el encabezado a la pantalla', () => {
    const ref = createRef();
    montar({ tituloRef: ref, enfocar: false });

    expect(ref.current).toBe(screen.getByRole('heading', { level: 1 }));
  });

  test('nivelTitulo permite usarlo dentro de una vista que ya tiene su h1', () => {
    montar({ nivelTitulo: 3, enfocar: false });

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
  });

  test('recurso cambia el texto del 403 para un recurso concreto', () => {
    montar({ tipo: 'sin-permiso', recurso: 'este proyecto' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'No tenés permiso para ver este proyecto' })
    ).toBeInTheDocument();
    expect(screen.getByText(/Tu cuenta no tiene acceso a este proyecto\./)).toBeInTheDocument();
  });

  test('recurso también vale para el 404 y titulo sigue mandando sobre él', () => {
    const { unmount } = montar({ tipo: 'no-existe', recurso: 'este proyecto' });
    expect(
      screen.getByRole('heading', { level: 1, name: 'No encontramos este proyecto' })
    ).toBeInTheDocument();
    expect(screen.getByText(/que este proyecto ya no exista/)).toBeInTheDocument();
    unmount();

    montar({ tipo: 'no-existe', recurso: 'este proyecto', titulo: 'Otro título' });
    expect(screen.getByRole('heading', { level: 1, name: 'Otro título' })).toBeInTheDocument();
  });

  test('error de red: dice qué pasó y, con onReintentar, «Reintentar» es un botón y la acción principal', () => {
    const onReintentar = vi.fn();
    montar({ tipo: 'red', onReintentar, rutaInicio: '/mis-proyectos' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'No pudimos cargar esta página' })
    ).toBeInTheDocument();
    expect(screen.getByText(FRASES.RED)).toBeInTheDocument();
    const boton = screen.getByRole('button', { name: 'Reintentar' });
    expect(boton).toHaveAttribute('data-variante', 'principal');
    expect(boton).toHaveAttribute('type', 'button');
    const inicio = screen.getByRole('link', { name: 'Ir al inicio' });
    expect(inicio).toHaveAttribute('href', '/mis-proyectos');
    expect(inicio).toHaveAttribute('data-variante', 'contorno');

    fireEvent.click(boton);
    expect(onReintentar).toHaveBeenCalledTimes(1);
  });

  test('error de red sin onReintentar: solo «Ir al inicio», como principal', () => {
    montar({ tipo: 'red' });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'data-variante',
      'principal'
    );
  });

  test('reintentando: el botón dice «Reintentando…», queda aria-busy y no responde', () => {
    const onReintentar = vi.fn();
    montar({ tipo: 'red', onReintentar, reintentando: true });

    const boton = screen.getByRole('button', { name: 'Reintentando…' });
    expect(boton).toHaveAttribute('aria-busy', 'true');
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(boton);
    expect(onReintentar).not.toHaveBeenCalled();
  });

  test('error del servidor: la frase inesperada y el recurso en el título', () => {
    montar({
      tipo: 'servidor',
      recurso: 'tus postulaciones',
      textoReintentar: 'Volver a cargar',
      onReintentar: () => {},
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'No pudimos cargar tus postulaciones' })
    ).toBeInTheDocument();
    expect(screen.getByText(FRASES.INESPERADO)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Volver a cargar' })).toBeInTheDocument();
  });

  test('error inesperado: inicio y Explorar', () => {
    montar({ tipo: 'inesperado' });

    expect(screen.getByRole('heading', { level: 1, name: 'Algo salió mal' })).toBeInTheDocument();
    const [inicio, explorar] = screen.getAllByRole('link');
    expect(inicio).toHaveAccessibleName('Ir al inicio');
    expect(explorar).toHaveAccessibleName('Explorar proyectos');
  });

  test('acciones mezcla enlaces y botones; principal: true marca la principal', () => {
    const alTocar = vi.fn();
    montar({
      acciones: [
        { texto: 'Volver a cargar', onClick: alTocar },
        { texto: 'Ir a Mis proyectos', href: '/mis-proyectos', principal: true },
        { texto: 'Ir al inicio', href: '/' },
      ],
    });

    const boton = screen.getByRole('button', { name: 'Volver a cargar' });
    expect(boton).toHaveAttribute('data-variante', 'contorno');
    expect(screen.getByRole('link', { name: 'Ir a Mis proyectos' })).toHaveAttribute(
      'data-variante',
      'principal'
    );
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'data-variante',
      'contorno'
    );
    fireEvent.click(boton);
    expect(alTocar).toHaveBeenCalledTimes(1);
  });

  test('una acción botón puede estar cargando con su propio texto', () => {
    const alTocar = vi.fn();
    montar({
      acciones: [
        {
          texto: 'Volver a cargar',
          onClick: alTocar,
          cargando: true,
          textoCargando: 'Volviendo a cargar…',
        },
      ],
    });

    const boton = screen.getByRole('button', { name: 'Volviendo a cargar…' });
    expect(boton).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(boton);
    expect(alTocar).not.toHaveBeenCalled();
  });

  test('onReintentar se suma al principio de acciones y pasa a ser la principal', () => {
    montar({ onReintentar: () => {}, acciones: [{ texto: 'Ir al inicio', href: '/' }] });

    expect(screen.getByRole('button', { name: 'Reintentar' })).toHaveAttribute(
      'data-variante',
      'principal'
    );
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute(
      'data-variante',
      'contorno'
    );
  });

  test('sinEncabezado: no agrega encabezado, el título va en un párrafo y recibe el foco', () => {
    montar({ tipo: 'sin-permiso', recurso: 'este proyecto', sinEncabezado: true, nivelTitulo: 2 });

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    const titulo = screen.getByText('No tenés permiso para ver este proyecto');
    expect(titulo.tagName).toBe('P');
    expect(titulo).toHaveFocus();
    expect(titulo).toHaveAttribute('tabindex', '-1');
  });
});

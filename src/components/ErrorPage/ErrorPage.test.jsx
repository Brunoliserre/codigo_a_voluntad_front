import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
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
});

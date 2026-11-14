import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { Rol } from '../lib/enums.js';
import RutaPrivada from './RutaPrivada.jsx';
import SesionProvider from './SesionProvider.jsx';
import useSesion from './useSesion.js';

function QuienSoy() {
  const { usuario, cargando } = useSesion();
  return (
    <p>
      {usuario ? `Con sesión: ${usuario.rol}` : 'Sin sesión'}
      {cargando ? ' (cargando)' : ''}
    </p>
  );
}

describe('sesión (punto de enganche de X-09)', () => {
  test('fuera de un SesionProvider no hay sesión', () => {
    render(<QuienSoy />);
    expect(screen.getByText('Sin sesión')).toBeInTheDocument();
  });

  test('SesionProvider entrega el usuario que recibe', () => {
    render(
      <SesionProvider usuario={{ id: 'u1', email: 'a@b.example', rol: Rol.COLECTIVO }}>
        <QuienSoy />
      </SesionProvider>
    );
    expect(screen.getByText('Con sesión: COLECTIVO')).toBeInTheDocument();
  });

  test('RutaPrivada hoy deja pasar: dibuja sus rutas hijas o sus children', () => {
    const router = createMemoryRouter(
      [
        {
          element: <RutaPrivada roles={[Rol.COLABORADORA]} />,
          children: [{ path: 'perfil', element: <h1>Mi perfil</h1> }],
        },
        {
          path: 'organizacion',
          element: (
            <RutaPrivada roles={[Rol.COLECTIVO]}>
              <h1>Mi organización</h1>
            </RutaPrivada>
          ),
        },
      ],
      { initialEntries: ['/perfil'] }
    );
    render(<RouterProvider router={router} />);
    expect(screen.getByRole('heading', { name: 'Mi perfil' })).toBeInTheDocument();
  });
});

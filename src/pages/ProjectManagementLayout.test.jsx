import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { ID, entrarComo } from '../mocks';
import ToastProvider from '../components/Toast/ToastProvider.jsx';
import { renderConQuery } from '../test/conQuery.jsx';
import ProjectManagementLayout from './ProjectManagementLayout.jsx';

const ID_PROYECTO = ID.proyecto.turnos;
const estilos = readFileSync(
  join(import.meta.dirname, 'ProjectManagementLayout.module.css'),
  'utf8'
);

describe('ProjectManagementLayout', () => {
  test('el enlace a la página pública mantiene su texto, su destino y la clase que le da 44 px de alto', () => {
    const usuario = entrarComo('colectivo');
    const router = createMemoryRouter(
      [
        {
          path: '/mis-proyectos/:id',
          element: <ProjectManagementLayout />,
          children: [{ path: 'avance', element: <p>Sección</p> }],
        },
      ],
      { initialEntries: [`/mis-proyectos/${ID_PROYECTO}/avance`] }
    );
    renderConQuery(
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>,
      { usuario }
    );

    const enlace = screen.getByRole('link', { name: 'Ver la página pública del proyecto' });
    expect(enlace).toHaveAttribute('href', `/proyectos/${ID_PROYECTO}`);
    expect(enlace.className).toMatch(/enlacePublico/);
  });

  test('esa clase le da el alto de un control con el token, sin px sueltos', () => {
    expect(estilos).toMatch(/min-block-size:\s*var\(--toque-minimo\)/);
    expect(estilos).not.toMatch(/\d+px/);
  });
});

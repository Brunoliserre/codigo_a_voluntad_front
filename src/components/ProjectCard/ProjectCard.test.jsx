import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import catalogo from './ProjectCard.catalogo.jsx';
import ProjectCard from './ProjectCard.jsx';
import { habilidadesDelProyecto, ocupadosPorPerfil, textoUbicacion } from './proyecto.js';

const proyecto = (id) => proyectoDTO(db.proyectos.find((p) => p.id === id));

function PaginaProyecto() {
  const { id } = useParams();
  return <h1>Página del proyecto {id}</h1>;
}

function montar(dto, props) {
  return render(
    <MemoryRouter initialEntries={['/proyectos']}>
      <Routes>
        <Route path="/proyectos" element={<ProjectCard proyecto={dto} {...props} />} />
        <Route path="/proyectos/:id" element={<PaginaProyecto />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProjectCard', () => {
  test('es un artículo con el título como encabezado y único enlace, a /proyectos/:id', () => {
    const dto = proyecto(ID.proyecto.turnos);
    montar(dto);

    const tarjeta = screen.getByRole('article', { name: 'Sistema de turnos para el comedor' });
    expect(
      within(tarjeta).getByRole('heading', { level: 3, name: 'Sistema de turnos para el comedor' })
    ).toBeInTheDocument();
    const enlaces = within(tarjeta).getAllByRole('link');
    expect(enlaces).toHaveLength(1);
    expect(enlaces[0]).toHaveAttribute('href', `/proyectos/${dto.id}`);
    expect(within(tarjeta).queryByRole('button')).not.toBeInTheDocument();
  });

  test.each([
    [3, '3 postulaciones pendientes'],
    [1, '1 postulación pendiente'],
    [0, 'Sin pendientes'],
  ])('con pendientes=%i dice «%s» en texto', (pendientes, texto) => {
    montar(proyecto(ID.proyecto.turnos), { pendientes });

    const tarjeta = screen.getByRole('article', { name: 'Sistema de turnos para el comedor' });
    expect(within(tarjeta).getByText(texto)).toBeInTheDocument();
    // Sigue siendo un solo enlace por tarjeta: las pendientes son texto
    expect(within(tarjeta).getAllByRole('link')).toHaveLength(1);
  });

  test.each([undefined, null])(
    'con pendientes=%s la tarjeta no dice nada de pendientes',
    (pendientes) => {
      montar(proyecto(ID.proyecto.turnos), { pendientes });

      expect(screen.queryByText(/pendiente/i)).not.toBeInTheDocument();
    }
  );

  test('muestra colectivo y ubicación del contrato X-04', () => {
    montar(proyecto(ID.proyecto.turnos));

    expect(screen.getByText('Comedor Alegre')).toBeInTheDocument();
    expect(screen.getByText(/Liniers, Ciudad Autónoma de Buenos Aires/)).toBeInTheDocument();
  });

  test('el estado va en palabras, con el rótulo de lib/enums.js', () => {
    montar(proyecto(ID.proyecto.turnos));
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('Estado del proyecto:', { exact: false })).toBeInTheDocument();
  });

  test('con búsqueda abierta lista el cupo de cada perfil en texto, también el completo y el sin límite', () => {
    const { container } = montar(proyecto(ID.proyecto.turnos));

    const cupos = screen.getByRole('list', { name: 'Perfiles y cupos' });
    expect(within(cupos).getAllByRole('listitem')).toHaveLength(3);
    expect(container).toHaveTextContent('1 de 2 lugares ocupados');
    expect(container).toHaveTextContent('1 de 1 lugar ocupado · cupo completo');
    expect(container).toHaveTextContent('0 lugares ocupados, sin límite');
    // El perfil sin límite también es un CupoChip: la cifra va en el mismo <b> que los demás.
    expect(within(cupos).getByText(/lugares? ocupados?, sin límite/).tagName).toBe('B');
  });

  test('lista las habilidades requeridas sin repetir', () => {
    montar(proyecto(ID.proyecto.turnos));

    const lista = screen.getByRole('list', { name: 'Habilidades que busca' });
    const nombres = within(lista)
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(nombres).toEqual([...new Set(nombres)]);
    expect(nombres.length).toBeGreaterThan(0);
  });

  test('sin recibir postulaciones el rótulo de las habilidades no dice que busca', () => {
    for (const id of [ID.proyecto.catalogoBibliotecas, ID.proyecto.portalCooperativas]) {
      const { unmount } = montar(proyecto(id));
      expect(screen.getByRole('list', { name: 'Habilidades' })).toBeInTheDocument();
      expect(screen.queryByRole('list', { name: 'Habilidades que busca' })).toBeNull();
      unmount();
    }
  });

  test('sin búsqueda no muestra cupos y dice por qué', () => {
    montar(proyecto(ID.proyecto.catalogoBibliotecas));

    expect(screen.queryByRole('list', { name: 'Perfiles y cupos' })).toBeNull();
    expect(screen.getByText('No recibe postulaciones por ahora.')).toBeInTheDocument();
  });

  test('con todos los perfiles completos lo dice en palabras', () => {
    const dto = proyecto(ID.proyecto.turnos);
    montar({ ...dto, perfiles: dto.perfiles.filter((p) => p.id === ID.perfil.turnosBackend) });

    expect(screen.getByText('Todos los perfiles tienen el cupo completo.')).toBeInTheDocument();
  });

  test('finalizado: estado y motivo en palabras, avance del último logro', () => {
    montar(proyecto(ID.proyecto.portalCooperativas));

    expect(screen.getByText('Finalizado')).toBeInTheDocument();
    expect(screen.getByText('El proyecto terminó y no recibe postulaciones.')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Avance' })).toHaveAttribute(
      'aria-valuenow',
      '100'
    );
  });

  test('sin logros no dibuja una barra vacía: lo dice', () => {
    montar(proyecto(ID.proyecto.catalogoBibliotecas));

    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByText('todavía sin logros cargados.', { exact: false })).toBeInTheDocument();
  });

  test('con Tab hay una sola parada y Enter abre el proyecto', async () => {
    const user = userEvent.setup();
    const dto = proyecto(ID.proyecto.turnos);
    montar(dto);

    await user.tab();
    expect(screen.getByRole('link', { name: dto.titulo })).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();

    await user.tab({ shift: true });
    await user.keyboard('{Enter}');
    expect(
      screen.getByRole('heading', { level: 1, name: `Página del proyecto ${dto.id}` })
    ).toBeInTheDocument();
  });

  test('el nivel del título se puede cambiar', () => {
    montar(proyecto(ID.proyecto.turnos), { nivelTitulo: 2 });
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
  });

  test('con `enlace`, el título lleva a otro destino (Mis proyectos: la gestión)', () => {
    const dto = proyecto(ID.proyecto.turnos);
    montar(dto, { enlace: `/mis-proyectos/${dto.id}/postulaciones` });
    expect(screen.getByRole('link', { name: dto.titulo })).toHaveAttribute(
      'href',
      `/mis-proyectos/${dto.id}/postulaciones`
    );
  });

  test('el mismo proyecto dos veces en la página no repite ids', () => {
    const dto = proyecto(ID.proyecto.turnos);
    const { container } = render(
      <MemoryRouter>
        <ProjectCard proyecto={dto} />
        <ProjectCard proyecto={dto} />
      </MemoryRouter>
    );

    const ids = [...container.querySelectorAll('[id]')].map((nodo) => nodo.id);
    expect(ids).toEqual([...new Set(ids)]);
    const [primera, segunda] = screen.getAllByRole('article', { name: dto.titulo });
    expect(within(segunda).getByRole('list', { name: 'Perfiles y cupos' })).not.toBe(
      within(primera).getByRole('list', { name: 'Perfiles y cupos' })
    );
    expect(segunda.getAttribute('aria-labelledby')).not.toBe(
      primera.getAttribute('aria-labelledby')
    );
  });

  test('ayudantes: ubicación, habilidades y ocupados', () => {
    expect(textoUbicacion(null)).toBe('Alcance nacional');
    const dto = proyecto(ID.proyecto.turnos);
    expect(ocupadosPorPerfil(dto).get(ID.perfil.turnosBackend)).toBe(1);
    expect(habilidadesDelProyecto({ perfiles: [] })).toEqual([]);
  });

  test('toda variante del catálogo se monta', () => {
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { unmount } = render(
        <MemoryRouter>
          <Muestra />
        </MemoryRouter>
      );
      expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
      unmount();
    }
  });
});

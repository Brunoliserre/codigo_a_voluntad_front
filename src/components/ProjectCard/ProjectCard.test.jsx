import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import catalogo from './ProjectCard.catalogo.jsx';
import ProjectCard, { ListaDeProyectos } from './ProjectCard.jsx';
import {
  habilidadesDelProyecto,
  ocupadosPorPerfil,
  perfilesQueBuscan,
  textoHabilidades,
  textoMasPerfiles,
  textoUbicacion,
} from './proyecto.js';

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

// El texto de un nodo sin lo que se oculta a un lado o al otro: lo que se ve (sin .visually-hidden) y lo que oye un
// lector de pantalla (sin aria-hidden)
function textoSin(nodo, selector) {
  const copia = nodo.cloneNode(true);
  for (const oculto of copia.querySelectorAll(selector)) oculto.remove();
  return copia.textContent.replace(/\s+/g, ' ').trim();
}
const textoALaVista = (nodo) => textoSin(nodo, '.visually-hidden');
const textoParaLectores = (nodo) => textoSin(nodo, '[aria-hidden="true"]');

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

  test('con búsqueda abierta lista solo los perfiles con lugar, con el cupo corto y lo que piden', () => {
    const dto = proyecto(ID.proyecto.turnos);
    montar(dto);

    const lista = screen.getByRole('list', { name: 'Perfiles que buscan gente' });
    const filas = within(lista).getAllByRole('listitem');
    // El de back-end tiene su único lugar ocupado: no se lista.
    expect(filas).toHaveLength(2);
    // Se ve «Nombre · cupo»; el «·» va oculto para el lector, que oye una coma
    expect(textoALaVista(filas[0])).toContain(
      'Desarrollo de la interfaz de reserva con React · 1 libre'
    );
    expect(textoALaVista(filas[1])).toContain('Diseño de la experiencia de reserva · sin límite');
    expect(textoParaLectores(filas[0])).toContain(
      'Desarrollo de la interfaz de reserva con React, 1 libre'
    );
    expect(textoParaLectores(filas[1])).toContain(
      'Diseño de la experiencia de reserva, sin límite'
    );
    for (const fila of filas) expect(textoParaLectores(fila)).not.toContain('·');
    expect(lista).not.toHaveTextContent('API de turnos');
    // Lo que pide cada perfil va debajo, en texto, con su nombre para lectores de pantalla.
    expect(filas[0]).toHaveTextContent(`Pide: ${textoHabilidades(dto.perfiles[0])}`);
    // Ni el rótulo viejo ni el cupo largo: esos quedan en la página del proyecto.
    expect(screen.queryByRole('list', { name: 'Habilidades que busca' })).toBeNull();
    expect(screen.queryByText(/lugares? ocupados?/)).toBeNull();
  });

  test('las habilidades de un perfil completo no se suman a la tarjeta', () => {
    const dto = proyecto(ID.proyecto.turnos);
    montar(dto);

    const backend = dto.perfiles.find((p) => p.id === ID.perfil.turnosBackend);
    const abiertos = dto.perfiles.filter((p) => p.id !== ID.perfil.turnosBackend);
    const soloDelBackend = backend.habilidadesRequeridas.filter(
      (h) => !abiertos.some((p) => p.habilidadesRequeridas.some((otra) => otra.id === h.id))
    );
    expect(soloDelBackend.length).toBeGreaterThan(0);
    const tarjeta = screen.getByRole('article', { name: dto.titulo });
    for (const habilidad of soloDelBackend) {
      expect(tarjeta).not.toHaveTextContent(habilidad.titulo);
    }
  });

  test('un perfil con la búsqueda cerrada no se lista aunque tenga lugar', () => {
    const dto = proyecto(ID.proyecto.turnos);
    const perfiles = dto.perfiles.map((p) =>
      p.cupo === null ? { ...p, aceptaPostulaciones: false, busquedaAbierta: false } : p
    );
    montar({ ...dto, perfiles });

    const lista = screen.getByRole('list', { name: 'Perfiles que buscan gente' });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(1);
    expect(lista).not.toHaveTextContent('sin límite');
  });

  test.each([
    [3, '… y 1 perfil más'],
    [5, '… y 3 perfiles más'],
  ])('con %i perfiles que buscan gente muestra 2 y «%s»', (cantidad, texto) => {
    const dto = proyecto(ID.proyecto.turnos);
    const base = dto.perfiles.find((p) => p.cupo === null);
    const perfiles = Array.from({ length: cantidad }, (_, i) => ({
      ...base,
      id: `perfil-${i}`,
      descripcion: `Perfil número ${i + 1}`,
    }));
    montar({ ...dto, perfiles, colaboraciones: [] });

    const lista = screen.getByRole('list', { name: 'Perfiles que buscan gente' });
    const filas = within(lista).getAllByRole('listitem');
    expect(filas).toHaveLength(3);
    expect(filas[2]).toHaveTextContent(texto);
    expect(lista).not.toHaveTextContent('Perfil número 3');
  });

  test('sin perfiles que busquen gente lista las habilidades requeridas sin repetir', () => {
    montar(proyecto(ID.proyecto.portalCooperativas));

    const lista = screen.getByRole('list', { name: 'Habilidades' });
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

    expect(screen.queryByRole('list', { name: 'Perfiles que buscan gente' })).toBeNull();
    expect(screen.getByText('No recibe postulaciones por ahora.')).toBeInTheDocument();
  });

  test('con todos los perfiles completos lo dice en palabras', () => {
    const dto = proyecto(ID.proyecto.turnos);
    montar({ ...dto, perfiles: dto.perfiles.filter((p) => p.id === ID.perfil.turnosBackend) });

    expect(screen.getByText('Todos los perfiles tienen el cupo completo.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Perfiles que buscan gente' })).toBeNull();
    expect(screen.getByRole('list', { name: 'Habilidades' })).toBeInTheDocument();
  });

  test('con la búsqueda abierta pero los perfiles con lugar cerrados, dice que no recibe postulaciones', () => {
    const dto = proyecto(ID.proyecto.turnos);
    const perfiles = dto.perfiles.map((p) =>
      p.id === ID.perfil.turnosBackend ? p : { ...p, aceptaPostulaciones: false }
    );
    montar({ ...dto, perfiles });

    expect(screen.queryByRole('list', { name: 'Perfiles que buscan gente' })).toBeNull();
    expect(screen.getByText('No recibe postulaciones por ahora.')).toBeInTheDocument();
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
    expect(within(segunda).getByRole('list', { name: 'Perfiles que buscan gente' })).not.toBe(
      within(primera).getByRole('list', { name: 'Perfiles que buscan gente' })
    );
    expect(segunda.getAttribute('aria-labelledby')).not.toBe(
      primera.getAttribute('aria-labelledby')
    );
  });

  test('el contenido va en tres tramos: cabecera, cuerpo (lo que busca) y pie (el avance)', () => {
    montar(proyecto(ID.proyecto.turnos), { pendientes: 2 });

    const tarjeta = screen.getByRole('article', { name: 'Sistema de turnos para el comedor' });
    const tramos = [...tarjeta.children];
    expect(tramos).toHaveLength(3);
    const [cabecera, cuerpo, pie] = tramos;
    expect(within(cabecera).getByRole('heading', { level: 3 })).toBeInTheDocument();
    expect(within(cabecera).getByText('2 postulaciones pendientes')).toBeInTheDocument();
    expect(
      within(cuerpo).getByRole('list', { name: 'Perfiles que buscan gente' })
    ).toBeInTheDocument();
    expect(within(pie).getByRole('progressbar')).toBeInTheDocument();
    expect(within(cabecera).queryByRole('progressbar')).not.toBeInTheDocument();
  });

  test('sin perfiles que busquen gente, las habilidades y el motivo van en el cuerpo', () => {
    montar(proyecto(ID.proyecto.catalogoBibliotecas));

    const tarjeta = screen.getByRole('article');
    const [cabecera, cuerpo, pie] = tarjeta.children;
    expect(within(cuerpo).getByRole('list', { name: 'Habilidades' })).toBeInTheDocument();
    expect(within(cuerpo).getByText('No recibe postulaciones por ahora.')).toBeInTheDocument();
    expect(within(cabecera).queryByRole('list')).not.toBeInTheDocument();
    expect(within(pie).getByText(/^Avance/)).toBeInTheDocument();
  });

  test('ListaDeProyectos es la lista de las tarjetas, con la clase de la pantalla', () => {
    render(
      <MemoryRouter>
        <ListaDeProyectos className="grilla-de-la-pantalla" aria-label="Proyectos">
          <li>
            <ProjectCard proyecto={proyecto(ID.proyecto.turnos)} />
          </li>
          <li>
            <ProjectCard proyecto={proyecto(ID.proyecto.catalogoBibliotecas)} />
          </li>
        </ListaDeProyectos>
      </MemoryRouter>
    );

    const lista = screen.getByRole('list', { name: 'Proyectos' });
    expect(lista).toHaveClass('grilla-de-la-pantalla');
    const items = within(lista)
      .getAllByRole('listitem')
      .filter((li) => li.parentElement === lista);
    expect(items).toHaveLength(2);
    items.forEach((li) => expect(within(li).getByRole('article')).toBeInTheDocument());
  });

  test('ayudantes: ubicación, habilidades y ocupados', () => {
    expect(textoUbicacion(null)).toBe('Alcance nacional');
    const dto = proyecto(ID.proyecto.turnos);
    expect(ocupadosPorPerfil(dto).get(ID.perfil.turnosBackend)).toBe(1);
    expect(habilidadesDelProyecto({ perfiles: [] })).toEqual([]);
  });

  test('ayudantes: perfiles que buscan gente, habilidades en una frase y «… y N más»', () => {
    const dto = proyecto(ID.proyecto.turnos);
    expect(perfilesQueBuscan(dto).map((b) => b.cupoCorto)).toEqual(['1 libre', 'sin límite']);
    expect(perfilesQueBuscan({ ...dto, aceptaPostulaciones: false })).toEqual([]);
    // Sin el campo del perfil, vale `busquedaAbierta`.
    const sinCampo = dto.perfiles.map((p) => ({
      ...p,
      aceptaPostulaciones: undefined,
      busquedaAbierta: false,
    }));
    expect(perfilesQueBuscan({ ...dto, perfiles: sinCampo })).toEqual([]);
    expect(
      perfilesQueBuscan({
        aceptaPostulaciones: true,
        perfiles: [{ id: 'a', cupo: 3 }],
        colaboraciones: [],
      })[0].cupoCorto
    ).toBe('3 libres');
    expect(textoHabilidades({ habilidadesRequeridas: [] })).toBe('');
    expect(
      textoHabilidades({ habilidadesRequeridas: [{ titulo: 'React' }, 'Node', { titulo: 'SQL' }] })
    ).toBe('React, Node y SQL');
    expect(textoMasPerfiles(1)).toBe('… y 1 perfil más');
    expect(textoMasPerfiles(4)).toBe('… y 4 perfiles más');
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

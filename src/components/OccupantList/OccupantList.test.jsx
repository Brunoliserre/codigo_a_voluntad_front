import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import OccupantList, { Participaron } from './OccupantList.jsx';
import { NOMBRE_ANONIMA, nombreDe } from './ocupantes.js';
import catalogo from './OccupantList.catalogo.jsx';

const montar = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

const valentina = { id: 'o1', nombre: 'Valentina Ríos', desde: '2026-03-02' };
const lucia = { id: 'p1', nombre: 'Lucía Benítez', desde: '2025-09-01', hasta: '2026-01-20' };

describe('OccupantList: ocupantes y lugares libres', () => {
  test('cada ocupante con su nombre y «En el equipo desde el ‹fecha›»', () => {
    montar(<OccupantList ocupantes={[valentina, { id: 'o2', nombre: 'Federico Paz' }]} />);

    const filas = screen.getAllByRole('listitem');
    expect(filas).toHaveLength(2);
    expect(within(filas[0]).getByText('Valentina Ríos')).toBeInTheDocument();
    expect(filas[0]).toHaveTextContent('En el equipo desde el 2 de marzo de 2026');
    // sin fecha no se inventa una
    expect(filas[1]).not.toHaveTextContent('En el equipo desde');
  });

  test('los lugares libres van después de los ocupantes y dicen «Lugar libre»', () => {
    montar(<OccupantList ocupantes={[valentina]} libres={2} />);

    const filas = screen.getAllByRole('listitem');
    expect(filas).toHaveLength(3);
    expect(filas[1]).toHaveTextContent('Lugar libre');
    expect(filas[2]).toHaveTextContent('Lugar libre');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('textoLibre: un perfil que no recibe postulaciones dice «Lugar sin ocupar», no «Lugar libre»', () => {
    montar(<OccupantList ocupantes={[valentina]} libres={1} textoLibre="Lugar sin ocupar" />);

    const filas = screen.getAllByRole('listitem');
    expect(filas[1]).toHaveTextContent('Lugar sin ocupar');
    expect(screen.queryByText('Lugar libre')).not.toBeInTheDocument();
  });

  test('enlaceLibre: el enlace lleva al destino y su nombre accesible dice a qué perfil', () => {
    montar(
      <OccupantList
        libres={1}
        enlaceLibre={{
          to: { hash: 'perfil-1' },
          texto: 'Ver el perfil para postularte',
          contexto: 'a Frontend',
        }}
      />
    );

    const enlace = screen.getByRole('link', {
      name: 'Ver el perfil para postularte a Frontend',
    });
    expect(enlace).toHaveAttribute('href', '/#perfil-1');
  });

  test('libres inválidos (negativo, NaN, decimal) no rompen: se redondea hacia abajo y nunca es negativo', () => {
    const { rerender } = montar(<OccupantList ocupantes={[valentina]} libres={-3} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);

    rerender(
      <MemoryRouter>
        <OccupantList ocupantes={[valentina]} libres={Number.NaN} />
      </MemoryRouter>
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(1);

    rerender(
      <MemoryRouter>
        <OccupantList ocupantes={[valentina]} libres={1.9} />
      </MemoryRouter>
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  test('sin ocupantes ni lugares libres: la frase por defecto, sin lista', () => {
    montar(<OccupantList />);

    expect(screen.getByText('Todavía nadie ocupa este perfil.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  test('textoVacio propio o null', () => {
    const { rerender } = montar(<OccupantList textoVacio="No hay nadie." />);
    expect(screen.getByText('No hay nadie.')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <OccupantList textoVacio={null} />
      </MemoryRouter>
    );
    expect(screen.queryByText('No hay nadie.')).not.toBeInTheDocument();
    expect(screen.queryByText(/nadie/i)).not.toBeInTheDocument();
  });

  test('ocupantes nulo no rompe', () => {
    montar(<OccupantList ocupantes={null} participaron={null} />);
    expect(screen.getByText('Todavía nadie ocupa este perfil.')).toBeInTheDocument();
  });

  test('meta propia reemplaza al texto de la fecha', () => {
    montar(<OccupantList ocupantes={[{ ...valentina, meta: 'Desde hace dos semanas' }]} />);
    expect(screen.getByText('Desde hace dos semanas')).toBeInTheDocument();
    expect(screen.queryByText(/En el equipo desde/)).not.toBeInTheDocument();
  });
});

describe('OccupantList: nombres', () => {
  test('anónima: «Persona anónima» aunque venga un nombre (D7)', () => {
    montar(<OccupantList ocupantes={[{ id: 'a', nombre: 'Nombre secreto', anonima: true }]} />);

    expect(screen.getByText(NOMBRE_ANONIMA)).toBeInTheDocument();
    expect(screen.queryByText('Nombre secreto')).not.toBeInTheDocument();
  });

  test('sin nombre: «Persona del equipo»', () => {
    expect(nombreDe({ nombre: undefined })).toBe('Persona del equipo');
    expect(nombreDe({ nombre: '   ' })).toBe('Persona del equipo');
    expect(nombreDe({ nombre: '  Ana  ' })).toBe('Ana');
    expect(nombreDe({ nombre: 'Ana', anonima: true })).toBe('Persona anónima');
  });

  test('con href el nombre es un enlace; la anónima nunca lo es', () => {
    montar(
      <OccupantList
        ocupantes={[
          { ...valentina, href: '/colaboradoras/1' },
          { id: 'a', nombre: 'X', anonima: true, href: '/colaboradoras/2' },
        ]}
      />
    );

    expect(screen.getByRole('link', { name: 'Valentina Ríos' })).toHaveAttribute(
      'href',
      '/colaboradoras/1'
    );
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  test('el avatar es decorativo: no se expone a los lectores de pantalla', () => {
    const { container } = montar(<OccupantList ocupantes={[valentina]} libres={1} />);
    const avatares = container.querySelectorAll('[aria-hidden="true"]');
    expect(avatares.length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

describe('OccupantList: gestión (contacto y acción por fila)', () => {
  const gestion = (persona, alAccionar) => ({
    ...persona,
    contacto: <p>Contacto de {persona.nombre}</p>,
    accion: (
      <button type="button" onClick={() => alAccionar?.(persona.id)}>
        Desasociar a {persona.nombre}
      </button>
    ),
  });

  test('la fila con contacto o acción es un article rotulado con el nombre', () => {
    montar(<OccupantList ocupantes={[gestion(valentina)]} />);

    const ficha = screen.getByRole('article', { name: 'Valentina Ríos' });
    expect(within(ficha).getByText('Contacto de Valentina Ríos')).toBeInTheDocument();
    expect(
      within(ficha).getByRole('button', { name: 'Desasociar a Valentina Ríos' })
    ).toBeVisible();
    expect(screen.getByRole('listitem')).toContainElement(ficha);
  });

  test('la acción de cada fila se dispara para esa persona', async () => {
    const user = userEvent.setup();
    const llamadas = [];
    montar(
      <OccupantList
        ocupantes={[
          gestion(valentina, (id) => llamadas.push(id)),
          gestion({ id: 'o2', nombre: 'Federico Paz' }, (id) => llamadas.push(id)),
        ]}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Desasociar a Federico Paz' }));
    expect(llamadas).toEqual(['o2']);
  });

  test('solo contacto, sin acción, también es un article; la anónima conserva su acción', () => {
    montar(
      <OccupantList
        ocupantes={[
          { ...valentina, contacto: <p>Solo contacto</p> },
          { id: 'a', anonima: true, accion: <button type="button">Hacer algo</button> },
        ]}
      />
    );
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.getByRole('article', { name: NOMBRE_ANONIMA })).toBeInTheDocument();
  });

  test('la fila de solo texto no es un article', () => {
    montar(<OccupantList ocupantes={[valentina]} />);
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  test('Participaron nunca lleva contacto ni acción, aunque se los pasen', () => {
    montar(
      <OccupantList
        participaron={[
          { ...lucia, contacto: <p>No debería verse</p>, accion: <button>Nada</button> },
        ]}
      />
    );
    expect(screen.queryByText('No debería verse')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nada' })).not.toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
});

describe('OccupantList: Participaron', () => {
  test('a la vista: título «Participaron» y «Participó del ‹fecha› al ‹fecha›»', () => {
    montar(
      <OccupantList
        participaron={[
          lucia,
          { id: 'p2', nombre: 'Martín Gómez', hasta: '2026-03-30' },
          { id: 'p3', nombre: 'Rocío Sosa' },
          { id: 'p4', nombre: 'Anónimo', anonima: true, desde: '2025-10-10', hasta: '2026-02-03' },
        ]}
      />
    );

    expect(screen.getByRole('heading', { level: 4, name: 'Participaron' })).toBeInTheDocument();
    expect(
      screen.getByText('Participó del 1 de septiembre de 2025 al 20 de enero de 2026')
    ).toBeVisible();
    expect(screen.getByText('Participó hasta el 30 de marzo de 2026')).toBeVisible();
    expect(screen.getByText('Participó en el proyecto')).toBeVisible();
    expect(screen.getByText(NOMBRE_ANONIMA)).toBeVisible();
    expect(screen.queryByText('Anónimo')).not.toBeInTheDocument();
  });

  test('con 0 participaron no hay ni título ni desplegable', () => {
    montar(<OccupantList ocupantes={[valentina]} participaron={[]} participaronPlegable />);
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.queryByText(/Ver quiénes participaron/)).not.toBeInTheDocument();
  });

  test('plegable: título a la vista y lista dentro de un Disclosure cerrado con la cantidad (decisión 55)', async () => {
    const user = userEvent.setup();
    const { container } = montar(
      <OccupantList
        participaron={[lucia, { id: 'p2', nombre: 'Martín Gómez' }]}
        participaronPlegable
      />
    );

    expect(screen.getByRole('heading', { name: 'Participaron' })).toBeVisible();
    const detalle = container.querySelector('details');
    expect(detalle).not.toHaveAttribute('open');
    const resumen = screen.getByText('Ver quiénes participaron (2)');
    expect(detalle).toContainElement(resumen);
    expect(detalle).toContainElement(screen.getByText('Lucía Benítez'));

    await user.click(resumen);
    expect(detalle).toHaveAttribute('open');
  });

  test('la cantidad del desplegable sube con las personas', () => {
    const { rerender } = montar(<OccupantList participaron={[lucia]} participaronPlegable />);
    expect(screen.getByText('Ver quiénes participaron (1)')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <OccupantList
          participaron={[lucia, { id: 'p2', nombre: 'Martín Gómez' }]}
          participaronPlegable
        />
      </MemoryRouter>
    );
    expect(screen.getByText('Ver quiénes participaron (2)')).toBeInTheDocument();
  });

  test('el nivel del título es configurable y un nivel inválido vuelve al 4', () => {
    const { rerender } = montar(<OccupantList participaron={[lucia]} nivelParticiparon={3} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Participaron' })).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <OccupantList participaron={[lucia]} nivelParticiparon={9} />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 4, name: 'Participaron' })).toBeInTheDocument();
  });

  test('tituloParticiparon cambia el texto del título', () => {
    montar(<OccupantList participaron={[lucia]} tituloParticiparon="Pasaron por el equipo" />);
    expect(screen.getByRole('heading', { name: 'Pasaron por el equipo' })).toBeInTheDocument();
  });

  test('Participaron suelto: con 0 personas no dibuja nada y con meta reemplaza el texto', () => {
    const { container, rerender } = montar(<Participaron participaron={[]} />);
    expect(container).toBeEmptyDOMElement();

    rerender(
      <MemoryRouter>
        <Participaron nivel={3} participaron={[{ ...lucia, meta: 'En Diseño' }]} />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Participaron' })).toBeInTheDocument();
    expect(screen.getByText('En Diseño')).toBeInTheDocument();
    expect(screen.queryByText(/Participó del/)).not.toBeInTheDocument();
  });

  test('equipo vacío con participaron: conviven (decisión 55)', () => {
    montar(<OccupantList textoVacio={null} participaron={[lucia]} />);
    expect(screen.getByRole('heading', { name: 'Participaron' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });
});

describe('OccupantList: contenedor y catálogo', () => {
  test('className y el resto de las props van al contenedor', () => {
    const { container } = montar(
      <OccupantList ocupantes={[valentina]} className="extra" data-prueba="si" />
    );
    expect(container.firstChild).toHaveClass('extra');
    expect(container.firstChild).toHaveAttribute('data-prueba', 'si');
  });

  test('toda variante del catálogo se monta sin romper y con algún contenido', () => {
    expect(catalogo.variantes.length).toBeGreaterThan(0);
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { container, unmount } = montar(<Muestra />);
      expect(container.textContent.length, variante.nombre).toBeGreaterThan(0);
      unmount();
    }
  });
});

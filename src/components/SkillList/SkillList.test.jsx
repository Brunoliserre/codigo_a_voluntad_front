import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import SkillList from './SkillList.jsx';
import catalogo from './SkillList.catalogo.jsx';

const dto = [
  { id: 'a', titulo: 'React' },
  { id: 'b', titulo: 'Node' },
  { id: 'c', titulo: 'Git' },
  { id: 'd', titulo: 'Diseño' },
];

const titulos = (lista) =>
  within(lista)
    .getAllByRole('listitem')
    .map((li) => li.textContent);

describe('SkillList', () => {
  test('es una lista con un elemento por habilidad, en el orden recibido', () => {
    render(<SkillList rotulo="Habilidades que busca" habilidades={dto} />);

    const lista = screen.getByRole('list', { name: 'Habilidades que busca' });
    expect(titulos(lista)).toEqual(['React', 'Node', 'Git', 'Diseño']);
  });

  test('acepta textos y objetos del DTO', () => {
    render(
      <SkillList nombre="Habilidades de Ana" habilidades={['React', { id: 'x', titulo: 'Git' }]} />
    );

    expect(titulos(screen.getByRole('list', { name: 'Habilidades de Ana' }))).toEqual([
      'React',
      'Git',
    ]);
  });

  test('con rótulo lo muestra en texto y es el nombre de la lista', () => {
    render(<SkillList rotulo="Habilidades que pide" habilidades={dto} />);

    expect(screen.getByText('Habilidades que pide')).toBeVisible();
    expect(screen.getByRole('list')).toHaveAccessibleName('Habilidades que pide');
  });

  test('`nombre` manda sobre el rótulo y puede decir más que él', () => {
    render(
      <SkillList
        rotulo="Habilidades que pide"
        nombre="Habilidades que pide para Back-end"
        habilidades={dto}
      />
    );

    expect(screen.getByText('Habilidades que pide')).toBeVisible();
    expect(screen.getByRole('list')).toHaveAccessibleName('Habilidades que pide para Back-end');
  });

  test('sin rótulo ni nombre, la lista se llama «Habilidades»', () => {
    render(<SkillList habilidades={dto} />);

    expect(screen.getByRole('list', { name: 'Habilidades' })).toBeInTheDocument();
  });

  test('requeridas y opcionales se distinguen por algo más que el color', () => {
    render(
      <>
        <SkillList rotulo="Habilidades que pide" habilidades={dto} />
        <SkillList rotulo="Suman, pero no son obligatorias" tipo="opcional" habilidades={dto} />
      </>
    );

    const requeridas = screen.getByRole('list', { name: 'Habilidades que pide' });
    const opcionales = screen.getByRole('list', { name: 'Suman, pero no son obligatorias' });
    expect(requeridas).toHaveAttribute('data-tipo', 'requerida');
    expect(opcionales).toHaveAttribute('data-tipo', 'opcional');
    // El tipo cambia la forma del contorno (CSS) y cada lista dice en palabras cuál es.
    expect(requeridas).toHaveAccessibleName('Habilidades que pide');
    expect(opcionales).toHaveAccessibleName('Suman, pero no son obligatorias');
  });

  test('un tipo o tamaño desconocido vuelve al de por defecto', () => {
    render(<SkillList habilidades={dto} tipo="otro" tamano="enorme" />);

    expect(screen.getByRole('list')).toHaveAttribute('data-tipo', 'requerida');
  });

  test('con tope muestra «… y N más» como un elemento más de la lista', () => {
    render(<SkillList nombre="Habilidades de Ana" habilidades={dto} max={3} />);

    expect(titulos(screen.getByRole('list'))).toEqual(['React', 'Node', 'Git', '… y 1 más']);
  });

  test('con el tope en 2 cuenta las que quedan afuera', () => {
    render(<SkillList nombre="Habilidades de Ana" habilidades={dto} max={2} />);

    expect(titulos(screen.getByRole('list'))).toEqual(['React', 'Node', '… y 2 más']);
  });

  test('sin pasarse del tope no agrega «más»', () => {
    render(<SkillList nombre="Habilidades de Ana" habilidades={dto.slice(0, 3)} max={3} />);

    expect(screen.queryByText(/más/)).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  test('un tope inválido se ignora y muestra todo', () => {
    const { rerender } = render(<SkillList habilidades={dto} max={0} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);

    rerender(<SkillList habilidades={dto} max={-2} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  test('sin habilidades no dibuja nada, ni el rótulo', () => {
    const { container, rerender } = render(<SkillList rotulo="Habilidades" habilidades={[]} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<SkillList rotulo="Habilidades" habilidades={null} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<SkillList rotulo="Habilidades" habilidades={[{ id: 'x', titulo: '  ' }]} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('className y el resto de las props van al contenedor', () => {
    const { rerender } = render(
      <SkillList nombre="Habilidades" habilidades={dto} className="extra" data-prueba="uno" />
    );
    expect(screen.getByRole('list')).toHaveClass('extra');
    expect(screen.getByRole('list')).toHaveAttribute('data-prueba', 'uno');

    rerender(
      <SkillList rotulo="Habilidades" habilidades={dto} className="extra" data-prueba="dos" />
    );
    const bloque = screen.getByRole('list').parentElement;
    expect(bloque).toHaveClass('extra');
    expect(bloque).toHaveAttribute('data-prueba', 'dos');
  });

  test('dos listas con el mismo rótulo no comparten id', () => {
    render(
      <>
        <SkillList rotulo="Habilidades que busca" habilidades={dto} />
        <SkillList rotulo="Habilidades que busca" habilidades={dto} />
      </>
    );

    const [primera, segunda] = screen.getAllByRole('list');
    expect(primera.getAttribute('aria-labelledby')).not.toBe(
      segunda.getAttribute('aria-labelledby')
    );
    expect(primera).toHaveAccessibleName('Habilidades que busca');
    expect(segunda).toHaveAccessibleName('Habilidades que busca');
  });

  test('las habilidades repetidas no rompen las keys', () => {
    render(<SkillList habilidades={['Git', 'Git']} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  test('toda variante del catálogo se monta', () => {
    expect(catalogo.variantes.length).toBeGreaterThan(0);
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { unmount } = render(<Muestra />);
      unmount();
    }
  });
});

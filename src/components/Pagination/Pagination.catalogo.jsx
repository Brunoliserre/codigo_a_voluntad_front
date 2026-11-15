import { useLocation } from 'react-router-dom';
import Pagination from './Pagination.jsx';

// El paginador lee la página de ?pagina= en la URL del catálogo. Cada variante pasa `actual` para mostrar un
// caso fijo; al hacer clic, la URL cambia pero la muestra sigue en su caso. Para verlo moverse, usá la última
// variante, que lee ?pagina= (por ejemplo /catalogo/pagination?q=huerta&pagina=4).

function Muestra({ total, actual, nota }) {
  return (
    <div>
      <h3 id={`titulo-lista-${total}-${actual}`} tabIndex={-1}>
        Proyectos
      </h3>
      {nota && <p>{nota}</p>}
      <Pagination total={total} actual={actual} idTitulo={`titulo-lista-${total}-${actual}`} />
    </div>
  );
}

function ConLaUrl() {
  const { search } = useLocation();
  return (
    <div>
      <h3 id="titulo-lista-url" tabIndex={-1}>
        Proyectos
      </h3>
      <p>
        Query actual: <code>{search || '(vacía)'}</code>. Los enlaces conservan todo menos{' '}
        <code>pagina</code>.
      </p>
      <Pagination total={9} idTitulo="titulo-lista-url" />
    </div>
  );
}

export default {
  titulo: 'Pagination',
  grupo: 'Componentes',
  descripcion:
    '« ‹ 1 2 3 … 9 › » desde 48 em y ‹ 3 de 9 › en el celular, con hasta 7 casillas. La actual lleva aria-current="page". Conserva filtros y búsqueda, y al elegir una página el foco va al título de la lista.',
  variantes: [
    {
      nombre: 'Primera página',
      descripcion:
        'Sin «anterior» ni «primera»: las flechas sin destino quedan apagadas y sin foco.',
      render: () => <Muestra total={9} actual={1} />,
    },
    {
      nombre: 'Cerca del principio',
      render: () => <Muestra total={9} actual={3} />,
    },
    {
      nombre: 'En el medio',
      descripcion: 'Con un salto a cada lado.',
      render: () => <Muestra total={50} actual={25} />,
    },
    {
      nombre: 'Cerca del final',
      render: () => <Muestra total={9} actual={8} />,
    },
    {
      nombre: 'Última página',
      render: () => <Muestra total={9} actual={9} />,
    },
    {
      nombre: 'Pocas páginas',
      descripcion: 'Con 7 o menos entran todas, sin saltos.',
      render: () => <Muestra total={4} actual={2} />,
    },
    {
      nombre: 'Una sola página',
      descripcion: 'No muestra nada: no hay a dónde ir.',
      render: () => <Muestra total={1} actual={1} nota="(Debajo no hay paginador.)" />,
    },
    {
      nombre: 'Con la URL del catálogo',
      descripcion:
        'Lee ?pagina= de la URL, como en una pantalla real. Probá con ?q=huerta&pagina=4.',
      render: () => <ConLaUrl />,
    },
  ],
};

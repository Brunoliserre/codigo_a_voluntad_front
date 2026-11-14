import { useEffect } from 'react';
import { Link, Route, Routes, useParams } from 'react-router-dom';
import { agrupar, entradas, slug } from './entradas.js';
import styles from './Catalog.module.css';

// /catalogo (D19): índice agrupado y una vista por entrada. El contrato de los archivos está en entradas.js.

function useTitulo(titulo) {
  useEffect(() => {
    document.title = `${titulo} · Catálogo · Código a Voluntad`;
  }, [titulo]);
}

function CatalogIndex() {
  useTitulo('Índice');
  return (
    <main className={`contenedor ${styles.pagina}`}>
      <h1>Catálogo</h1>
      <p>Cada componente y cada pantalla con sus variantes. Solo existe en desarrollo.</p>
      {agrupar(entradas).map(({ grupo, entradas: delGrupo }) => (
        <section key={grupo} aria-labelledby={`grupo-${slug(grupo)}`} className={styles.grupo}>
          <h2 id={`grupo-${slug(grupo)}`}>{grupo}</h2>
          <ul className={styles.lista}>
            {delGrupo.map((entrada) => (
              <li key={entrada.id}>
                <Link to={entrada.id} className={styles.enlace}>
                  {entrada.titulo}
                </Link>
                {entrada.descripcion && <p className={styles.nota}>{entrada.descripcion}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

function Muestra({ render: Render }) {
  return <Render />;
}

function CatalogEntry() {
  const { id } = useParams();
  const entrada = entradas.find((candidata) => candidata.id === id);
  useTitulo(entrada ? entrada.titulo : 'No existe');

  if (!entrada) {
    return (
      <main className={`contenedor ${styles.pagina}`}>
        <h1>No existe esa entrada del catálogo</h1>
        <p>No hay ningún archivo que genere «{id}».</p>
        <Link to="/catalogo" className={styles.enlace}>
          Volver al catálogo
        </Link>
      </main>
    );
  }

  return (
    <main className={`contenedor ${styles.pagina}`}>
      <nav aria-label="Migas de pan">
        <Link to="/catalogo" className={styles.enlace}>
          Catálogo
        </Link>
      </nav>
      <h1>{entrada.titulo}</h1>
      {entrada.descripcion && <p>{entrada.descripcion}</p>}
      {entrada.variantes.map((variante) => {
        const ancla = `${entrada.id}--${slug(variante.nombre)}`;
        return (
          <section key={variante.nombre} aria-labelledby={ancla} className={styles.variante}>
            <h2 id={ancla} className={styles.nombreVariante}>
              {variante.nombre}
            </h2>
            {variante.descripcion && <p className={styles.nota}>{variante.descripcion}</p>}
            <div className={styles.muestra}>
              <Muestra render={variante.render} />
            </div>
          </section>
        );
      })}
    </main>
  );
}

export default function Catalog() {
  return (
    <Routes>
      <Route index element={<CatalogIndex />} />
      <Route path=":id" element={<CatalogEntry />} />
    </Routes>
  );
}

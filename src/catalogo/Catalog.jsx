import { useEffect, useRef } from 'react';
import { Link, Route, Routes, useLocation, useParams } from 'react-router-dom';
import ProveedorDeConsultas from '../api/ProveedorDeConsultas.jsx';
import { agrupar, entradas, slug } from './entradas.js';
import styles from './Catalog.module.css';

// /catalogo (D19): índice agrupado y una vista por entrada. El contrato de los archivos está en entradas.js.

function useTitulo(titulo) {
  useEffect(() => {
    document.title = `${titulo} · Catálogo · Código a Voluntad`;
  }, [titulo]);
}

/**
 * El catálogo va fuera del Layout, así que no tiene su useFocoAlNavegar: al pasar del índice a una entrada el enlace
 * se desmonta y el foco quedaría en el <body>. Acá el foco va al <h1> de la vista nueva (tabIndex={-1}; el contorno
 * es el :focus-visible de base.css, como en el Layout). No se mueve al cargar la página, solo al navegar adentro.
 */
function useFocoAlNavegar(tituloRef) {
  const { pathname } = useLocation();
  const anterior = useRef(pathname);

  useEffect(() => {
    if (anterior.current === pathname) return;
    anterior.current = pathname;
    tituloRef.current?.focus({ preventScroll: true });
  }, [pathname, tituloRef]);
}

function CatalogIndex({ tituloRef }) {
  useTitulo('Índice');
  return (
    <main className={`contenedor ${styles.pagina}`}>
      <h1 ref={tituloRef} tabIndex={-1}>
        Catálogo
      </h1>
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

// Cada muestra tiene su propia caché de consultas (src/api): una vista de pantalla con hooks de datos anda sin
// preparar nada y no comparte datos con otra variante. Las muestras sin hooks no se enteran.
function Muestra({ render: Render }) {
  return (
    <ProveedorDeConsultas>
      <Render />
    </ProveedorDeConsultas>
  );
}

function CatalogEntry({ tituloRef }) {
  const { id } = useParams();
  const entrada = entradas.find((candidata) => candidata.id === id);
  useTitulo(entrada ? entrada.titulo : 'No existe');

  if (!entrada) {
    return (
      <main className={`contenedor ${styles.pagina}`}>
        <h1 ref={tituloRef} tabIndex={-1}>
          No existe esa entrada del catálogo
        </h1>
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
      <h1 ref={tituloRef} tabIndex={-1}>
        {entrada.titulo}
      </h1>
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

/**
 * El worker de MSW vive solo mientras se está en /catalogo (ver cargar.js): se arranca al montar y se detiene al
 * desmontar, por ejemplo cuando un enlace de una muestra lleva a una pantalla de la app.
 */
// La parada se difiere un turno: en StrictMode (desarrollo) el efecto se desmonta y se vuelve a montar enseguida, y
// detener el worker en ese hueco dejaba salir a la red real (502) los pedidos de las muestras sin handlers propios.
let paradaPendiente = null;

function useMocksMientrasEsteMontado(mocks) {
  useEffect(() => {
    if (!mocks) return undefined;
    clearTimeout(paradaPendiente);
    paradaPendiente = null;
    mocks.arrancar();
    return () => {
      paradaPendiente = setTimeout(() => {
        paradaPendiente = null;
        mocks.detener();
      }, 0);
    };
  }, [mocks]);
}

/**
 * Props
 * - `mocks` `{ arrancar, detener }` del worker de MSW (lo pasa cargar.js). Sin él (tests), no hace nada.
 */
export default function Catalog({ mocks }) {
  const tituloRef = useRef(null);
  useFocoAlNavegar(tituloRef);
  useMocksMientrasEsteMontado(mocks);
  return (
    <Routes>
      <Route index element={<CatalogIndex tituloRef={tituloRef} />} />
      <Route path=":id" element={<CatalogEntry tituloRef={tituloRef} />} />
    </Routes>
  );
}

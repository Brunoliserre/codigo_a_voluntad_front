import { Link, useLocation } from 'react-router-dom';
import styles from './Pagination.module.css';
import {
  PARAMETRO_PAGINA,
  SALTO,
  calcularCasillas,
  enlaceAPagina,
  limitarPagina,
} from './paginas.js';

/**
 * Paginador de un listado (lineamientos, sección 3).
 * En escritorio: « ‹ 1 2 3 … 9 › » (hasta 7 casillas de página). En el celular, ‹ 3 de 9 › (el quiebre es
 * `--medida-quiebre-medio`, 48em). Es un único `<nav aria-label="Paginación">`: el CSS oculta lo que no
 * corresponde, así los lectores de pantalla no oyen los enlaces dos veces. Los enlaces son de react-router-dom:
 * tiene que estar dentro de un Router.
 *
 * Conserva filtros, búsqueda y orden: cada enlace es la URL actual (`useLocation`) con solo `?pagina=` cambiado.
 * El parámetro se escribe siempre, también para la página 1. La pantalla lee `?pagina=` para pedir los datos.
 *
 * Al elegir una página el foco va al título de la lista (por ejemplo «Proyectos»), para que quien usa teclado o
 * lector de pantalla empiece a leer desde el principio de lo nuevo. Hay que decirle cuál es ese título:
 * - `idTitulo`: el `id` del encabezado, o
 * - `tituloRef`: un ref al encabezado.
 * El encabezado tiene que existir mientras se cargan los datos (no lo reemplaces por un esqueleto) y conviene que
 * lleve `tabIndex={-1}`; si no lo lleva, Pagination se lo agrega al enfocarlo. Un clic con Ctrl, Cmd o Shift (abrir
 * en otra pestaña) no mueve el foco.
 *
 * Props:
 * - `total`: cantidad de páginas. Con 1 o menos no muestra nada.
 * - `actual`: página actual. Opcional: si falta se lee de `?pagina=`. Más allá de la última se toma la última y
 *   un valor que no es un número cuenta como la 1.
 * - `idTitulo` o `tituloRef`: el título de la lista, ver arriba.
 *
 * Los textos de «Mostrando 1 a 12 de 57 proyectos» (lineamientos 5.2) son de la pantalla, no de este componente.
 *
 * @example
 * <h2 id="titulo-proyectos" tabIndex={-1}>Proyectos</h2>
 * <ProjectList … />
 * <Pagination total={9} idTitulo="titulo-proyectos" />
 */
export default function Pagination({ total, actual, idTitulo, tituloRef }) {
  const { pathname, search } = useLocation();

  const paginas = Math.max(0, Math.floor(total) || 0);
  if (paginas <= 1) return null;

  const pagina = limitarPagina(
    actual ?? new URLSearchParams(search).get(PARAMETRO_PAGINA),
    paginas
  );
  const casillas = calcularCasillas(pagina, paginas);

  function enfocarTitulo(evento) {
    const conModificador = evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey;
    if (evento.defaultPrevented || evento.button !== 0 || conModificador) return;
    const titulo = tituloRef?.current ?? (idTitulo ? document.getElementById(idTitulo) : null);
    if (!titulo) return;
    if (!titulo.hasAttribute('tabindex')) titulo.setAttribute('tabindex', '-1');
    titulo.focus();
  }

  // Flecha: enlace si hay a dónde ir; si no, queda en su lugar sin ser un control (se oculta de los lectores).
  function flecha(destino, nombre, signo, claseItem) {
    const disponible = destino >= 1 && destino <= paginas && destino !== pagina;
    return (
      <li className={claseItem} aria-hidden={disponible ? undefined : 'true'}>
        {disponible ? (
          <Link
            to={enlaceAPagina(pathname, search, destino)}
            className={styles.control}
            onClick={enfocarTitulo}
          >
            <span aria-hidden="true">{signo}</span>
            <span className="visually-hidden">{nombre}</span>
          </Link>
        ) : (
          <span className={`${styles.control} ${styles.inactivo}`}>{signo}</span>
        )}
      </li>
    );
  }

  return (
    <nav aria-label="Paginación">
      <ul className={styles.lista}>
        {flecha(1, 'Primera página', '«', styles.extremo)}
        {flecha(pagina - 1, 'Página anterior', '‹', styles.paso)}
        {casillas.map((casilla, i) =>
          casilla === SALTO ? (
            <li key={`salto-${i}`} className={styles.salto} aria-hidden="true">
              {SALTO}
            </li>
          ) : (
            <li key={casilla} className={styles.numero}>
              {casilla === pagina ? (
                <span aria-current="page" className={`${styles.control} ${styles.actual}`}>
                  <span aria-hidden="true">{casilla}</span>
                  <span className="visually-hidden">Página {casilla}</span>
                </span>
              ) : (
                <Link
                  to={enlaceAPagina(pathname, search, casilla)}
                  className={styles.control}
                  onClick={enfocarTitulo}
                >
                  <span aria-hidden="true">{casilla}</span>
                  <span className="visually-hidden">Página {casilla}</span>
                </Link>
              )}
            </li>
          )
        )}
        <li className={styles.resumen}>
          <span className="visually-hidden">Página </span>
          {pagina} de {paginas}
        </li>
        {flecha(pagina + 1, 'Página siguiente', '›', styles.paso)}
        {flecha(paginas, 'Última página', '»', styles.extremo)}
      </ul>
    </nav>
  );
}

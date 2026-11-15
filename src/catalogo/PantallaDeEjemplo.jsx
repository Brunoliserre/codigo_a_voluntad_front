import { useEffect, useId } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useProyectos } from '../api/proyectos.js';
import EmptyState from '../components/EmptyState/EmptyState.jsx';
import Pagination from '../components/Pagination/Pagination.jsx';
import { NOMBRE_DEL_SITIO } from '../layout/useTituloDocumento.js';
import useSesion from '../sesion/useSesion.js';
import { LIMITE_DE_EJEMPLO } from './datosDeEjemplo.js';
import Encabezado from './Encabezado.jsx';
import { useEnMuestra, useNivelDeTitulo } from './enMuestra.js';
import styles from './PantallaDeEjemplo.module.css';

/**
 * Una pantalla mínima para mostrar y probar <MuestraDePantalla> (MuestraDePantalla.catalogo.jsx y su test). No es
 * de la app: usa lo mismo que una pantalla real (un hook de src/api, ?pagina= de la URL, la sesión, un enlace a otra
 * pantalla y el paginador) y sigue la convención de encabezados de enMuestra.js. Sus estados: datosDeEjemplo.js.
 */

export default function PantallaDeEjemplo() {
  const enMuestra = useEnMuestra();
  const idTitulo = useId();
  const [parametros] = useSearchParams();
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const { usuario } = useSesion();
  const { data, isPending, isError, error } = useProyectos({ pagina, limite: LIMITE_DE_EJEMPLO });
  const nivelDelVacio = useNivelDeTitulo(2);

  // Como una pantalla real: en la app pone el título de la pestaña; en una muestra, no (la pestaña es del catálogo)
  useEffect(() => {
    if (!enMuestra) document.title = `Proyectos de ejemplo · ${NOMBRE_DEL_SITIO}`;
  }, [enMuestra]);

  let contenido;
  if (isPending) {
    contenido = <p role="status">Cargando proyectos…</p>;
  } else if (isError) {
    contenido = <p role="alert">{error.frase}</p>;
  } else if (data.total === 0) {
    contenido = (
      <EmptyState
        nivel={nivelDelVacio}
        titulo="Todavía no hay proyectos"
        descripcion="Cuando un colectivo publique un proyecto, va a aparecer acá."
      />
    );
  } else {
    const desde = (data.pagina - 1) * data.limite + 1;
    const hasta = desde + data.resultados.length - 1;
    contenido = (
      <>
        <p>
          Mostrando {desde} a {hasta} de {data.total} proyectos
        </p>
        <ul>
          {data.resultados.map((proyecto) => (
            <li key={proyecto.id}>
              <Encabezado nivel={2}>
                <Link to={`/proyectos/${proyecto.id}`} className={styles.enlace}>
                  {proyecto.titulo}
                </Link>
              </Encabezado>
            </li>
          ))}
        </ul>
        <Pagination total={data.totalPaginas} idTitulo={idTitulo} />
      </>
    );
  }

  return (
    <section aria-labelledby={idTitulo}>
      <Encabezado nivel={1} id={idTitulo} tabIndex={-1}>
        Proyectos de ejemplo
      </Encabezado>
      <p>{usuario ? `Con la sesión de ${usuario.nombre ?? usuario.email}.` : 'Sin sesión.'}</p>
      {contenido}
    </section>
  );
}

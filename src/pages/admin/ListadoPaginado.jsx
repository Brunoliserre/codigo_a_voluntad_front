import { useId } from 'react';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { tramoDe } from '../../components/Pagination/paginas.js';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { textoTramo } from '../../lib/formato.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import styles from './Admin.module.css';

/**
 * Una sección de Administración con un listado paginado de la API (colectivos o personas): el <h2>, el contador de
 * tramo («Mostrando 1 a 10 de 23 colectivos», lineamientos 5.2), la lista y el paginador. Dibuja los estados que le
 * tocan a la sección; el 401 y el 403 los resuelve la pantalla (Admin.jsx), que se reemplaza entera.
 *
 * - Cargando: el esqueleto (aparece pasados 300 ms) y el contador dice «Buscando…». El título no se desmonta: es a
 *   donde Pagination lleva el foco.
 * - Error de red o del servidor: un aviso con «Reintentar» en el lugar de la lista.
 * - Vacío: EmptyState con `vacio`.
 * - Al cambiar de página se sigue viendo la anterior con aria-busy hasta que llega la nueva.
 *
 * Props: `consulta` (el resultado de useQuery), `titulo`, `singular` y `plural` (el sustantivo del contador),
 * `recurso` («los colectivos»), `vacio` (`{ titulo, descripcion }`), `pagina` (la de la URL), `corrigiendo` (de
 * usePaginaEnRango) y `children(resultados)`, que dibuja la lista.
 */
export default function ListadoPaginado({
  consulta,
  titulo,
  singular,
  plural,
  recurso,
  vacio,
  pagina,
  corrigiendo = false,
  children,
}) {
  const idTitulo = `${useId()}-titulo`;
  const nivelDeVacio = useNivelDeTitulo(3);
  const sobre = consulta.data;
  const cargando = consulta.isPending || corrigiendo;
  const tramo = tramoDe(sobre);
  const sinResultados = sobre && (sobre.total === 0 || !sobre.resultados?.length);

  return (
    <section
      aria-labelledby={idTitulo}
      className={styles.seccion}
      aria-busy={consulta.isPlaceholderData ? 'true' : undefined}
    >
      <div className={styles.cabezaDeSeccion}>
        <Encabezado nivel={2} id={idTitulo} tabIndex={-1} className={styles.subtitulo}>
          {titulo}
        </Encabezado>
        <p role="status" className={styles.contador}>
          {consulta.isError
            ? ''
            : cargando
              ? 'Buscando…'
              : tramo
                ? textoTramo(tramo, singular, plural)
                : ''}
        </p>
      </div>

      {consulta.isError ? (
        <ErrorDePantalla
          error={consulta.error}
          onReintentar={() => consulta.refetch()}
          reintentando={consulta.isFetching}
          red={{ variante: 'banner', recurso }}
        />
      ) : (
        <Skeleton cargando={cargando} etiqueta={`Cargando ${recurso}…`} forma="lista" cantidad={4}>
          {sinResultados ? (
            <EmptyState
              nivel={nivelDeVacio}
              titulo={vacio.titulo}
              descripcion={vacio.descripcion}
            />
          ) : (
            <>
              {sobre && children(sobre.resultados)}
              <Pagination total={sobre?.totalPaginas ?? 0} actual={pagina} idTitulo={idTitulo} />
            </>
          )}
        </Skeleton>
      )}
    </section>
  );
}

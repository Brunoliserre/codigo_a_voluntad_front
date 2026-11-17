import { useId } from 'react';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { cantidadDe } from '../../lib/formato.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import FormularioDeHabilidad from './FormularioDeHabilidad.jsx';
import { ordenarHabilidades } from './habilidad.js';
import styles from './Admin.module.css';

/**
 * Habilidades en Administración (N-404): el alta arriba y el listado completo abajo, en orden alfabético. GET
 * /habilidades no se pagina (devuelve la lista entera), así que no hay paginador: el contador dice cuántas son.
 *
 * El formulario sigue a la vista en todos los estados de la lista: cargar una habilidad no depende de verlas.
 *
 * Props: `consulta` (useHabilidades) y, para /catalogo y los tests, `formulario` (props de FormularioDeHabilidad).
 */
export default function SeccionDeHabilidades({ consulta, titulo, formulario }) {
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const idLista = `${idBase}-lista`;
  const nivelDeVacio = useNivelDeTitulo(4);
  const habilidades = consulta.data ? ordenarHabilidades(consulta.data) : null;

  return (
    <section aria-labelledby={idTitulo} className={styles.seccion}>
      <div className={styles.cabezaDeSeccion}>
        <Encabezado nivel={2} id={idTitulo} tabIndex={-1} className={styles.subtitulo}>
          {titulo}
        </Encabezado>
      </div>

      <FormularioDeHabilidad {...formulario} />

      <section aria-labelledby={idLista} className={styles.seccion}>
        <div className={styles.cabezaDeSeccion}>
          <Encabezado nivel={3} id={idLista} className={styles.tituloDeBloque}>
            Habilidades cargadas
          </Encabezado>
          <p role="status" className={styles.contador}>
            {consulta.isPending
              ? 'Buscando…'
              : habilidades?.length
                ? `${cantidadDe(habilidades.length, 'habilidad')}, en orden alfabético`
                : ''}
          </p>
        </div>

        {consulta.isError ? (
          <ErrorDePantalla
            error={consulta.error}
            onReintentar={() => consulta.refetch()}
            reintentando={consulta.isFetching}
            red={{ variante: 'banner', recurso: 'las habilidades' }}
          />
        ) : (
          <Skeleton
            cargando={consulta.isPending}
            etiqueta="Cargando las habilidades…"
            forma="lineas"
            cantidad={5}
          >
            {habilidades?.length === 0 ? (
              <EmptyState
                nivel={nivelDeVacio}
                titulo="Todavía no hay habilidades cargadas"
                descripcion="Agregá la primera con el formulario de arriba."
              />
            ) : (
              <ul className={styles.lista}>
                {habilidades?.map((habilidad) => (
                  <li key={habilidad.id} className={styles.item}>
                    <Encabezado nivel={4} className={styles.nombre}>
                      {habilidad.titulo}
                    </Encabezado>
                    <p className={styles.texto}>{habilidad.descripcion}</p>
                  </li>
                ))}
              </ul>
            )}
          </Skeleton>
        )}
      </section>
    </section>
  );
}

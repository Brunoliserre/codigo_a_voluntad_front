import { useId, useRef } from 'react';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { Rol } from '../../lib/enums.js';
import { cantidadDe } from '../../lib/formato.js';
import useSesion from '../../sesion/useSesion.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import FormularioDeHabilidad from './FormularioDeHabilidad.jsx';
import HabilidadItem from './HabilidadItem.jsx';
import { ordenarHabilidades } from './habilidad.js';
import styles from './Admin.module.css';

/**
 * Habilidades en Administración (N-404): el alta arriba y el listado completo abajo, en orden alfabético. GET
 * /habilidades no se pagina (devuelve la lista entera), así que no hay paginador: el contador dice cuántas son.
 *
 * El formulario sigue a la vista en todos los estados de la lista: cargar una habilidad no depende de verlas.
 *
 * Cada habilidad tiene «Editar el nombre» (HabilidadItem, decisión 91) solo si la sesión es de administración: la
 * ruta ya es solo para ADMIN (RutaPrivada), esto es defensa, porque PATCH /habilidades/:id responde 403 a otro rol.
 *
 * Props: `consulta` (useHabilidades) y, para /catalogo y los tests, `formulario` (props de FormularioDeHabilidad) y
 * `edicion` (`{ id, titulo, error }`: esa habilidad con el cambio de nombre ya abierto, ver HabilidadItem).
 */
export default function SeccionDeHabilidades({ consulta, titulo, formulario, edicion }) {
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const idLista = `${idBase}-lista`;
  const tituloDeLista = useRef(null);
  const nivelDeVacio = useNivelDeTitulo(4);
  const { usuario } = useSesion();
  const editable = usuario?.rol === Rol.ADMIN;
  const habilidades = consulta.data ? ordenarHabilidades(consulta.data) : null;

  // El 404 al cambiar un nombre: la lista se vuelve a pedir y el foco va a su título, porque la habilidad (y con
  // ella el formulario) puede desaparecer
  function actualizarLista() {
    tituloDeLista.current?.focus();
    consulta.refetch();
  }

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
          <Encabezado
            nivel={3}
            id={idLista}
            ref={tituloDeLista}
            tabIndex={-1}
            className={styles.tituloDeBloque}
          >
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
                    <HabilidadItem
                      habilidad={habilidad}
                      editable={editable}
                      alActualizarLista={actualizarLista}
                      edicionInicial={edicion?.id === habilidad.id ? edicion : undefined}
                    />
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

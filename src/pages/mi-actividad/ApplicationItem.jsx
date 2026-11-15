import { useId } from 'react';
import { Link } from 'react-router-dom';
import Encabezado from '../../catalogo/Encabezado.jsx';
import Button from '../../components/Button/Button.jsx';
import StatusPill from '../../components/StatusPill/StatusPill.jsx';
import { EstadoColaboracion, EstadoProyecto, rotulo, tono } from '../../lib/enums.js';
import { fechaLarga, textoCompromiso } from '../../lib/formato.js';
import { notasDePostulacion } from './postulaciones.js';
import styles from './ApplicationItem.module.css';

const CLASE_POR_ESTADO = {
  [EstadoColaboracion.ACEPTADA]: styles.aceptada,
  [EstadoColaboracion.RECHAZADA]: styles.cerrada,
  [EstadoColaboracion.CANCELADA]: styles.cerrada,
  [EstadoColaboracion.FINALIZADA]: styles.cerrada,
};

/**
 * Una postulación de la persona en Mis postulaciones (N-205): el estado en palabras (StatusPill), la fecha, el
 * proyecto como enlace, el perfil, lo que pasó con ella y, según el estado, la acción que corresponde.
 *
 * - PENDIENTE: «Retirar postulación», en variante sutil (abre el diálogo de confirmación que maneja la vista, que
 *   es quien protege la acción: el botón no compite con el estado ni con el resto de la lista).
 * - ACEPTADA: lleva a Mis colaboraciones, donde está la baja.
 * - RECHAZADA: sigue explorando.
 * - El resto no tiene acción: la nota dice lo que pasó.
 *
 * Orden de lectura: el título va primero en el DOM y el estado y la fecha (`.cabeza`) inmediatamente después, así
 * quien salta por encabezados oye el título y enseguida el estado. Visualmente la cabeza se ve arriba (`order: -1`
 * en el CSS); no tiene nada enfocable, así que el orden de foco no cambia.
 *
 * El título (un <h3>; dentro de una muestra de /catalogo baja solo, ver src/catalogo/enMuestra.js) lleva `tabIndex={-1}`: es adonde va el foco después de retirar la postulación, que
 * sigue en la lista con su estado nuevo.
 *
 * Props
 * - `postulacion`   la colaboración de la API (colaboracion.dto.js): `{ id, estado, fechaPostulacion, anonima,
 *                   bajaPor, motivoBaja, proyecto: { id, titulo, estado }, perfil: { descripcion, compromiso } }`.
 * - `onRetirar`     `(postulacion, evento) => void`: la persona tocó «Retirar postulación».
 * - `registrarTitulo` `(id, elemento) => void`: la vista guarda el título para devolverle el foco.
 */
export default function ApplicationItem({ postulacion, onRetirar, registrarTitulo }) {
  const { id, estado, proyecto, perfil, anonima, fechaPostulacion } = postulacion;
  // Un id propio de cada tarjeta: la misma postulación puede estar en dos muestras de /catalogo a la vez
  const idTitulo = useId();
  const compromiso = textoCompromiso(perfil.compromiso);
  const notas = notasDePostulacion(postulacion);
  const proyectoNoActivo = proyecto.estado !== EstadoProyecto.ACTIVO;

  return (
    <article
      className={`${styles.tarjeta} ${CLASE_POR_ESTADO[estado] ?? ''}`}
      aria-labelledby={idTitulo}
    >
      <Encabezado
        nivel={3}
        id={idTitulo}
        ref={(elemento) => registrarTitulo?.(id, elemento)}
        tabIndex={-1}
        className={styles.titulo}
      >
        <Link to={`/proyectos/${proyecto.id}`} className={styles.enlace}>
          {proyecto.titulo}
        </Link>
      </Encabezado>

      <div className={styles.cabeza}>
        <StatusPill
          texto={rotulo(EstadoColaboracion, estado)}
          tono={tono(EstadoColaboracion, estado)}
        />
        <p className={styles.fecha}>
          Enviada el <time dateTime={fechaPostulacion}>{fechaLarga(fechaPostulacion)}</time>
        </p>
      </div>

      <p className={styles.meta}>
        <span>Perfil: {perfil.descripcion}</span>
        {compromiso && <span>{compromiso}</span>}
        {anonima && <span>Postulación anónima</span>}
        {proyectoNoActivo && (
          <span>Proyecto {rotulo(EstadoProyecto, proyecto.estado).toLowerCase()}</span>
        )}
      </p>

      {notas.map((nota) => (
        <p key={nota} className={styles.nota}>
          {nota}
        </p>
      ))}

      {estado === EstadoColaboracion.PENDIENTE && (
        <div className={styles.acciones}>
          <Button
            variante="sutil"
            tamano="chico"
            onClick={(evento) => onRetirar?.(postulacion, evento)}
          >
            Retirar postulación <span className="visually-hidden">a {proyecto.titulo}</span>
          </Button>
        </div>
      )}
      {estado === EstadoColaboracion.ACEPTADA && (
        <div className={styles.acciones}>
          <Button as={Link} to="/mi-actividad/colaboraciones" variante="sutil" tamano="chico">
            Ver en Mis colaboraciones <span className="visually-hidden">de {proyecto.titulo}</span>
          </Button>
        </div>
      )}
      {estado === EstadoColaboracion.RECHAZADA && (
        <div className={styles.acciones}>
          <Button as={Link} to="/proyectos" variante="contorno" tamano="chico">
            Explorar otros proyectos
          </Button>
        </div>
      )}
    </article>
  );
}

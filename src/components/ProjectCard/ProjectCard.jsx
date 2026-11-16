import { useId } from 'react';
import { Link } from 'react-router-dom';
import AvanceProyecto from '../AvanceProyecto/AvanceProyecto.jsx';
import CupoChip from '../CupoChip/CupoChip.jsx';
import Icon from '../Icon/Icon.jsx';
import SkillList from '../SkillList/SkillList.jsx';
import StatusPill from '../StatusPill/StatusPill.jsx';
import { EstadoProyecto, rotulo, tono } from '../../lib/enums.js';
import {
  habilidadesDelProyecto,
  ocupadosPorPerfil,
  textoPendientes,
  textoUbicacion,
} from './proyecto.js';
import styles from './ProjectCard.module.css';

const NIVELES = [2, 3, 4];

/**
 * Tarjeta de un proyecto para Explorar, la portada y Mis proyectos (lineamientos, sección 3: Material Cards).
 * Un tema por tarjeta: el título es el único enlace y lleva a /proyectos/:id (o a `enlace`). Toda la tarjeta se puede tocar
 * (patrón del enlace estirado: el ::after del enlace cubre la tarjeta), sin interactivos anidados ni un botón
 * que compita con el título. Con Tab hay una sola parada por tarjeta.
 *
 * Muestra, en este orden: título, colectivo y ubicación (X-04), descripción, estado del proyecto en palabras
 * (StatusPill con rótulo y tono de lib/enums.js), habilidades («Habilidades que busca» si recibe postulaciones;
 * si no, «Habilidades», para no leerse como abierto), el cupo de cada perfil con CupoChip si
 * el proyecto recibe postulaciones (bajo «Perfiles y cupos»: cada perfil dice el suyo, también el completo y el
 * sin límite, cupo null: «0 lugares ocupados, sin límite»; o en palabras por qué no las recibe) y el
 * avance (AvanceProyecto).
 * El enlace del título mide al menos --toque-minimo de alto (44 px, lineamientos 6.1) aunque el título sea de una
 * línea; su ::after igual cubre toda la tarjeta.
 *
 * Props
 * - `proyecto` (obligatorio) el DTO de GET /api/proyectos y /api/proyectos/:id (forma de src/mocks/serializadores.js):
 *              id, titulo, descripcion, estado, colectivo { nombre, ubicacion }, aceptaPostulaciones,
 *              porcentajeActual, perfiles [{ id, descripcion, cupo, habilidadesRequeridas }], logros y
 *              colaboraciones [{ perfilId, estado }].
 * - `enlace` destino del título. Por defecto `/proyectos/:id` (Explorar y la portada). En Mis proyectos, la
 *              gestión: `enlace={`/mis-proyectos/${p.id}/postulaciones`}` (ficha bruno-mis-proyectos.md).
 * - `pendientes` cuántas postulaciones PENDIENTE espera el proyecto: el campo `pendientes` del DTO, que el backend
 *              trae solo para el colectivo dueño (Mis proyectos). Un número (también 0) agrega «3 postulaciones
 *              pendientes» o «Sin pendientes», en texto y no solo en color. Sin número (undefined o null, como
 *              en Explorar o para quien no es el dueño) la tarjeta no dice nada de pendientes.
 * - `nivelTitulo` 2 | 3 (por defecto) | 4: nivel del encabezado, según dónde esté la lista.
 * - `conDescripcion` muestra la descripción (por defecto sí). En la portada puede ir sin ella.
 * - `className` va al <article>; el resto de las props, también.
 *
 * Varias tarjetas van en una lista: la pantalla pone <ul> y un <li> por tarjeta.
 *
 * Ejemplo
 *   <ul className={estilos.grilla}>
 *     {proyectos.map((p) => <li key={p.id}><ProjectCard proyecto={p} /></li>)}
 *   </ul>
 */
export default function ProjectCard({
  proyecto,
  enlace,
  nivelTitulo = 3,
  conDescripcion = true,
  pendientes,
  className,
  ...rest
}) {
  const Titulo = `h${NIVELES.includes(nivelTitulo) ? nivelTitulo : 3}`;
  // useId y no el id del proyecto: el mismo proyecto puede aparecer dos veces en una página (dos listas).
  const idTitulo = `proyecto-${useId()}-titulo`;
  const habilidades = habilidadesDelProyecto(proyecto);
  const ocupados = ocupadosPorPerfil(proyecto);
  const perfiles = proyecto.perfiles ?? [];
  const cantidadLogros = proyecto.logros?.length ?? 0;
  const finalizado = proyecto.estado === EstadoProyecto.FINALIZADO;

  const perfilesConLugar = perfiles.filter(
    (perfil) =>
      perfil.cupo === null ||
      perfil.cupo === undefined ||
      (ocupados.get(perfil.id) ?? 0) < perfil.cupo
  );
  const todoCompleto =
    proyecto.aceptaPostulaciones && perfiles.length > 0 && perfilesConLugar.length === 0;

  let motivoSinPostulaciones = null;
  if (!proyecto.aceptaPostulaciones) {
    motivoSinPostulaciones = finalizado
      ? 'El proyecto terminó y no recibe postulaciones.'
      : 'No recibe postulaciones por ahora.';
  } else if (todoCompleto) {
    motivoSinPostulaciones = 'Todos los perfiles tienen el cupo completo.';
  }

  const clases = [styles.tarjeta, className].filter(Boolean).join(' ');

  return (
    <article {...rest} className={clases} aria-labelledby={idTitulo}>
      <Titulo id={idTitulo} className={styles.titulo}>
        <Link to={enlace ?? `/proyectos/${proyecto.id}`} className={styles.enlace}>
          {proyecto.titulo}
        </Link>
      </Titulo>

      <p className={styles.meta}>
        <span>{proyecto.colectivo?.nombre ?? 'Colectivo sin nombre'}</span>
        <span>
          <Icon nombre="pin" /> {textoUbicacion(proyecto.colectivo?.ubicacion)}
        </span>
      </p>

      {conDescripcion && proyecto.descripcion ? (
        <p className={styles.descripcion}>{proyecto.descripcion}</p>
      ) : null}

      <p className={styles.estado}>
        <span className="visually-hidden">Estado del proyecto: </span>
        <StatusPill
          texto={rotulo(EstadoProyecto, proyecto.estado)}
          tono={tono(EstadoProyecto, proyecto.estado)}
        />
      </p>

      {typeof pendientes === 'number' ? (
        <p className={`${styles.pendientes} ${pendientes > 0 ? styles.hayPendientes : ''}`}>
          {textoPendientes(pendientes)}
        </p>
      ) : null}

      {/* Sin recibir postulaciones el proyecto no busca a nadie: el rótulo no lo promete. */}
      <SkillList
        rotulo={proyecto.aceptaPostulaciones ? 'Habilidades que busca' : 'Habilidades'}
        habilidades={habilidades}
      />

      {proyecto.aceptaPostulaciones && perfiles.length > 0 && !todoCompleto ? (
        <div className={styles.bloque}>
          <p className={styles.rotulo} id={`${idTitulo}-cupos`}>
            Perfiles y cupos
          </p>
          <ul className={styles.cupos} aria-labelledby={`${idTitulo}-cupos`}>
            {perfiles.map((perfil) => (
              <li key={perfil.id}>
                <CupoChip
                  perfil={perfil.descripcion}
                  ocupados={ocupados.get(perfil.id) ?? 0}
                  lugares={perfil.cupo ?? null}
                  recibePostulaciones={proyecto.aceptaPostulaciones}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {motivoSinPostulaciones ? <p className={styles.motivo}>{motivoSinPostulaciones}</p> : null}

      <AvanceProyecto
        className={styles.avance}
        {...(cantidadLogros === 0 ? { total: 0 } : { porcentaje: proyecto.porcentajeActual ?? 0 })}
      />
    </article>
  );
}

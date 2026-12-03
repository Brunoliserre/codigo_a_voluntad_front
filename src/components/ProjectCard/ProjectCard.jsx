import { useId } from 'react';
import { Link } from 'react-router-dom';
import AvanceProyecto from '../AvanceProyecto/AvanceProyecto.jsx';
import Icon from '../Icon/Icon.jsx';
import SkillList from '../SkillList/SkillList.jsx';
import StatusPill from '../StatusPill/StatusPill.jsx';
import { EstadoProyecto, rotulo, tono } from '../../lib/enums.js';
import {
  habilidadesDelProyecto,
  ocupadosPorPerfil,
  perfilesQueBuscan,
  textoHabilidades,
  textoMasPerfiles,
  textoPendientes,
  textoUbicacion,
} from './proyecto.js';
import styles from './ProjectCard.module.css';

const NIVELES = [2, 3, 4];
// Cuántos perfiles que buscan gente entran en la tarjeta antes de «… y N perfiles más» (boceto, variante 3).
const MAX_PERFILES = 2;

/**
 * Tarjeta de un proyecto para Explorar, la portada y Mis proyectos (lineamientos, sección 3: Material Cards).
 * Un tema por tarjeta: el título es el único enlace y lleva a /proyectos/:id (o a `enlace`). Toda la tarjeta se puede tocar
 * (patrón del enlace estirado: el ::after del enlace cubre la tarjeta), sin interactivos anidados ni un botón
 * que compita con el título. Con Tab hay una sola parada por tarjeta.
 *
 * Muestra, en este orden: título, colectivo y ubicación (X-04), descripción, estado del proyecto en palabras
 * (StatusPill con rótulo y tono de lib/enums.js), lo que busca y el avance (AvanceProyecto).
 *
 * Lo que busca (boceto de tarjetas, variante 3): si algún perfil busca gente (recibe postulaciones, el
 * `aceptaPostulaciones` del perfil, y le queda lugar o no tiene límite), una sola lista «Perfiles que buscan gente»
 * con SOLO esos perfiles. Cada uno en un renglón: el nombre en negrita y el cupo corto («1 libre», «2 libres»,
 * «sin límite»; el `resto` de CupoChip) y, debajo y en texto suave, las habilidades que pide («React, Node y SQL»).
 * Van hasta 2 perfiles y «… y 1 perfil más» / «… y N perfiles más». Los perfiles cerrados o completos no se
 * listan ni suman sus habilidades. El cupo largo («1 de 2 lugares ocupados») y la barra quedan en la página del
 * proyecto.
 * Si ningún perfil busca gente: todas las habilidades bajo «Habilidades» (no «que busca», para no leerse como
 * abierto) y en palabras por qué: «El proyecto terminó y no recibe postulaciones.», «No recibe postulaciones por
 * ahora.» o, con la búsqueda abierta y todos los lugares tomados, «Todos los perfiles tienen el cupo completo.».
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
 * El contenido va en tres tramos, siempre en este orden: la cabecera (título, colectivo y ubicación, descripción,
 * estado y pendientes), el cuerpo (los perfiles que buscan gente o las habilidades, y el motivo si no recibe
 * postulaciones) y el pie (el avance).
 *
 * Varias tarjetas van en una lista: ListaDeProyectos (abajo) pone la <ul>, y la pantalla, un <li> por tarjeta y su
 * grilla de columnas (`className`). En esa lista los tramos de las tarjetas de una misma fila quedan alineados
 * (CSS subgrid): «Perfiles que buscan gente» (o «Habilidades») y el avance empiezan a la misma altura aunque los
 * títulos, la ubicación o la descripción ocupen distinta cantidad de líneas. Sin subgrid se ve como una lista común.
 *
 * Ejemplo
 *   <ListaDeProyectos className={estilos.grilla}>
 *     {proyectos.map((p) => <li key={p.id}><ProjectCard proyecto={p} /></li>)}
 *   </ListaDeProyectos>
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
  const buscan = perfilesQueBuscan(proyecto, ocupados);
  const visibles = buscan.slice(0, MAX_PERFILES);
  const restantes = buscan.length - visibles.length;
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
  } else if (perfiles.length > 0 && buscan.length === 0) {
    // Los perfiles con lugar tienen la búsqueda cerrada y el resto está completo: hoy no se puede postular.
    motivoSinPostulaciones = 'No recibe postulaciones por ahora.';
  }

  const clases = [styles.tarjeta, className].filter(Boolean).join(' ');

  return (
    <article {...rest} className={clases} aria-labelledby={idTitulo}>
      <div className={styles.cabecera}>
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
      </div>

      {/* Sin nada adentro (un proyecto sin perfiles) el tramo no ocupa lugar: :empty lo oculta. */}
      <div className={styles.cuerpo}>
        {buscan.length > 0 ? (
          <div className={styles.bloque}>
            <p className={styles.rotulo} id={`${idTitulo}-perfiles`}>
              Perfiles que buscan gente
            </p>
            <ul className={styles.perfiles} aria-labelledby={`${idTitulo}-perfiles`}>
              {visibles.map(({ perfil, cupoCorto }) => {
                const pide = textoHabilidades(perfil);
                return (
                  <li key={perfil.id}>
                    <span>
                      {/* El «·» es de la vista: el lector oye una coma («Front-end, 1 libre») */}
                      <b>{perfil.descripcion}</b>
                      <span aria-hidden="true"> · </span>
                      <span className="visually-hidden">, </span>
                      <b className={styles.cifra}>{cupoCorto}</b>
                    </span>
                    {pide ? <span className={styles.pide}>Pide: {pide}</span> : null}
                  </li>
                );
              })}
              {restantes > 0 ? <li className={styles.mas}>{textoMasPerfiles(restantes)}</li> : null}
            </ul>
          </div>
        ) : (
          // Sin perfiles que busquen gente el rótulo no promete una búsqueda.
          <SkillList rotulo="Habilidades" habilidades={habilidades} />
        )}

        {motivoSinPostulaciones ? <p className={styles.motivo}>{motivoSinPostulaciones}</p> : null}
      </div>

      <div className={styles.pie}>
        <AvanceProyecto
          className={styles.avance}
          {...(cantidadLogros === 0
            ? { total: 0 }
            : { porcentaje: proyecto.porcentajeActual ?? 0 })}
        />
      </div>
    </article>
  );
}

/**
 * La <ul> de una lista de ProjectCard: con un <li> por tarjeta, alinea por fila los tramos de las tarjetas
 * (cabecera, cuerpo y pie; ver ProjectCard). Las columnas las pone la pantalla con `className` (su grilla); en una
 * sola columna no cambia nada.
 *
 * Props
 * - `children` los <li>, cada uno con una ProjectCard como único hijo.
 * - `className` la grilla de la pantalla (display: grid y grid-template-columns); el resto de las props va a la <ul>.
 */
export function ListaDeProyectos({ className, children, ...rest }) {
  return (
    <ul {...rest} className={[styles.lista, className].filter(Boolean).join(' ')}>
      {children}
    </ul>
  );
}

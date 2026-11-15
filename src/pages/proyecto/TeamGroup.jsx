import { Link } from 'react-router-dom';
import Icon from '../../components/Icon/Icon.jsx';
import { fechaLarga } from '../../lib/formato.js';
import {
  NOMBRE_ANONIMA,
  anclaDePerfil,
  equipoDelPerfil,
  estadoDelPerfil,
  nombreDeOcupante,
} from './proyecto.js';
import styles from './TeamGroup.module.css';

function Avatar({ variante }) {
  return (
    <span className={`${styles.avatar} ${styles[variante] ?? ''}`} aria-hidden="true">
      {variante === 'libre' ? null : <Icon nombre="persona" />}
    </span>
  );
}

function desdeHasta(colaboracion) {
  const desde = fechaLarga(colaboracion.fechaInicio);
  const hasta = fechaLarga(colaboracion.fechaFin);
  if (desde && hasta) return `Participó del ${desde} al ${hasta}`;
  if (hasta) return `Participó hasta el ${hasta}`;
  return 'Participó en el proyecto';
}

/**
 * Quién ocupa cada lugar de un perfil (sección Equipo, decisión 23): las personas aceptadas, con la fecha desde la
 * que están; los lugares libres que quedan si el perfil tiene cupo; y, debajo, quienes ya participaron. Una
 * colaboración anónima aparece como «Persona anónima» ocupando su lugar (D7): el nombre no llega en la API pública.
 *
 * Props: `proyecto` (DTO), `perfil` (DTO), `puedePostularse` (la sesión lo permite), `nivel` (del título).
 */
export default function TeamGroup({ proyecto, perfil, puedePostularse, nivel = 3 }) {
  const Titulo = `h${Math.min(6, nivel)}`;
  const Subtitulo = `h${Math.min(6, nivel + 1)}`;
  const { ocupantes, participaron } = equipoDelPerfil(proyecto, perfil.id);
  const tieneCupo = perfil.cupo !== null && perfil.cupo !== undefined;
  const libres = tieneCupo ? Math.max(0, perfil.cupo - ocupantes.length) : 0;
  const { acepta } = estadoDelPerfil(proyecto, perfil);
  const sinNadie = ocupantes.length === 0 && libres === 0;

  return (
    <div className={styles.grupo}>
      <Titulo className={styles.titulo}>{perfil.descripcion}</Titulo>
      {sinNadie ? (
        <p className={styles.nota}>Todavía nadie ocupa este perfil.</p>
      ) : (
        <ul className={styles.lugares}>
          {ocupantes.map((colaboracion) => {
            const nombre = nombreDeOcupante(colaboracion);
            const desde = fechaLarga(colaboracion.fechaInicio);
            return (
              <li key={colaboracion.id} className={styles.lugar}>
                <Avatar variante={nombre === NOMBRE_ANONIMA ? 'anonima' : 'persona'} />
                <div className={styles.texto}>
                  <p className={styles.nombre}>{nombre}</p>
                  {desde ? <p className={styles.meta}>En el equipo desde el {desde}</p> : null}
                </div>
              </li>
            );
          })}
          {Array.from({ length: libres }, (_, i) => (
            <li key={`libre-${i}`} className={`${styles.lugar} ${styles.lugarLibre}`}>
              <Avatar variante="libre" />
              <div className={styles.texto}>
                <p className={styles.nombre}>Lugar libre</p>
                {acepta && puedePostularse ? (
                  <Link to={{ hash: anclaDePerfil(perfil.id) }} className={styles.enlace}>
                    Ver el perfil para postularte
                    <span className="visually-hidden"> a {perfil.descripcion}</span>
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {participaron.length > 0 ? (
        <>
          <Subtitulo className={styles.subtitulo}>Participaron</Subtitulo>
          <ul className={styles.lugares}>
            {participaron.map((colaboracion) => {
              const nombre = nombreDeOcupante(colaboracion);
              return (
                <li key={colaboracion.id} className={styles.lugar}>
                  <Avatar variante={nombre === NOMBRE_ANONIMA ? 'anonima' : 'persona'} />
                  <div className={styles.texto}>
                    <p className={styles.nombre}>{nombre}</p>
                    <p className={styles.meta}>{desdeHasta(colaboracion)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}

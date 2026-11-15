import { useId } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/Button/Button.jsx';
import CupoPerfil from '../../components/CupoPerfil/CupoPerfil.jsx';
import StatusPill from '../../components/StatusPill/StatusPill.jsx';
import { Modalidad, rotulo } from '../../lib/enums.js';
import { textoCompromiso } from '../../lib/formato.js';
import { anclaDePerfil, equipoDelPerfil, estadoDelPerfil } from './proyecto.js';
import styles from './ProfileCard.module.css';

function Habilidades({ titulo, habilidades, perfil }) {
  if (!Array.isArray(habilidades) || habilidades.length === 0) return null;
  return (
    <div className={styles.habilidades}>
      <p className={styles.rotulo}>{titulo}</p>
      <ul className={styles.chips} aria-label={`${titulo} para ${perfil}`}>
        {habilidades.map((habilidad) => (
          <li key={habilidad.id} className={styles.chip}>
            {habilidad.titulo}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Un perfil del proyecto como «variante» de la ficha de producto (lineamientos, sección 2): qué hace, su estado en
 * palabras, el cupo como barra de segmentos (CupoPerfil, decisión 25), la dedicación, las habilidades y la acción.
 *
 * - Si el perfil recibe postulaciones y quien mira puede postularse, «Postularme a ‹perfil›» lleva a
 *   /proyectos/:id/postular/:perfilId (D8).
 * - Si no las recibe (búsqueda cerrada, cupo completo, proyecto finalizado, pausado o cancelado), no hay botón: el
 *   estado va en una píldora y el motivo en una frase (N-203). El color nunca es la única señal.
 *
 * Props: `proyecto` (DTO), `perfil` (DTO), `puedePostularse` (la sesión lo permite), `nivel` (del título).
 */
export default function ProfileCard({ proyecto, perfil, puedePostularse, nivel = 3 }) {
  const idMotivo = useId();
  const Titulo = `h${Math.min(6, nivel)}`;
  const estado = estadoDelPerfil(proyecto, perfil);
  const ocupados = equipoDelPerfil(proyecto, perfil.id).ocupantes.length;
  const nombre = perfil.descripcion;
  const dedicacion = textoCompromiso(perfil.compromiso);
  const modalidades = (perfil.modalidades ?? []).map((m) => rotulo(Modalidad, m)).join(', ');

  return (
    <li id={anclaDePerfil(perfil.id)} className={styles.tarjeta}>
      <Titulo className={styles.titulo}>{nombre}</Titulo>
      <p className={styles.estado}>
        <StatusPill texto={estado.estado} tono={estado.tono} />
      </p>
      <CupoPerfil ocupados={ocupados} lugares={perfil.cupo} />

      {dedicacion || modalidades ? (
        <dl className={styles.datos}>
          {dedicacion ? (
            <div>
              <dt>Dedicación</dt>
              <dd>{dedicacion}</dd>
            </div>
          ) : null}
          {modalidades ? (
            <div>
              <dt>Modalidad</dt>
              <dd>{modalidades}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      <Habilidades
        titulo="Habilidades que pide"
        habilidades={perfil.habilidadesRequeridas}
        perfil={nombre}
      />
      <Habilidades
        titulo="Suman, pero no son obligatorias"
        habilidades={perfil.habilidadesOpcionales}
        perfil={nombre}
      />

      <div className={styles.accion}>
        {estado.acepta && puedePostularse ? (
          <Button
            as={Link}
            to={`/proyectos/${proyecto.id}/postular/${perfil.id}`}
            variante="principal"
            aria-describedby={estado.motivo ? idMotivo : undefined}
          >
            Postularme a {nombre}
          </Button>
        ) : null}
        {estado.motivo ? (
          <p id={idMotivo} className={estado.acepta ? styles.nota : styles.motivo}>
            {estado.acepta ? null : <strong>{estado.estado}. </strong>}
            {estado.motivo}
          </p>
        ) : null}
      </div>
    </li>
  );
}

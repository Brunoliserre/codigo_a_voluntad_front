import { useId } from 'react';
import { Link } from 'react-router-dom';
import Encabezado from '../../catalogo/Encabezado.jsx';
import Button from '../../components/Button/Button.jsx';
import CupoPerfil from '../../components/CupoPerfil/CupoPerfil.jsx';
import SkillList from '../../components/SkillList/SkillList.jsx';
import StatusPill from '../../components/StatusPill/StatusPill.jsx';
import { Modalidad, rotulo } from '../../lib/enums.js';
import { textoCompromiso } from '../../lib/formato.js';
import { rutaDelFormulario } from '../postular/motivos.js';
import { anclaDePerfil, equipoDelPerfil, estadoDelPerfil } from './proyecto.js';
import styles from './ProfileCard.module.css';

/**
 * Un perfil del proyecto como «variante» de la ficha de producto (lineamientos, sección 2): qué hace, su estado en
 * palabras, el cupo como barra de segmentos (CupoPerfil, decisión 25), la acción (como en la maqueta, justo debajo del
 * cupo: a 360 × 640 el primer «Postularme» queda más cerca del pliegue), la dedicación y las habilidades.
 *
 * - Si el perfil recibe postulaciones y quien mira puede postularse, «Postularme a ‹perfil›» lleva a
 *   /proyectos/:id/postular/:perfilId (D8).
 * - Si no las recibe (búsqueda cerrada, cupo completo, proyecto finalizado, pausado o cancelado), no hay botón: el
 *   estado va en una píldora y el motivo en una frase (N-203). El color nunca es la única señal.
 *
 * El título es un <h3> en la app (Encabezado: dentro de una muestra de /catalogo baja solo). Las habilidades van con
 * SkillList: las requeridas con contorno continuo y las opcionales con contorno punteado, cada lista con su rótulo.
 *
 * Props: `proyecto` (DTO), `perfil` (DTO), `puedePostularse` (la sesión lo permite).
 */
export default function ProfileCard({ proyecto, perfil, puedePostularse }) {
  const idMotivo = useId();
  const estado = estadoDelPerfil(proyecto, perfil);
  const ocupados = equipoDelPerfil(proyecto, perfil.id).ocupantes.length;
  const nombre = perfil.descripcion;
  const dedicacion = textoCompromiso(perfil.compromiso);
  const modalidades = (perfil.modalidades ?? []).map((m) => rotulo(Modalidad, m)).join(', ');

  return (
    // tabIndex -1: la página le da el foco al llegar a `#perfil-‹id›` (desde «Ver el perfil para postularte»)
    <li id={anclaDePerfil(perfil.id)} className={styles.tarjeta} tabIndex={-1}>
      <Encabezado nivel={3} className={styles.titulo}>
        {nombre}
      </Encabezado>
      <p className={styles.estado}>
        <StatusPill texto={estado.estado} tono={estado.tono} />
      </p>
      {/* Si el perfil no recibe postulaciones, el cupo no dice «libres» (se leería como abierto) ni «cupo completo»
          (ya lo dicen la píldora y el motivo). */}
      <CupoPerfil ocupados={ocupados} lugares={perfil.cupo} recibePostulaciones={estado.acepta} />
      <div className={styles.accion}>
        {estado.acepta && puedePostularse ? (
          <Button
            as={Link}
            to={rutaDelFormulario(proyecto.id, perfil.id)}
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

      <SkillList
        rotulo="Habilidades que pide"
        nombre={`Habilidades que pide para ${nombre}`}
        habilidades={perfil.habilidadesRequeridas}
      />
      <SkillList
        rotulo="Suman, pero no son obligatorias"
        nombre={`Suman, pero no son obligatorias para ${nombre}`}
        tipo="opcional"
        habilidades={perfil.habilidadesOpcionales}
      />
    </li>
  );
}

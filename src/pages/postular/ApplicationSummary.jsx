import { useId } from 'react';
import Encabezado from '../../catalogo/Encabezado.jsx';
import CupoPerfil from '../../components/CupoPerfil/CupoPerfil.jsx';
import SkillList from '../../components/SkillList/SkillList.jsx';
import { Modalidad, rotulo } from '../../lib/enums.js';
import { textoCompromiso } from '../../lib/formato.js';
import { equipoDelPerfil } from '../proyecto/proyecto.js';
import styles from './ApplicationSummary.module.css';

function Fila({ rotulo: nombre, children }) {
  return (
    <div className={styles.fila}>
      <dt>{nombre}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * Resumen del perfil al que la persona se postula (D8): proyecto, colectivo, perfil, habilidades, lugares, dedicación
 * y modalidad. Solo muestra datos de `useProyecto`; no pide nada.
 *
 * Props
 * - `proyecto`     DTO de GET /proyectos/:id.
 * - `perfil`       uno de `proyecto.perfiles`.
 *
 * El título es un <h2> (dentro de una muestra de /catalogo baja solo: src/catalogo/Encabezado.jsx).
 */
export default function ApplicationSummary({ proyecto, perfil }) {
  const idTitulo = useId();
  const requeridas = perfil.habilidadesRequeridas ?? [];
  const opcionales = perfil.habilidadesOpcionales ?? [];
  const modalidades = (perfil.modalidades ?? []).map((valor) => rotulo(Modalidad, valor));
  const dedicacion = textoCompromiso(perfil.compromiso);

  return (
    <section className={styles.papel} aria-labelledby={idTitulo}>
      <Encabezado nivel={2} id={idTitulo} className={styles.subtitulo}>
        Resumen del perfil
      </Encabezado>
      <dl className={styles.ficha}>
        <Fila rotulo="Proyecto">{proyecto.titulo}</Fila>
        {proyecto.colectivo?.nombre && <Fila rotulo="Colectivo">{proyecto.colectivo.nombre}</Fila>}
        <Fila rotulo="Perfil">{perfil.descripcion}</Fila>
        {requeridas.length > 0 && (
          <Fila rotulo="Habilidades que pide">
            <SkillList nombre="Habilidades que pide" habilidades={requeridas} tamano="normal" />
          </Fila>
        )}
        {opcionales.length > 0 && (
          <Fila rotulo="Habilidades que suman">
            <SkillList
              nombre="Habilidades que suman"
              tipo="opcional"
              habilidades={opcionales}
              tamano="normal"
            />
          </Fila>
        )}
        <Fila rotulo="Lugares">
          <CupoPerfil
            className={styles.cupo}
            ocupados={equipoDelPerfil(proyecto, perfil.id).ocupantes.length}
            lugares={perfil.cupo}
          />
        </Fila>
        {dedicacion && <Fila rotulo="Dedicación">{dedicacion}</Fila>}
        {modalidades.length > 0 && <Fila rotulo="Modalidad">{modalidades.join(', ')}</Fila>}
      </dl>
    </section>
  );
}

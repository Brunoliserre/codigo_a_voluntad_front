import { useId } from 'react';
import CupoPerfil from '../../components/CupoPerfil/CupoPerfil.jsx';
import { Modalidad, rotulo } from '../../lib/enums.js';
import { textoCompromiso } from '../../lib/formato.js';
import { ocupantesDelPerfil } from './motivos.js';
import styles from './ApplicationSummary.module.css';

function Fila({ rotulo: nombre, children }) {
  return (
    <div className={styles.fila}>
      <dt>{nombre}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const titulos = (habilidades) => (habilidades ?? []).map((habilidad) => habilidad.titulo);

/**
 * Resumen del perfil al que la persona se postula (D8): proyecto, colectivo, perfil, habilidades, lugares, dedicación
 * y modalidad. Solo muestra datos de `useProyecto`; no pide nada.
 *
 * Props
 * - `proyecto`     DTO de GET /proyectos/:id.
 * - `perfil`       uno de `proyecto.perfiles`.
 * - `nivelTitulo`  nivel del encabezado de la sección (2 por defecto; en /catalogo, más abajo).
 */
export default function ApplicationSummary({ proyecto, perfil, nivelTitulo = 2 }) {
  const idTitulo = useId();
  const Encabezado = `h${nivelTitulo}`;
  const requeridas = titulos(perfil.habilidadesRequeridas);
  const opcionales = titulos(perfil.habilidadesOpcionales);
  const modalidades = (perfil.modalidades ?? []).map((valor) => rotulo(Modalidad, valor));
  const dedicacion = textoCompromiso(perfil.compromiso);

  return (
    <section className={styles.papel} aria-labelledby={idTitulo}>
      <Encabezado id={idTitulo} className={styles.subtitulo}>
        Resumen del perfil
      </Encabezado>
      <dl className={styles.ficha}>
        <Fila rotulo="Proyecto">{proyecto.titulo}</Fila>
        {proyecto.colectivo?.nombre && <Fila rotulo="Colectivo">{proyecto.colectivo.nombre}</Fila>}
        <Fila rotulo="Perfil">{perfil.descripcion}</Fila>
        {requeridas.length > 0 && (
          <Fila rotulo="Habilidades que pide">{requeridas.join(', ')}</Fila>
        )}
        {opcionales.length > 0 && (
          <Fila rotulo="Habilidades que suman">{opcionales.join(', ')}</Fila>
        )}
        <Fila rotulo="Lugares">
          <CupoPerfil
            className={styles.cupo}
            ocupados={ocupantesDelPerfil(proyecto, perfil.id)}
            lugares={perfil.cupo}
          />
        </Fila>
        {dedicacion && <Fila rotulo="Dedicación">{dedicacion}</Fila>}
        {modalidades.length > 0 && <Fila rotulo="Modalidad">{modalidades.join(', ')}</Fila>}
      </dl>
    </section>
  );
}

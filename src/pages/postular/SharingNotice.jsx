import { useId } from 'react';
import Encabezado from '../../catalogo/Encabezado.jsx';
import Checkbox from '../../components/Checkbox/Checkbox.jsx';
import styles from './SharingNotice.module.css';

function Fila({ rotulo, children }) {
  return (
    <div className={styles.fila}>
      <dt>{rotulo}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * «Qué se comparte y cuándo» más la casilla de postulación anónima (D5, D8). Cada línea dice lo que de verdad hace la
 * API (backend origin/main 39b0251, colaboracion.dto.js y colaboracion.js):
 *
 * - Al postularte, el colectivo ve las habilidades y la presentación (`postulante`). Su nombre y su contacto, no:
 *   `colaboradora` llega `null` mientras la postulación está pendiente, sea anónima o no.
 * - Si la aceptan, el colectivo dueño ve nombre y contacto (el contacto, mientras sea aceptada y el proyecto no esté
 *   finalizado: `daAccesoAlContactoA`).
 * - `anonima` solo cambia la página pública del proyecto: una participación anónima figura con `colaboradora: null`
 *   («Persona anónima»); una no anónima, con el nombre.
 *
 * Props
 * - `anonima`       valor de la casilla.
 * - `onCambiar`     `(anonima: boolean) => void`.
 * - `deshabilitada` mientras se envía.
 *
 * El título es un <h2> (dentro de una muestra de /catalogo baja solo: src/catalogo/Encabezado.jsx).
 */
export default function SharingNotice({ anonima, onCambiar, deshabilitada = false }) {
  const idTitulo = useId();

  return (
    <section className={styles.papel} aria-labelledby={idTitulo}>
      <Encabezado nivel={2} id={idTitulo} className={styles.subtitulo}>
        Qué se comparte y cuándo
      </Encabezado>
      <dl className={styles.ficha}>
        <Fila rotulo="Al postularte">
          El colectivo ve tus habilidades y tu presentación. Todavía no ve tu nombre ni tu contacto.
        </Fila>
        <Fila rotulo="Si te aceptan">
          El colectivo ve tu nombre y tu contacto, los medios que cargaste en tu perfil. Si después
          dejás el proyecto, deja de ver tu contacto.
        </Fila>
        <Fila rotulo="En la página pública">
          {anonima
            ? 'Si te aceptan, figurás como «Persona anónima» en la página del proyecto, sin tu nombre.'
            : 'Si te aceptan, tu nombre figura en la página del proyecto.'}
        </Fila>
      </dl>
      <div className={styles.anonima}>
        <Checkbox
          etiqueta="Postularme de forma anónima"
          ayuda="Es opcional. Solo cambia lo que ve el público: el colectivo igual sabe quién sos cuando te acepta."
          checked={anonima}
          disabled={deshabilitada}
          onChange={(evento) => onCambiar(evento.target.checked)}
        />
      </div>
      <p className={styles.nota}>
        Podés retirar la postulación desde Mi actividad mientras esté pendiente. Si el colectivo la
        rechaza, no podés volver a postularte a este proyecto.
      </p>
    </section>
  );
}

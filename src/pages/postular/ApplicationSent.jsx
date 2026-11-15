import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useEnMuestra } from '../../catalogo/enMuestra.js';
import Button from '../../components/Button/Button.jsx';
import StatusPill from '../../components/StatusPill/StatusPill.jsx';
import { EstadoColaboracion, rotulo, tono } from '../../lib/enums.js';
import { rutaDelProyecto } from './motivos.js';
import styles from './ApplicationSent.module.css';

/**
 * Lo que se ve cuando la postulación salió bien: qué quedó hecho, en qué estado y qué pasa ahora. Recibe el foco al
 * aparecer (el botón que se tocó ya no está): así el lector de pantalla lee el título. No navega solo: ofrece ir a
 * Mi actividad.
 *
 * Dice lo que hace la API (POST /proyectos/:id/postulaciones, 201): la postulación nace PENDIENTE y no ocupa lugar
 * hasta que el colectivo la acepta. No promete avisos: el backend no los manda.
 *
 * Props
 * - `proyecto`      DTO de GET /proyectos/:id.
 * - `perfil`        el perfil elegido.
 * - `colaboracion`  la respuesta del POST (`estado`, `anonima`).
 *
 * El título es un <h2> y «Qué pasa ahora» un <h3>. Dentro de una muestra de /catalogo bajan solos y el foco no se
 * mueve (src/catalogo/enMuestra.js).
 */
export default function ApplicationSent({ proyecto, perfil, colaboracion }) {
  const idTitulo = useId();
  const raizRef = useRef(null);
  const enMuestra = useEnMuestra();

  useEffect(() => {
    if (!enMuestra) raizRef.current?.focus();
  }, [enMuestra]);

  return (
    <section ref={raizRef} tabIndex={-1} aria-labelledby={idTitulo} className={styles.exito}>
      <Encabezado nivel={2} id={idTitulo} className={styles.titulo}>
        <span aria-hidden="true">✓ </span>Postulación enviada
      </Encabezado>
      <p className={styles.estado}>
        <StatusPill
          texto={rotulo(EstadoColaboracion, colaboracion.estado)}
          tono={tono(EstadoColaboracion, colaboracion.estado)}
        />
      </p>
      <p>
        Te postulaste a <strong>{perfil.descripcion}</strong> en <strong>{proyecto.titulo}</strong>.
        Quedó pendiente: el colectivo todavía no respondió.
      </p>
      <Encabezado nivel={3} className={styles.subtitulo}>
        Qué pasa ahora
      </Encabezado>
      <ul className={styles.lista}>
        <li>El colectivo ve tu postulación entre las que recibe y decide si la acepta o no.</li>
        <li>Si te aceptan, el colectivo ve tu nombre y tu contacto.</li>
        <li>Podés ver cómo va, o retirarla mientras esté pendiente, desde Mi actividad.</li>
      </ul>
      <div className={styles.acciones}>
        <Button as={Link} to="/mi-actividad/postulaciones" variante="principal">
          Ver mis postulaciones
        </Button>
        <Button as={Link} to={rutaDelProyecto(proyecto.id)} variante="contorno">
          Volver al proyecto
        </Button>
      </div>
    </section>
  );
}

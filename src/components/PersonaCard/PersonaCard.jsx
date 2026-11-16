import { useId } from 'react';
import { Link } from 'react-router-dom';
import Button from '../Button/Button.jsx';
import SkillList from '../SkillList/SkillList.jsx';
import { textoPronombres } from './persona.js';
import styles from './PersonaCard.module.css';

const NIVELES = [2, 3, 4];
const MAX_HABILIDADES = 3;

/**
 * Tarjeta de una persona registrada para colaborar (decisión 45, boceto B). La usa Buscar personas y, sin acciones,
 * el aside de Enviar mensaje (decisión 47). PostulanteCard queda solo para postulaciones.
 *
 * Muestra el nombre como título con los pronombres al lado, hasta 3 habilidades («… y 2 más»), la presentación
 * cortada a 2 líneas y dos acciones: «Ver perfil» y «Enviar mensaje». Las dos llevan el nombre en texto oculto
 * («Ver perfil de Ana», «Enviar mensaje a Ana»), así en una lista no suenan todas iguales.
 *
 * «Enviar mensaje» no se puede usar en dos casos; ahí es un botón con `aria-disabled` (sigue en el orden de Tab y
 * el clic no hace nada) y `aria-describedby` hacia el motivo:
 * - La persona no recibe mensajes (`aceptaMensajesInternos: false`): la nota va en la propia tarjeta y tiene
 *   prioridad.
 * - El colectivo no tiene un proyecto activo: el motivo es un único Banner de la pantalla, que no se repite en cada
 *   tarjeta. La pantalla pasa su id en `idMotivoSinMensaje`.
 *
 * Props
 * - `persona` (obligatorio) el DTO de GET /api/colaboradoras: id, nombreVisible, pronombres, habilidades,
 *              presentacion, aceptaMensajesInternos.
 * - `acciones` false para dibujarla sin «Ver perfil» ni «Enviar mensaje» (aside de Enviar mensaje). Por defecto true.
 * - `idMotivoSinMensaje` id del elemento que explica por qué no se puede escribir (el Banner «sin proyecto activo»).
 *              Con él, «Enviar mensaje» queda inactivo.
 * - `nivelTitulo` 2 | 3 (por defecto) | 4.
 * - `className` y el resto de las props van al <article>.
 */
export default function PersonaCard({
  persona,
  acciones = true,
  idMotivoSinMensaje,
  nivelTitulo = 3,
  className,
  ...rest
}) {
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const idNota = `${idBase}-nota`;
  const Titulo = `h${NIVELES.includes(nivelTitulo) ? nivelTitulo : 3}`;

  const { id, nombreVisible: nombre, habilidades, aceptaMensajesInternos } = persona;
  const pronombres = textoPronombres(persona.pronombres);
  const presentacion = persona.presentacion?.trim();
  const noRecibeMensajes = !aceptaMensajesInternos;
  // La nota de la propia tarjeta manda sobre el Banner de la pantalla (ficha, sección 6)
  const motivo = noRecibeMensajes ? idNota : idMotivoSinMensaje;

  return (
    <article
      {...rest}
      className={[styles.tarjeta, className].filter(Boolean).join(' ')}
      aria-labelledby={idTitulo}
    >
      <div className={styles.cabeza}>
        <Titulo id={idTitulo} className={styles.nombre}>
          {nombre}
        </Titulo>
        {pronombres ? <span className={styles.pronombres}>{pronombres}</span> : null}
      </div>

      {habilidades?.length ? (
        <SkillList
          nombre={`Habilidades de ${nombre}`}
          habilidades={habilidades}
          max={MAX_HABILIDADES}
        />
      ) : (
        <p className={styles.meta}>Todavía no cargó habilidades.</p>
      )}

      {presentacion ? (
        <p className={styles.presentacion}>{presentacion}</p>
      ) : (
        <p className={styles.meta}>Todavía no escribió una presentación.</p>
      )}

      {acciones ? (
        <div className={styles.acciones}>
          <Button as={Link} to={`/colaboradoras/${id}`} variante="contorno" tamano="chico">
            Ver perfil <span className="visually-hidden">de {nombre}</span>
          </Button>
          {motivo ? (
            <Button variante="sutil" tamano="chico" aria-disabled="true" aria-describedby={motivo}>
              Enviar mensaje <span className="visually-hidden">a {nombre}</span>
            </Button>
          ) : (
            <Button as={Link} to={`/colaboradoras/${id}/mensaje`} variante="sutil" tamano="chico">
              Enviar mensaje <span className="visually-hidden">a {nombre}</span>
            </Button>
          )}
          {noRecibeMensajes ? (
            <p id={idNota} className={styles.nota}>
              {nombre} no recibe mensajes por la plataforma.
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

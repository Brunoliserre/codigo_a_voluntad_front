import { useId } from 'react';
import { Link } from 'react-router-dom';
import Disclosure from '../Disclosure/Disclosure.jsx';
import Icon from '../Icon/Icon.jsx';
import { nombreDe, textoDeOcupante, textoDeParticipacion } from './ocupantes.js';
import styles from './OccupantList.module.css';

const NIVELES = [2, 3, 4, 5, 6];
const nivelValido = (nivel, porDefecto) => (NIVELES.includes(nivel) ? nivel : porDefecto);

function Avatar({ variante }) {
  return (
    <span className={`${styles.avatar} ${styles[variante]}`} aria-hidden="true">
      {variante === 'libre' ? null : <Icon nombre="persona" />}
    </span>
  );
}

function Fila({ persona, meta }) {
  const idNombre = useId();
  const { anonima, href, contacto, accion } = persona;
  const nombre = nombreDe(persona);
  const conEnlace = Boolean(href) && !anonima;
  const rica = Boolean(contacto) || Boolean(accion);

  const cabecera = (
    <div className={styles.cabecera}>
      <Avatar variante={anonima ? 'anonima' : 'persona'} />
      <div className={styles.texto}>
        <p className={styles.nombre} id={idNombre}>
          {conEnlace ? (
            <Link to={href} className={styles.enlaceNombre}>
              {nombre}
            </Link>
          ) : (
            nombre
          )}
        </p>
        {meta ? <p className={styles.meta}>{meta}</p> : null}
      </div>
    </div>
  );

  return (
    <li className={styles.lugar}>
      {rica ? (
        <article className={styles.ficha} aria-labelledby={idNombre}>
          {cabecera}
          {contacto ? <div className={styles.contacto}>{contacto}</div> : null}
          {accion ? <div className={styles.accion}>{accion}</div> : null}
        </article>
      ) : (
        cabecera
      )}
    </li>
  );
}

function LugarLibre({ enlace, texto }) {
  return (
    <li className={`${styles.lugar} ${styles.lugarLibre}`}>
      <div className={styles.cabecera}>
        <Avatar variante="libre" />
        <div className={styles.texto}>
          <p className={styles.nombre}>{texto}</p>
          {enlace ? (
            <Link to={enlace.to} className={styles.enlace}>
              {enlace.texto}
              {enlace.contexto ? (
                <>
                  {' '}
                  <span className="visually-hidden">{enlace.contexto}</span>
                </>
              ) : null}
            </Link>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/**
 * «Participaron»: quienes ya pasaron por el equipo, con el título y la lista. Se usa dentro de OccupantList (prop
 * `participaron`) o suelta, si la pantalla lo pone aparte de los perfiles. Con 0 personas no dibuja nada: ni el
 * título ni el desplegable (decisión 55).
 *
 * Props
 * - `participaron` [{ id, nombre, anonima?, desde?, hasta?, meta?, href? }], las colaboraciones FINALIZADA. No
 *   lleva `contacto` ni `accion`: de una baja no hay nada para coordinar ni para deshacer (decisión 55).
 *   `desde` y `hasta` (fechas ISO) dan «Participó del ‹fecha› al ‹fecha›»; `meta` lo reemplaza por otro texto.
 * - `plegable` `false` (por defecto): la lista queda a la vista. `true`: el título queda a la vista y la lista va
 *   dentro de un Disclosure cerrado «Ver quiénes participaron (N)» (decisión 55).
 * - `titulo` texto del título; por defecto «Participaron».
 * - `nivel` 2 a 6 (por defecto 4): nivel del encabezado del título.
 */
export function Participaron({
  participaron = [],
  plegable = false,
  titulo = 'Participaron',
  nivel = 4,
}) {
  const lista = Array.isArray(participaron) ? participaron : [];
  if (lista.length === 0) return null;
  const Titulo = `h${nivelValido(nivel, 4)}`;
  const filas = (
    <ul className={styles.lugares}>
      {lista.map((persona) => (
        <Fila
          key={persona.id}
          persona={{ ...persona, contacto: null, accion: null }}
          meta={persona.meta ?? textoDeParticipacion(persona)}
        />
      ))}
    </ul>
  );
  return (
    <div className={styles.participaron}>
      <Titulo className={styles.subtitulo}>{titulo ?? 'Participaron'}</Titulo>
      {plegable ? (
        <Disclosure titulo={`Ver quiénes participaron (${lista.length})`}>{filas}</Disclosure>
      ) : (
        filas
      )}
    </div>
  );
}

/**
 * Quién ocupa cada lugar de un perfil: la fila de cada persona (avatar, nombre y meta), los lugares libres que
 * quedan y, si se pasa `participaron`, quienes ya pasaron por el perfil. Lo usan la página pública del proyecto
 * (sección Equipo, decisión 23) y la gestión (Equipo y contactos, decisión 55). El componente no pide nada ni
 * conoce el DTO: la pantalla le pasa las personas ya resueltas. El título del perfil (y su CupoPerfil, si lo
 * lleva) lo pone la pantalla arriba: así puede darle el foco.
 *
 * Una colaboración anónima se dibuja como «Persona anónima» (D7) aunque venga con nombre. La pública arma
 * `{ anonima: c.anonima || !c.colaboradora, nombre: c.colaboradora?.nombreVisible }`; la gestión, que sí ve el
 * nombre, no pasa `anonima`.
 *
 * Una fila con `contacto` o `accion` pasa a ser un `<article>` rotulado con el nombre: `contacto` es lo que
 * dibuja la pantalla bajo el nombre (el bloque de contacto, con su propio estado de carga o de error) y `accion`
 * es el botón de la fila («Desasociar a ‹nombre›»). Sin ninguno de los dos, la fila es solo texto.
 *
 * Props
 * - `ocupantes` [{ id, nombre, anonima?, desde?, href?, meta?, contacto?, accion? }], las ACEPTADA, en el orden en
 *   que se dibujan. `desde` (fecha ISO) da «En el equipo desde el ‹fecha›»; `meta` lo reemplaza por otro texto;
 *   `href` hace del nombre un enlace (no en las anónimas).
 * - `libres` cuántos «Lugar libre» se dibujan después de los ocupantes (0 por defecto). La pantalla calcula
 *   `cupo - ocupantes` y pasa 0 si el perfil no tiene tope o si no quiere mostrarlos.
 * - `enlaceLibre` { to, texto, contexto? }: enlace dentro de cada lugar libre («Ver el perfil para postularte»).
 *   `contexto` es un texto que solo leen los lectores de pantalla («a Frontend»). Sin `enlaceLibre`, el lugar libre
 *   es solo texto: es lo que va cuando el perfil no recibe postulaciones.
 * - `textoLibre` lo que dice cada lugar libre; por defecto «Lugar libre». Si el perfil no recibe postulaciones
 *   (búsqueda cerrada o vencida, proyecto pausado o finalizado), la pantalla pasa «Lugar sin ocupar»: «libre» se
 *   leería como un lugar abierto (el mismo criterio que el cupo con `recibePostulaciones: false`).
 * - `textoVacio` frase cuando no hay ocupantes ni lugares libres; por defecto «Todavía nadie ocupa este perfil.».
 *   `null` no dibuja nada (la pantalla pone su propio vacío).
 * - `participaron`, `participaronPlegable`, `tituloParticiparon`, `nivelParticiparon`: ver `Participaron`.
 * - `className` y el resto de las props van al contenedor.
 *
 * @example
 * // Página pública
 * <OccupantList
 *   ocupantes={[{ id: 'c1', nombre: 'Valentina Ríos', desde: '2026-03-02' }]}
 *   libres={1}
 *   enlaceLibre={{ to: { hash: 'perfil-p1' }, texto: 'Ver el perfil para postularte', contexto: 'a Frontend' }}
 * />
 * @example
 * // Gestión
 * <OccupantList
 *   ocupantes={equipo.map((c) => ({
 *     id: c.id, nombre: c.nombre, desde: c.desde,
 *     contacto: <BloqueDeContacto colaboradoraId={c.personaId} />,
 *     accion: <Button variante="peligro" tamano="chico">Desasociar a {c.nombre}</Button>,
 *   }))}
 *   textoVacio={null}
 *   participaron={finalizadas}
 *   participaronPlegable
 * />
 */
export default function OccupantList({
  ocupantes = [],
  libres = 0,
  enlaceLibre,
  textoLibre = 'Lugar libre',
  textoVacio = 'Todavía nadie ocupa este perfil.',
  participaron = [],
  participaronPlegable = false,
  tituloParticiparon,
  nivelParticiparon = 4,
  className,
  ...rest
}) {
  const personas = Array.isArray(ocupantes) ? ocupantes : [];
  const cantidadLibres = Number.isFinite(libres) ? Math.max(0, Math.floor(libres)) : 0;
  const sinNadie = personas.length === 0 && cantidadLibres === 0;

  return (
    <div className={[styles.grupo, className].filter(Boolean).join(' ')} {...rest}>
      {sinNadie ? (
        textoVacio ? (
          <p className={styles.nota}>{textoVacio}</p>
        ) : null
      ) : (
        <ul className={styles.lugares}>
          {personas.map((persona) => (
            <Fila
              key={persona.id}
              persona={persona}
              meta={persona.meta ?? textoDeOcupante(persona)}
            />
          ))}
          {Array.from({ length: cantidadLibres }, (_, i) => (
            <LugarLibre key={`libre-${i}`} enlace={enlaceLibre} texto={textoLibre} />
          ))}
        </ul>
      )}
      <Participaron
        participaron={participaron}
        plegable={participaronPlegable}
        titulo={tituloParticiparon}
        nivel={nivelParticiparon}
      />
    </div>
  );
}

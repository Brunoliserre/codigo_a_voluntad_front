import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../Button/Button.jsx';
import Icon from '../Icon/Icon.jsx';
import { fechaCorta } from '../../lib/formato.js';
import styles from './MessageItem.module.css';

const NIVELES = [2, 3, 4];

/**
 * Un mensaje de la bandeja (D29, N-206; patrón List item). Es un <li>: varios MessageItem van dentro de un <ul>.
 *
 * La fila es un botón con aria-expanded que abre y cierra el cuerpo en el lugar (aria-controls apunta a él). El
 * botón va dentro de un encabezado, así la bandeja se recorre por encabezados. Dice quién escribe (el colectivo),
 * sobre qué proyecto y la fecha.
 *
 * Sin leer: fondo suave, punto, asunto en negrita y el texto «Sin leer», que leen los lectores y se ve: el color
 * nunca es la única señal. Leído: normal.
 *
 * Al abrirlo se llama a `onAbrir(mensaje)` (cada vez que se abre, no al cerrar): la pantalla lo marca leído con
 * PATCH y vuelve a pasar el mensaje con `leido: true`. El componente no tiene estado de servidor propio.
 * «Marcar como no leído» (N-207) aparece solo si el mensaje está leído y la pantalla pasa `onMarcarNoLeido`. Mientras
 * la promesa que devuelve está en curso, el botón queda «Marcando como no leído…» (con el foco). Si sale bien, el
 * mensaje se cierra y el foco vuelve a su fila, que ahora dice «Sin leer» (el botón ya no está y el foco no se
 * pierde en el <body>). Si `onMarcarNoLeido` devuelve `false` (o una promesa que termina en `false`), falló: el
 * mensaje queda abierto y el foco sigue en el botón; el aviso del error lo da la pantalla.
 *
 * Props
 * - `mensaje` (obligatorio) el DTO de GET /api/colaboradoras/:id/mensajes (mensajeDTO en src/mocks/serializadores.js):
 *             id, colectivo { nombre } | null, proyecto { id, titulo } | null, perfil { descripcion } | null,
 *             contenido, fecha, leido.
 * - `onAbrir(mensaje)` se llama al abrirlo.
 * - `onMarcarNoLeido(mensaje)` opcional; sin él no hay botón. Puede devolver una promesa; `false` es que falló.
 * - `abiertoInicial` arranca abierto (por defecto no). Después manda la persona.
 * - `nivelTitulo` 2 | 3 (por defecto) | 4: nivel del encabezado que envuelve al botón.
 * - `idFila` opcional: el id del botón de la fila. La pantalla lo deriva del id del mensaje para llevarle el foco
 *   desde afuera (por ejemplo, después de reintentar desde un Banner).
 * - `className` y el resto de las props van al <li>.
 */
export default function MessageItem({
  mensaje,
  onAbrir,
  onMarcarNoLeido,
  abiertoInicial = false,
  nivelTitulo = 3,
  idFila,
  className,
  ...rest
}) {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const [marcandoNoLeido, setMarcandoNoLeido] = useState(false);
  const filaRef = useRef(null);
  const idCuerpo = `${useId()}-cuerpo`;
  const Titulo = `h${NIVELES.includes(nivelTitulo) ? nivelTitulo : 3}`;
  const sinLeer = !mensaje.leido;
  const remitente = mensaje.colectivo?.nombre ?? 'Un colectivo que ya no está en la plataforma';
  const asunto = mensaje.proyecto?.titulo ?? 'Un proyecto que ya no existe';

  function alternar() {
    const abrir = !abierto;
    setAbierto(abrir);
    if (abrir) onAbrir?.(mensaje);
  }

  async function marcarNoLeido() {
    if (marcandoNoLeido) return;
    setMarcandoNoLeido(true);
    let resultado;
    try {
      resultado = await onMarcarNoLeido(mensaje);
    } catch {
      resultado = false;
    } finally {
      setMarcandoNoLeido(false);
    }
    if (resultado === false) return;
    setAbierto(false);
    filaRef.current?.focus();
  }

  const clases = [styles.mensaje, sinLeer ? styles.sinLeer : styles.leido, className]
    .filter(Boolean)
    .join(' ');

  return (
    <li {...rest} className={clases} data-leido={sinLeer ? 'false' : 'true'}>
      <Titulo className={styles.titulo}>
        <button
          ref={filaRef}
          id={idFila}
          type="button"
          className={styles.fila}
          aria-expanded={abierto}
          aria-controls={idCuerpo}
          onClick={alternar}
        >
          <span className={styles.de}>
            <span className="visually-hidden">De:</span> {remitente}
          </span>{' '}
          <span className={styles.asunto}>
            <span className="visually-hidden">Sobre el proyecto:</span> {asunto}
          </span>{' '}
          <span className={styles.lado}>
            {sinLeer ? (
              <span className={styles.marca}>
                <span className={styles.punto} aria-hidden="true" />
                Sin leer
              </span>
            ) : null}{' '}
            <time dateTime={mensaje.fecha} className={styles.cuando}>
              {fechaCorta(mensaje.fecha)}
            </time>
          </span>
          <Icon nombre="abajo" className={styles.flecha} />
        </button>
      </Titulo>
      <div id={idCuerpo} className={styles.cuerpo} hidden={!abierto}>
        {mensaje.perfil?.descripcion ? (
          <p className={styles.perfil}>Perfil: {mensaje.perfil.descripcion}</p>
        ) : null}
        <p className={styles.contenido}>{mensaje.contenido}</p>
        <div className={styles.acciones}>
          {mensaje.proyecto ? (
            <Button
              as={Link}
              to={`/proyectos/${mensaje.proyecto.id}`}
              variante="sutil"
              tamano="chico"
            >
              Ver el proyecto<span className="visually-hidden">: {mensaje.proyecto.titulo}</span>
            </Button>
          ) : null}
          {!sinLeer && onMarcarNoLeido ? (
            <Button
              variante="contorno"
              tamano="chico"
              cargando={marcandoNoLeido}
              textoCargando="Marcando como no leído…"
              onClick={marcarNoLeido}
            >
              Marcar como no leído<span className="visually-hidden">: {asunto}</span>
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  );
}

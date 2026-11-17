import styles from './Icon.module.css';
import { ICONOS } from './iconos.jsx';

/**
 * Ícono del sprite propio de la maqueta (D21). Se dibuja en línea (un <svg> por uso, sin sprite oculto que montar)
 * y toma el color y el tamaño del texto que lo rodea: currentColor y 1,2 em.
 *
 * Props
 * - `nombre`  (obligatorio) uno de: abajo, actividad, arriba, check, codigo, desplegar, explorar, ingresar, lista,
 *             luna, mapa, mensajes, menu, persona, personas, pin, proyectos, sitio, sol, sumarse. Los ve
 *             /catalogo/icon con su nombre.
 *             «abajo» y «arriba» son flechas con asta (ir hacia abajo o hacia arriba); «desplegar» es el chevrón
 *             de un control que abre una lista o un panel; «menu» es la hamburguesa de tres líneas.
 *             Un nombre que no existe no dibuja nada y, en desarrollo, avisa por consola.
 * - `titulo`  texto que lee el lector de pantalla. Sin `titulo` el ícono es decorativo (aria-hidden): es lo
 *             correcto cuando al lado hay un texto («Ver mapa»). Con `titulo` pasa a role="img" con ese nombre:
 *             usalo solo si el ícono es lo único que dice algo.
 * - `tamano`  'texto' (por defecto: 1,2 em, al lado de un texto) o 'nav' (el de la barra de navegación).
 * - `className` y el resto de las props van al <svg>.
 *
 * Ejemplos
 *   <Icon nombre="pin" /> Villa Lugano
 *   <Icon nombre="mensajes" titulo="Mensajes" />
 */
export default function Icon({ nombre, titulo, tamano = 'texto', className, ...rest }) {
  const icono = Object.hasOwn(ICONOS, nombre) ? ICONOS[nombre] : undefined;

  if (!icono) {
    if (import.meta.env.DEV) {
      console.warn(
        `Icon: no existe el ícono «${nombre}». Los nombres válidos son: ${Object.keys(ICONOS).join(', ')}.`
      );
    }
    return null;
  }

  const clases = [
    styles.icono,
    tamano === 'nav' && styles.nav,
    icono.trazo && styles.trazo,
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const accesibilidad = titulo ? { role: 'img', 'aria-label': titulo } : { 'aria-hidden': 'true' };

  return (
    <svg
      viewBox="0 0 24 24"
      focusable="false"
      {...accesibilidad}
      {...rest}
      className={clases}
      data-icono={nombre}
    >
      {icono.dibujo}
    </svg>
  );
}

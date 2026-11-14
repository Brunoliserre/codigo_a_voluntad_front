import { Link, useLocation } from 'react-router-dom';
import Icon from '../components/Icon/Icon.jsx';
import useSesion from '../sesion/useSesion.js';
import AccountMenu from './AccountMenu.jsx';
import { ariaCurrent, destinosDe } from './destinos.js';
import { Insignia, SinLeerOculto } from './Piezas.jsx';
import styles from './MobileNav.module.css';

/**
 * Barra inferior con sesión en el celular (decisión 22, N-002). Hasta 48em; desde ahí la oculta el CSS y los mismos
 * destinos van en la cabecera.
 *
 * - Persona colaboradora: Explorar, Mi actividad, Mensajes (con contador) y Cuenta.
 * - Colectivo: Mis proyectos, Personas y Cuenta. Sin Mensajes hasta que exista el endpoint de enviados (extra P2).
 * - Enlaces reales con aria-current: 'page' en la página del destino y 'true' dentro de su sección (por ejemplo,
 *   Mis colaboraciones dentro de Mi actividad). La señal no es solo el color: hay píldora detrás del ícono y negrita.
 * - «Cuenta» abre el AccountMenu hacia arriba.
 * - El contador de no leídos es un número y un texto oculto («Mensajes, 3 sin leer»).
 *
 * Sin sesión no dibuja nada. El Layout reserva el aire para que la barra no tape el foco (scroll-padding-bottom) ni
 * el final del pie, y sube los avisos (Toast) arriba de ella.
 *
 * Props
 * - `sinLeer`    mensajes sin leer de la persona colaboradora. TODO(X-11): hoy no hay endpoint del contador, así que
 *                nadie lo pasa y no se dibuja insignia. Cuando exista, lo pasa el Layout.
 * - `fija`       false la dibuja en su lugar y visible en cualquier ancho, en vez de fija abajo (solo /catalogo).
 * - `rutaActual` reemplaza la ruta del enrutador para marcar el destino actual (solo /catalogo y tests).
 */
export default function MobileNav({ sinLeer, fija = true, rutaActual }) {
  const { usuario } = useSesion();
  const { pathname } = useLocation();
  if (!usuario) return null;

  const ruta = rutaActual ?? pathname;

  return (
    <nav
      aria-label="Principal"
      className={fija ? styles.barra : `${styles.barra} ${styles.muestra}`}
    >
      <ul className={styles.lista}>
        {destinosDe(usuario).map((destino) => (
          <li key={destino.clave}>
            <Link
              to={destino.ruta}
              className={styles.destino}
              aria-current={ariaCurrent(destino, ruta)}
            >
              <span className={styles.icono}>
                <Icon nombre={destino.icono} tamano="nav" />
                {destino.conContador && <Insignia cantidad={sinLeer} flotante />}
              </span>
              <span>{destino.corto}</span>
              {destino.conContador && <SinLeerOculto cantidad={sinLeer} />}
            </Link>
          </li>
        ))}
        <li>
          <AccountMenu
            variante="barra"
            clases={{ disparador: styles.destino, icono: styles.icono }}
          />
        </li>
      </ul>
    </nav>
  );
}

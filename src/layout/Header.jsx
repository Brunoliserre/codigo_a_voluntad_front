import { Link, useLocation } from 'react-router-dom';
import Button from '../components/Button/Button.jsx';
import useSesion from '../sesion/useSesion.js';
import InterruptorDeTema from '../tema/InterruptorDeTema.jsx';
import AccountMenu from './AccountMenu.jsx';
import { ariaCurrent, destinosDe, destinosSinSesion } from './destinos.js';
import { Insignia, SinLeerOculto } from './Piezas.jsx';
import styles from './Header.module.css';

/** Logo de la maqueta: llaves de código y un punto. Decorativo: el enlace dice «Código a Voluntad». */
function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={styles.logo}>
      <path
        className={styles.logoTrazo}
        d="M11 10l-5 6 5 6M21 10l5 6-5 6M18 8l-4 16"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className={styles.logoPunto} cx="27" cy="5" r="3" />
    </svg>
  );
}

/**
 * Un destino de la navegación de la cabecera, con aria-current y, si corresponde, el contador. El `principal`
 * (Crear cuenta, sin sesión) va como botón principal en vez de enlace.
 */
function Destino({ destino, ruta, sinLeer }) {
  if (destino.principal) {
    return (
      <li>
        <Button
          as={Link}
          to={destino.ruta}
          variante="principal"
          tamano="chico"
          aria-current={ariaCurrent(destino, ruta)}
        >
          {destino.texto}
        </Button>
      </li>
    );
  }
  return (
    <li>
      <Link to={destino.ruta} className={styles.enlace} aria-current={ariaCurrent(destino, ruta)}>
        <span>{destino.texto}</span>
        {destino.conContador && <Insignia cantidad={sinLeer} />}
        {destino.conContador && <SinLeerOculto cantidad={sinLeer} />}
      </Link>
    </li>
  );
}

/**
 * Cabecera del sitio. La marca lleva a la portada.
 *
 * - **En el celular** (decisiones 22 y 61), con y sin sesión: la marca y el interruptor de tema, en una fila desde
 *   320 px. Los destinos (y, con sesión, la cuenta) están en la barra inferior (MobileNav).
 * - **Sin sesión, desde 48em** (decisión 61, mapa del sitio regla 1): el interruptor y, después, Explorar proyectos,
 *   Ingresar y el botón «Crear cuenta».
 * - **Con sesión, desde 48em** (decisión 22): los destinos del rol y, al final, el interruptor y el AccountMenu (la
 *   cuenta se ve siempre, también en la portada y en las páginas de error). Entre 48em y 64em la pastilla es la
 *   compacta y la fila se aprieta un poco, así entra en una fila desde ~853 px como antes del interruptor; si no
 *   entra, el interruptor y la cuenta bajan juntos alineados a la derecha.
 * - **Interruptor de tema** (N-401, decisión 60): siempre a la vista, con y sin sesión.
 *
 * Lee la sesión con useSesion(). Va dentro de un Router.
 *
 * Props
 * - `sinLeer`    mensajes sin leer de la persona colaboradora, para el contador de «Mensajes». TODO(X-11): hoy no
 *                lo pasa nadie.
 * - `rutaActual` reemplaza la ruta del enrutador para marcar el destino actual (solo /catalogo y tests).
 */
export default function Header({ sinLeer, rutaActual }) {
  const { usuario } = useSesion();
  const { pathname } = useLocation();
  const ruta = rutaActual ?? pathname;

  return (
    <header className={styles.cabecera}>
      <div
        className={['contenedor', styles.fila, usuario && styles.conSesion]
          .filter(Boolean)
          .join(' ')}
      >
        <Link to="/" className={styles.marca} aria-label="Código a Voluntad, inicio">
          <Logo />
          <span>Código a Voluntad</span>
        </Link>

        {usuario ? (
          <>
            <nav aria-label="Principal" className={styles.soloEscritorio}>
              <ul className={styles.lista}>
                {destinosDe(usuario).map((destino) => (
                  <Destino key={destino.clave} destino={destino} ruta={ruta} sinLeer={sinLeer} />
                ))}
              </ul>
            </nav>
            <div className={styles.extremo}>
              <InterruptorDeTema compactoHasta="tableta" />
              <div className={styles.soloEscritorio}>
                <AccountMenu />
              </div>
            </div>
          </>
        ) : (
          <>
            <InterruptorDeTema />
            <nav aria-label="Principal" className={styles.soloEscritorio}>
              <ul className={styles.lista}>
                {destinosSinSesion().map((destino) => (
                  <Destino key={destino.clave} destino={destino} ruta={ruta} />
                ))}
              </ul>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}

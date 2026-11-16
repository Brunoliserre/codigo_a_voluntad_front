import { useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button from '../components/Button/Button.jsx';
import Icon from '../components/Icon/Icon.jsx';
import useSesion from '../sesion/useSesion.js';
import InterruptorDeTema from '../tema/InterruptorDeTema.jsx';
import AccountMenu from './AccountMenu.jsx';
import { ariaCurrent, destinosDe } from './destinos.js';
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

/** Un enlace de la navegación de la cabecera, con aria-current y, si corresponde, el contador. */
function Destino({ destino, ruta, sinLeer, alElegir }) {
  return (
    <li>
      <Link
        to={destino.ruta}
        className={styles.enlace}
        aria-current={ariaCurrent(destino, ruta)}
        onClick={alElegir}
      >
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
 * - **Sin sesión** (decisión 7, mapa del sitio regla 1): una línea con la marca y un botón «Menú» que abre
 *   Explorar proyectos, Ingresar y Crear cuenta. Desde 48em el menú queda siempre a la vista y el botón no está.
 *   El menú se cierra con Esc (el foco vuelve al botón), al elegir un destino o al cambiar de página. Si el
 *   destino elegido es la página actual, el foco vuelve al botón.
 * - **Con sesión** (decisión 22): desde 48em, los destinos del rol y el AccountMenu (la cuenta se ve siempre,
 *   también en la portada y en las páginas de error). En el celular quedan la marca y el interruptor de tema: los
 *   destinos y la cuenta están en la barra inferior (MobileNav).
 * - **Interruptor de tema** (N-401, decisión 60): siempre a la vista, con y sin sesión. Sin sesión va entre la marca y
 *   «Menú» (desde 48em, antes de los enlaces). En el celular «Menú» es solo el ícono de tres líneas, sin círculo ni
 *   fondo, en un área de toque de 44×44 (el texto sigue siendo su nombre accesible), para que marca, interruptor y menú
 *   entren en una fila desde 360 px; a 320 la fila se parte y el menú baja a la derecha. Con sesión, el interruptor y la
 *   cuenta van juntos al final: entre 48em y 64em la pastilla es la compacta y la fila se aprieta un poco, así entra en
 *   una fila desde ~853 px como antes del interruptor; si no entra, los dos bajan juntos alineados a la derecha.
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
  const idMenu = useId();
  const botonRef = useRef(null);
  // El menú está abierto en una ruta: al cambiar de página se cierra solo, sin un efecto.
  const [abiertoEn, setAbiertoEn] = useState(null);
  const abierto = abiertoEn === ruta;

  function alTeclear(evento) {
    if (evento.key !== 'Escape' || !abierto) return;
    evento.stopPropagation();
    setAbiertoEn(null);
    botonRef.current?.focus();
  }

  // Al elegir un destino el menú se cierra. Si es la página donde ya se está, no hay navegación y el Layout no
  // mueve el foco: el enlace elegido deja de verse y el foco quedaría en el <body>. Vuelve al botón «Menú».
  function alElegir(destino) {
    setAbiertoEn(null);
    if (destino === ruta) botonRef.current?.focus();
  }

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
            <div className={styles.menu} onKeyDown={alTeclear}>
              <Button
                ref={botonRef}
                variante="plano"
                tamano="chico"
                soloIcono
                className={styles.botonMenu}
                aria-expanded={abierto}
                aria-controls={idMenu}
                icono={<Icon nombre="menu" />}
                onClick={() => setAbiertoEn(abierto ? null : ruta)}
              >
                Menú
              </Button>
              <nav
                id={idMenu}
                aria-label="Principal"
                className={styles.panel}
                data-abierto={abierto || undefined}
              >
                <ul className={styles.lista}>
                  {destinosDe(null).map((destino) => (
                    <Destino
                      key={destino.clave}
                      destino={destino}
                      ruta={ruta}
                      alElegir={() => alElegir(destino.ruta)}
                    />
                  ))}
                  <li>
                    <Link
                      to="/ingresar"
                      className={styles.enlace}
                      aria-current={ariaCurrent({ ruta: '/ingresar' }, ruta)}
                      onClick={() => alElegir('/ingresar')}
                    >
                      Ingresar
                    </Link>
                  </li>
                  <li>
                    <Button
                      as={Link}
                      to="/registro"
                      variante="principal"
                      tamano="chico"
                      aria-current={ariaCurrent({ ruta: '/registro', seccion: '/registro' }, ruta)}
                      onClick={() => alElegir('/registro')}
                    >
                      Crear cuenta
                    </Button>
                  </li>
                </ul>
              </nav>
            </div>
          </>
        )}
      </div>
    </header>
  );
}

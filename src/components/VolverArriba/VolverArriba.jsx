import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon/Icon.jsx';
import styles from './VolverArriba.module.css';

/** Cuánto hay que bajar para que aparezca: dos altos de pantalla (rootMargin del IntersectionObserver). */
export const UMBRAL = '200%';

function prefiereSinMovimiento() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function enfocar(destino) {
  const objetivo = document.getElementById(destino);
  if (!objetivo) return;
  if (!objetivo.hasAttribute('tabindex')) objetivo.setAttribute('tabindex', '-1');
  objetivo.focus({ preventScroll: true });
}

/**
 * Botón flotante «Volver arriba» (pedido de Nico, paso 4): aparece abajo a la derecha cuando la persona bajó más de
 * dos altos de pantalla y se va al volver arriba. Lo monta una sola vez el Layout.
 *
 * - Umbral: dos altos de pantalla. A esa altura la cabecera y el comienzo de la página quedaron a más de un par de
 *   deslizamientos, y en una página corta (que se recorre con menos de dos pantallas de desplazamiento) no aparece
 *   nunca. No escucha el scroll: un IntersectionObserver mira un centinela de 1 px pegado al comienzo del documento
 *   con el margen de arriba del área visible agrandado en dos pantallas (rootMargin). Mientras el centinela entra en
 *   ese margen, el botón no se muestra.
 * - Al tocarlo lleva la vista arriba (desplazamiento suave, instantáneo con «reducir movimiento») y el foco al
 *   destino del enlace de salto (<main id="contenido">), sin desplazar: con teclado, el foco no queda abajo. Arriba
 *   de todo el <main> está debajo de la cabecera, no detrás.
 * - Oculto no recibe el foco: `inert`, fuera del orden de tabulación y `visibility: hidden` (con la transición de
 *   salida). Si se oculta mientras tiene el foco (la persona sube con las flechas), el foco pasa al destino.
 *   Límite conocido: si lo oculta el CSS (aparece un aviso en el celular o una barra pegada abajo) con el foco
 *   encima, el foco cae al <body>. Las barras pegadas llegan al cambiar de página, cuando el foco ya pasó al <h1>;
 *   un aviso con el foco justo en este botón es raro (C4).
 * - Se corre arriba de la barra inferior del celular (--reserva-nav-inferior) y no se muestra mientras hay un aviso
 *   (Toast) en el celular ni en las pantallas con una barra de acciones pegada abajo (ver el CSS Module).
 *
 * Props
 * - `destino`  id del elemento que recibe el foco (por defecto 'contenido', el <main> del Layout).
 * - `muestra`  para /catalogo: se dibuja en su lugar, siempre visible, sin centinela.
 */
export default function VolverArriba({ destino = 'contenido', muestra = false }) {
  const [visible, setVisible] = useState(muestra);
  const [centinela, setCentinela] = useState(null);
  const botonRef = useRef(null);

  useEffect(() => {
    if (muestra || !centinela || typeof IntersectionObserver === 'undefined') return undefined;
    const observador = new IntersectionObserver(
      ([entrada]) => {
        const bajo = !entrada.isIntersecting;
        if (!bajo && botonRef.current?.contains(document.activeElement)) enfocar(destino);
        setVisible(bajo);
      },
      { rootMargin: `${UMBRAL} 0px 0px 0px` }
    );
    observador.observe(centinela);
    return () => observador.disconnect();
  }, [centinela, destino, muestra]);

  function alTocar() {
    window.scrollTo({ top: 0, behavior: prefiereSinMovimiento() ? 'auto' : 'smooth' });
    enfocar(destino);
  }

  const oculto = !visible;

  return (
    <>
      {!muestra &&
        createPortal(
          <div ref={setCentinela} className={styles.centinela} aria-hidden="true" />,
          document.body
        )}
      <button
        ref={botonRef}
        type="button"
        className={`${styles.boton} ${visible ? styles.visible : ''}`}
        data-muestra={muestra || undefined}
        tabIndex={oculto ? -1 : undefined}
        inert={oculto}
        onClick={alTocar}
      >
        <Icon nombre="arriba" className={styles.icono} />
        <span className="visually-hidden">Volver arriba</span>
      </button>
    </>
  );
}

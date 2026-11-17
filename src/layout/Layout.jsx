import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { useMensajesNoLeidos } from '../api/mensajes.js';
import ToastProvider from '../components/Toast/ToastProvider.jsx';
import VolverArriba from '../components/VolverArriba/VolverArriba.jsx';
import useSesion from '../sesion/useSesion.js';
import Footer from './Footer.jsx';
import Header from './Header.jsx';
import MobileNav from './MobileNav.jsx';
import SkipLink from './SkipLink.jsx';
import styles from './Layout.module.css';

/**
 * Lleva el foco a la página nueva al cambiar de ruta: al <h1> si la página tiene uno (se lee el título) o, si no,
 * al <main>. No lo mueve al cargar la primera página ni cuando solo cambia el hash (pestañas de SectionNav).
 * También lo lleva ahí cuando se cierra la sesión sin cambiar de ruta («Salir» estando en la portada): el
 * disparador del menú de cuenta, que tenía el foco, desaparece y el foco quedaría en el <body>.
 *
 * Busca el <h1> en el momento del commit. Por eso, para Tomás y Bruno: el <h1> se dibuja también mientras la
 * pantalla carga (el Skeleton va debajo del título, no en su lugar), y para cargar una página perezosa se usa
 * `lazy` en la ruta (src/rutas.jsx), no React.lazy con Suspense: con Suspense el <h1> todavía no está y el foco
 * cae en el <main>.
 */
function useFocoAlNavegar(contenidoRef, conSesion) {
  const { pathname } = useLocation();
  const anterior = useRef({ pathname, conSesion });

  useEffect(() => {
    const previo = anterior.current;
    anterior.current = { pathname, conSesion };
    const cambioDeRuta = previo.pathname !== pathname;
    const cerroSesion = previo.conSesion && !conSesion;
    if (!cambioDeRuta && !cerroSesion) return;
    const contenido = contenidoRef.current;
    if (!contenido) return;
    const titulo = contenido.querySelector('h1');
    const destino = titulo ?? contenido;
    if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
    destino.focus({ preventScroll: true });
  }, [pathname, conSesion, contenidoRef]);
}

/**
 * Publica el alto de la cabecera flotante en --cabecera-alto, en <html>, y lo sigue con un ResizeObserver: la fila
 * se parte en dos con sesión entre 48em y ~853 px o con el texto agrandado, y lo que se pega debajo (y el
 * scroll-padding-top) necesita el alto real. Sin ResizeObserver (jsdom) queda el valor de una fila de tokens.css.
 */
function useAltoCabecera(cabeceraRef, activo) {
  useLayoutEffect(() => {
    const cabecera = cabeceraRef.current;
    if (!activo || !cabecera || typeof ResizeObserver === 'undefined') return undefined;
    const raiz = document.documentElement;
    const publicar = () => {
      raiz.style.setProperty('--cabecera-alto', `${cabecera.getBoundingClientRect().height}px`);
    };
    publicar();
    const observador = new ResizeObserver(publicar);
    observador.observe(cabecera);
    return () => {
      observador.disconnect();
      raiz.style.removeProperty('--cabecera-alto');
    };
  }, [cabeceraRef, activo]);
}

/**
 * Marco de todas las páginas (N-106): enlace de salto, cabecera, contenido, pie y la barra inferior del celular, con
 * y sin sesión (decisión 61). Monta el ToastProvider (los avisos suben arriba de la barra). Va como `element` del
 * grupo de rutas en src/rutas.jsx y dibuja la página en el <Outlet />.
 *
 * - Lee la sesión con useSesion(): sin sesión, la barra lleva Explorar, Ingresar y Crear cuenta; con sesión, los
 *   destinos del rol y la cuenta, que se ve siempre.
 * - La cabecera flota (queda pegada arriba) fuera de /catalogo, salvo con alto chico o texto grande: publica su alto
 *   (useAltoCabecera) y la reserva --reserva-cabecera, que usan el scroll-padding-top de <html> y lo que se pega
 *   debajo de ella.
 * - En el celular reserva el alto de la barra: scroll-padding-bottom en <html> (el foco no queda tapado al tabular),
 *   aire al final del pie y la variable --reserva-nav-inferior, para que lo que se pega abajo (la barra
 *   Atrás/Siguiente del Stepper) quede arriba de ella.
 * - En páginas cortas el pie baja hasta el borde de abajo: el marco mide como mínimo el alto de la pantalla y el
 *   contenido crece para llenarlo (Layout.module.css). En páginas largas el pie va al final, en el flujo.
 * - Al navegar, el foco va al <h1> de la página nueva (o al <main>) y ScrollRestoration lleva la vista arriba o
 *   al ancla del hash. El <h1> tiene que estar en el primer dibujo de la página, también mientras carga (ver
 *   useFocoAlNavegar). Cada página pone su título de pestaña con useTituloDocumento (src/layout/useTituloDocumento.js).
 *
 * Props
 * - `children` reemplaza al <Outlet /> (para /catalogo y tests).
 * - `sinLeer`  fija el contador de Mensajes (solo /catalogo y tests). Sin la prop, el Layout lo pide él mismo con
 *              useMensajesNoLeidos() (GET /colaboradoras/:id/mensajes/no-leidos, X-11), solo si la sesión es de una
 *              persona colaboradora: un colectivo y la administración no tienen bandeja, así que ni se pide. Se
 *              actualiza solo cuando la bandeja marca un mensaje leído o no leído (useMarcarLeido invalida la misma
 *              clave). Mientras carga, con 0 o si el primer pedido falla no hay insignia (si falla uno posterior queda el último dato): el contador es una ayuda y
 *              la bandeja tiene su propio aviso de error.
 * - `muestra`  para /catalogo: el contenido va en un <div> (la vista del catálogo ya tiene su <main>), la barra
 *              inferior queda en su lugar y no se monta otro ToastProvider ni ScrollRestoration.
 * - `rutaActual` reemplaza la ruta del enrutador para marcar el destino actual (solo /catalogo).
 */
export default function Layout({ children, sinLeer, muestra = false, rutaActual }) {
  const { usuario } = useSesion();
  const contador = useMensajesNoLeidos({ enabled: sinLeer === undefined });
  const cantidadSinLeer = sinLeer ?? contador.data;
  const contenidoRef = useRef(null);
  const cabeceraRef = useRef(null);
  const idMuestra = useId();
  useFocoAlNavegar(contenidoRef, Boolean(usuario));
  useAltoCabecera(cabeceraRef, !muestra);

  const conBarra = !muestra;
  const idContenido = muestra ? `contenido-${idMuestra}` : 'contenido';
  const Contenido = muestra ? 'div' : 'main';

  const marco = (
    <div
      className={`${styles.marco} ${conBarra ? styles.conBarra : ''}`}
      data-muestra={muestra || undefined}
    >
      <SkipLink destino={idContenido} muestra={muestra} />
      <Header ref={cabeceraRef} sinLeer={cantidadSinLeer} rutaActual={rutaActual} fija={!muestra} />
      <Contenido
        id={idContenido}
        ref={contenidoRef}
        tabIndex={-1}
        className={`contenedor ${styles.contenido}`}
      >
        {children ?? <Outlet />}
      </Contenido>
      <Footer conBarraInferior={conBarra} />
      <MobileNav sinLeer={cantidadSinLeer} fija={!muestra} rutaActual={rutaActual} />
      {!muestra && <VolverArriba destino={idContenido} />}
    </div>
  );

  if (muestra) return marco;

  return (
    <ToastProvider sobreBarraInferior={conBarra}>
      <ScrollRestoration />
      {marco}
    </ToastProvider>
  );
}

import { StrictMode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import ProveedorDeConsultas from '../api/ProveedorDeConsultas.jsx';
import Button from '../components/Button/Button.jsx';
import ToastProvider from '../components/Toast/ToastProvider.jsx';
import { entrarComo, salir as salirDeLosMocks } from '../mocks/sesion.js';
import SesionProvider from '../sesion/SesionProvider.jsx';
import { ContextoDeMuestra, NIVELES_DE_LA_VISTA } from './enMuestra.js';
import { clienteDeMuestra } from './estadosDeConsulta.js';
import { registrarHandlers } from './mocksDeMuestra.js';
import styles from './MuestraDePantalla.module.css';

/**
 * Una pantalla real dentro de una variante de /catalogo, aislada de las demás variantes y del catálogo (N-108).
 * Es la pieza común de las vistas de estados de las pantallas: reemplaza los arreglos de cada carpeta (VistaAislada,
 * los QueryClient precargados a mano, los `worker.use` con `Escenario` y las props `muestra`).
 *
 * @example Explorar, con la lista precargada sin red y con sesión
 *   import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
 *   import { errorDeMuestra, ponerDatos, ponerError } from '../../catalogo/estadosDeConsulta.js';
 *
 *   render: () => (
 *     <MuestraDePantalla
 *       ruta="/proyectos?q=huerta&pagina=2"
 *       usuario={sesionColaboradora}
 *       preparar={(client) => {
 *         ponerDatos(client, claves.proyectos.listado(consulta), sobre);
 *         ponerError(client, claves.catalogos.habilidades(), errorDeMuestra.red());
 *       }}
 *     >
 *       <ExploreProjects />
 *     </MuestraDePantalla>
 *   ),
 *
 * @example Una acción que necesita la red (MSW), con handlers solo de esta variante y la sesión simulada
 *   <MuestraDePantalla
 *     ruta={`/proyectos/${id}/postular/${perfilId}`}
 *     patron="/proyectos/:id/postular/:perfilId"
 *     usuario={sesionColaboradora}
 *     sesionMock="colaboradora"
 *     handlers={[escenarios.errorDeRed(`/api/proyectos/${idPropio}`)]}
 *   >
 *     <ConfirmApplicationPage />
 *   </MuestraDePantalla>
 *
 * Qué da a cada variante
 * 1. ROUTER PROPIO. Un MemoryRouter que arranca en `ruta`: la pantalla lee y cambia ?query, el hash y los
 *    parámetros (con `patron`) sin tocar la URL del catálogo ni la de otra variante. Un enlace a otra pantalla no
 *    sale del catálogo: muestra un aviso con «Volver a la muestra».
 *    React Router no deja abrir un router dentro de otro, y la única forma de esquivarlo en el mismo árbol de React
 *    son sus contextos UNSAFE_ (internos, cambian sin aviso). Por eso la muestra se dibuja en una RAÍZ DE REACT
 *    APARTE (createRoot sobre un nodo propio), que no hereda ningún contexto del catálogo: ni el router, ni la caché,
 *    ni la sesión. El nodo está dentro de la variante, así que el DOM, los estilos, el foco y Testing Library la ven
 *    como cualquier otro contenido.
 * 2. CACHÉ PROPIA. Un QueryClient por variante (estadosDeConsulta.js: sin reintentos ni vencimiento). `preparar`
 *    la precarga SIN RED con `ponerDatos`, `ponerError` (con un `errorDeMuestra`) o `ponerCargando`. Lo que no se
 *    precargó sale a MSW, salvo con `red={false}`.
 * 3. SESIÓN. `usuario` es la del front (lo que lee useSesion, la forma de GET /api/auth/yo); por defecto, sin sesión.
 *    `sesionMock` es la de MSW (`entrarComo`): para las pantallas que piden datos privados a la red.
 * 4. HANDLERS DE LA VARIANTE. `handlers` se dan de alta al montarse y de baja al desmontarse (mocksDeMuestra.js), sin
 *    `resetHandlers`. La pantalla se dibuja recién cuando están, así el primer pedido ya los usa.
 * 5. ENCABEZADOS. La vista ya pone el <h1> y un <h2> por variante: adentro de la muestra, una pantalla que usa
 *    <Encabezado nivel={1}> o `useNivelDeTitulo(1)` dibuja un <h3>, y `useEnMuestra()` le dice que no ponga el
 *    título de la pestaña ni mueva el foco al montarse (convención completa en enMuestra.js). Sin props.
 * 6. AVISOS. Un ToastProvider propio, como el que pone el Layout en la app (`conAvisos={false}` para no ponerlo).
 *
 * Lo que sigue siendo global en /catalogo: los handlers de dos variantes para la MISMA ruta (gana la última montada)
 * y la sesión simulada de MSW (la última que se puso). Para eso: ids propios por variante, o la caché precargada.
 *
 * Anda igual en Vitest: los handlers van al server de src/mocks/server.js y no se importa msw/browser.
 *
 * Props
 * - `ruta`       obligatoria. La URL con la que arranca la pantalla: '/proyectos?estado=ACTIVO#equipo'.
 * - `patron`     el `path` de la ruta, para useParams: '/proyectos/:id'. Por defecto, el camino de `ruta` (sin query).
 * - `preparar`   `(client) => void`: precarga la caché de la variante. Se llama una vez, antes del primer dibujo.
 * - `red`        si es `false`, las consultas que no se precargaron no salen nunca. Por defecto `true`.
 * - `usuario`    sesión del front, o `null` (por defecto).
 * - `salir`      qué hace «Salir» del menú de cuenta, si la pantalla lo dibuja.
 * - `sesionMock` sesión de MSW al montarse: una clave o un usuario de `entrarComo`, o `null` para cerrarla. Sin la
 *                prop no se toca.
 * - `handlers`   handlers de MSW solo de esta variante.
 * - `conAvisos`  pone un ToastProvider. Por defecto `true`.
 * - `children`   la pantalla, tal como va en la app.
 */
export default function MuestraDePantalla({
  ruta,
  patron,
  preparar,
  red = true,
  usuario = null,
  salir,
  sesionMock,
  handlers,
  conAvisos = true,
  children,
}) {
  const [client] = useState(() => {
    const nuevo = clienteDeMuestra({ red });
    preparar?.(nuevo);
    return nuevo;
  });
  const listo = useMocksDeLaMuestra(handlers, sesionMock);
  const camino = patron ?? new URL(ruta, 'http://muestra').pathname;

  const pantalla = conAvisos ? <ToastProvider>{children}</ToastProvider> : children;

  return (
    <RaizAparte>
      <ContextoDeMuestra.Provider value={VALOR_DE_MUESTRA}>
        <MemoryRouter initialEntries={[ruta]}>
          <ProveedorDeConsultas client={client}>
            <SesionProvider usuario={usuario} salir={salir}>
              {listo ? (
                <Routes>
                  <Route path={camino} element={pantalla} />
                  <Route path="*" element={<FueraDeLaMuestra ruta={ruta} />} />
                </Routes>
              ) : (
                <p className={styles.preparando} role="status">
                  Preparando la muestra…
                </p>
              )}
            </SesionProvider>
          </ProveedorDeConsultas>
        </MemoryRouter>
      </ContextoDeMuestra.Provider>
    </RaizAparte>
  );
}

const VALOR_DE_MUESTRA = Object.freeze({ enMuestra: true, desplazamiento: NIVELES_DE_LA_VISTA });

/** Un enlace de la pantalla llevó a otra ruta: no se sale del catálogo. */
function FueraDeLaMuestra({ ruta }) {
  const { pathname } = useLocation();
  return (
    <div className={styles.fuera}>
      <p>
        En la app, este enlace abre otra pantalla (<code>{pathname}</code>). En la muestra no se
        abre.
      </p>
      <Button as={Link} to={ruta} variante="sutil" tamano="chico">
        Volver a la muestra
      </Button>
    </div>
  );
}

/**
 * Pone la sesión simulada y da de alta los handlers de la variante (una vez, al montarse). Devuelve `true` cuando la
 * pantalla ya se puede dibujar.
 */
function useMocksDeLaMuestra(handlers, sesionMock) {
  // Los de la primera vez: una variante no cambia sus handlers mientras está montada
  const [propios] = useState(() => (handlers?.length ? handlers : null));
  const [listo, setListo] = useState(!propios);

  // Una vez y antes del primer dibujo, para que el primer pedido ya salga con esa sesión
  useState(() => {
    if (sesionMock === null) salirDeLosMocks();
    else if (sesionMock !== undefined) entrarComo(sesionMock);
  });

  useEffect(() => {
    if (!propios) return undefined;
    let vigente = true;
    let quitar = null;
    registrarHandlers(propios).then((baja) => {
      if (vigente) {
        quitar = baja;
        setListo(true);
      } else baja();
    });
    return () => {
      vigente = false;
      quitar?.();
    };
  }, [propios]);

  return listo;
}

// En el navegador, la muestra va en StrictMode como la app (src/main.jsx); en Vitest no, como los demás tests.
const ConModoEstricto = import.meta.env.MODE === 'test' ? ({ children }) => children : StrictMode;

/**
 * Dibuja `children` en otra raíz de React, sobre un nodo que vive dentro de este componente. Cada montaje crea su
 * propio nodo (en StrictMode se monta, se desmonta y se vuelve a montar) y la raíz vieja se desmonta después del
 * commit, porque React no deja desmontar una raíz mientras está dibujando otra.
 */
function RaizAparte({ children }) {
  const contenedor = useRef(null);
  const raiz = useRef(null);

  useLayoutEffect(() => {
    const nodo = document.createElement('div');
    contenedor.current.appendChild(nodo);
    const nueva = createRoot(nodo);
    raiz.current = nueva;
    return () => {
      raiz.current = null;
      setTimeout(() => {
        nueva.unmount();
        nodo.remove();
      }, 0);
    };
  }, []);

  useLayoutEffect(() => {
    raiz.current?.render(<ConModoEstricto>{children}</ConModoEstricto>);
  });

  return <div ref={contenedor} className={styles.marco} />;
}

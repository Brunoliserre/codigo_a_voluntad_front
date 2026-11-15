import { useState } from 'react';
import {
  Link,
  MemoryRouter,
  Route,
  Routes,
  UNSAFE_DataRouterContext as DataRouterContext,
  UNSAFE_DataRouterStateContext as DataRouterStateContext,
  UNSAFE_LocationContext as LocationContext,
  UNSAFE_RouteContext as RouteContext,
} from 'react-router-dom';
import Button from '../../components/Button/Button.jsx';
import ProveedorDeConsultas from '../../api/ProveedorDeConsultas.jsx';
import SesionProvider from '../../sesion/SesionProvider.jsx';
import { clienteSinRed } from './estadosDeExplorar.js';

const SIN_RUTA = Object.freeze({ outlet: null, matches: [], isDataRoute: false });

/**
 * Una variante de la vista de estados de Explorar en /catalogo, aislada del resto de la página:
 *
 * - Su propia URL (un MemoryRouter): la pantalla lee y escribe ?filtros sin tocar la dirección del catálogo, así una
 *   variante no cambia lo que ve otra. React Router no deja un router dentro de otro, por eso se vacían los
 *   contextos del router de la app (los UNSAFE_ de react-router-dom) antes de abrir el de memoria.
 * - Su propia caché, precargada con el estado de la variante y sin red (estadosDeExplorar.js): no depende de los
 *   handlers del worker de MSW ni del orden en que se abren las variantes.
 * - Sin sesión, salvo que se pase `usuario`.
 *
 * El enlace de una tarjeta no sale del catálogo: lleva a una nota dentro de la misma muestra.
 *
 * @param {object} props
 * @param {string} props.url La dirección de la pantalla, con su query: '/proyectos?estado=ACTIVO'.
 * @param {(client: import('@tanstack/react-query').QueryClient) => void} props.preparar Precarga la caché.
 * @param {object | null} [props.usuario]
 * @param {import('react').ReactNode} props.children La pantalla.
 */
export default function VistaAislada({ url, preparar, usuario = null, children }) {
  const [client] = useState(() => {
    const nuevo = clienteSinRed();
    preparar(nuevo);
    return nuevo;
  });
  return (
    <DataRouterContext.Provider value={null}>
      <DataRouterStateContext.Provider value={null}>
        <LocationContext.Provider value={null}>
          <RouteContext.Provider value={SIN_RUTA}>
            <MemoryRouter initialEntries={[url]}>
              <ProveedorDeConsultas client={client}>
                <SesionProvider usuario={usuario}>
                  <Routes>
                    <Route path="/proyectos" element={children} />
                    <Route
                      path="*"
                      element={
                        <div>
                          <p>En la app, este enlace abre la página del proyecto.</p>
                          <Button as={Link} to={url} variante="sutil" tamano="chico">
                            Volver a la lista
                          </Button>
                        </div>
                      }
                    />
                  </Routes>
                </SesionProvider>
              </ProveedorDeConsultas>
            </MemoryRouter>
          </RouteContext.Provider>
        </LocationContext.Provider>
      </DataRouterStateContext.Provider>
    </DataRouterContext.Provider>
  );
}

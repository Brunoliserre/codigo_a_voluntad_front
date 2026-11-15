import { render, renderHook } from '@testing-library/react';
import ProveedorDeConsultas from '../api/ProveedorDeConsultas.jsx';
import { crearQueryClientDePrueba } from '../api/queryClient.js';
import SesionProvider from '../sesion/SesionProvider.jsx';

/**
 * Para los tests de integración con MSW de los hooks de src/api y de las pantallas que los usan (N-200). Cada
 * llamada arma un QueryClient nuevo de prueba (sin reintentos, src/api/queryClient.js), así un test no ve la caché
 * de otro, y una sesión del front (`usuario`, la forma de GET /api/auth/yo) para los hooks de la persona.
 *
 * La sesión del front y la de los mocks son dos cosas: `usuario` es lo que lee useSesion() (de dónde sale el
 * `colaboradoraId` de la URL) y `entrarComo(...)` de src/mocks es lo que hace que MSW responda 200 y no 401.
 * Un test con sesión usa las dos, con el mismo usuario:
 *
 * @example Un hook
 *   import { entrarComo } from '../mocks';
 *   const usuario = entrarComo('colaboradora');
 *   const { result, client } = renderHookConQuery(() => useMensajesNoLeidos(), { usuario });
 *   await waitFor(() => expect(result.current.data).toBe(2));
 *
 * @example Una pantalla (con su router)
 *   renderConQuery(<MemoryRouter><Bandeja /></MemoryRouter>, { usuario });
 *   expect(await screen.findByText('…')).toBeInTheDocument();
 */

/** `{ client, wrapper }` para pasarle a render o renderHook de Testing Library. */
export function crearEnvoltorio({ usuario = null, client = crearQueryClientDePrueba() } = {}) {
  function Envoltorio({ children }) {
    return (
      <ProveedorDeConsultas client={client}>
        <SesionProvider usuario={usuario}>{children}</SesionProvider>
      </ProveedorDeConsultas>
    );
  }
  return { client, wrapper: Envoltorio };
}

/** render(ui) con QueryClient de prueba y sesión. Devuelve lo de render más el `client`. */
export function renderConQuery(ui, { usuario, client, ...opciones } = {}) {
  const envoltorio = crearEnvoltorio({ usuario, client });
  return { ...render(ui, { wrapper: envoltorio.wrapper, ...opciones }), client: envoltorio.client };
}

/** renderHook(hook) con QueryClient de prueba y sesión. Devuelve lo de renderHook más el `client`. */
export function renderHookConQuery(hook, { usuario, client, ...opciones } = {}) {
  const envoltorio = crearEnvoltorio({ usuario, client });
  return {
    ...renderHook(hook, { wrapper: envoltorio.wrapper, ...opciones }),
    client: envoltorio.client,
  };
}

export { crearQueryClientDePrueba };

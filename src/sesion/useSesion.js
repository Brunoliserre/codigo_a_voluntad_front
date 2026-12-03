import { useContext } from 'react';
import { SesionContext } from './SesionContext.js';

/**
 * La sesión actual: `{ usuario, cargando, vencida, entrar, registrar, salir }` (forma en SesionContext.js). Fuera de un <SesionProvider>
 * devuelve el valor sin sesión, así un componente suelto (en un test o en /catalogo) no se rompe.
 *
 *   const { usuario } = useSesion();
 *   if (usuario?.rol === Rol.COLECTIVO) …
 */
export default function useSesion() {
  return useContext(SesionContext);
}

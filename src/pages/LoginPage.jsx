import { Navigate, useSearchParams } from 'react-router-dom';
import Skeleton from '../components/Skeleton/Skeleton.jsx';
import { inicioDe } from '../layout/destinos.js';
import useTituloDocumento from '../layout/useTituloDocumento.js';
import destinoSeguro from '../sesion/destinoSeguro.js';
import useSesion from '../sesion/useSesion.js';
import FormularioIngreso from './FormularioIngreso.jsx';

/**
 * Ingresar (ficha docs/ux/flujos/tomas-login-registro.md, N-114 y X-09). Un solo formulario para los tres roles.
 *
 * Con sesión (ya la tenía o acaba de ingresar) va a `?volver=` si es una ruta interna del sitio, o al inicio del
 * rol (D28; ADMIN, /admin). Así no hace falta navegar a mano después de `entrar()`: la página se vuelve a dibujar
 * con el usuario. El formulario y sus estados están en FormularioIngreso.
 */
export default function LoginPage() {
  const { usuario, cargando, entrar } = useSesion();
  const [parametros] = useSearchParams();
  useTituloDocumento('Ingresar');

  if (cargando) return <Skeleton cargando etiqueta="Cargando tu sesión…" forma="lineas" />;

  if (usuario) {
    const destino = destinoSeguro(parametros.get('volver')) ?? inicioDe(usuario.rol);
    return <Navigate to={destino} replace />;
  }

  return <FormularioIngreso entrar={entrar} />;
}

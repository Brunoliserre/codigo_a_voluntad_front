import ErrorPage from '../components/ErrorPage/ErrorPage.jsx';
import { inicioDe } from '../layout/destinos.js';
import useTituloDocumento from '../layout/useTituloDocumento.js';
import useSesion from '../sesion/useSesion.js';

/** No existe (404): la ruta comodín y los parámetros que no corresponden. «Ir al inicio» lleva al inicio del rol. */
export default function NotFoundPage() {
  const { usuario } = useSesion();
  useTituloDocumento('No encontramos esta página');
  return <ErrorPage tipo="no-existe" rutaInicio={inicioDe(usuario?.rol)} />;
}

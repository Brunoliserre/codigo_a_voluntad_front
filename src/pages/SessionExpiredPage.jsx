import { useSearchParams } from 'react-router-dom';
import ErrorPage from '../components/ErrorPage/ErrorPage.jsx';
import useTituloDocumento from '../layout/useTituloDocumento.js';
import destinoSeguro from '../sesion/destinoSeguro.js';
import styles from './PlaceholderPage.module.css';

/**
 * Sesión vencida (D9, N-208), provisoria. Recibe la ruta de origen en `?volver=` y se la pasa a Ingresar solo si es
 * una ruta interna del sitio (destinoSeguro, src/sesion/destinoSeguro.js); si no, se ignora y el enlace va a
 * /ingresar. El <h1> es el de ErrorPage («Tu sesión venció»); la pestaña lleva el nombre de la pantalla en el mapa
 * del sitio («Sesión vencida»).
 * TODO(N-208, X-09): el manejo global del 401 trae acá con `?volver=<ruta de origen>`; lo escrito en un formulario
 * se conserva en sessionStorage.
 */
export default function SessionExpiredPage() {
  const [parametros] = useSearchParams();
  const volver = destinoSeguro(parametros.get('volver'));
  useTituloDocumento('Sesión vencida');
  return (
    <>
      <ErrorPage
        tipo="sesion-vencida"
        rutaIngreso={volver ? `/ingresar?volver=${encodeURIComponent(volver)}` : '/ingresar'}
      />
      <p className={styles.nota}>Página provisoria. Pantalla de Nico (N-208).</p>
    </>
  );
}

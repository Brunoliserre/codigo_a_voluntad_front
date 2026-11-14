import { useSearchParams } from 'react-router-dom';
import ErrorPage from '../components/ErrorPage/ErrorPage.jsx';
import useTituloDocumento from '../layout/useTituloDocumento.js';
import styles from './PlaceholderPage.module.css';

/**
 * Sesión vencida (D9, N-208), provisoria. Recibe la ruta de origen en `?volver=` y se la pasa a Ingresar.
 * TODO(N-208, X-09): el manejo global del 401 trae acá con `?volver=<ruta de origen>`; lo escrito en un formulario
 * se conserva en sessionStorage.
 */
export default function SessionExpiredPage() {
  const [parametros] = useSearchParams();
  const volver = parametros.get('volver');
  useTituloDocumento('Tu sesión venció');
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

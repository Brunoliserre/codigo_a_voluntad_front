import { useParams } from 'react-router-dom';
import useTituloDocumento from '../../layout/useTituloDocumento.js';
import ConfirmApplication from './ConfirmApplication.jsx';

/**
 * Ruta /proyectos/:id/postular/:perfilId (N-204, D8). Solo persona colaboradora (RutaPrivada, X-09). Pone el título de
 * la pestaña y le pasa a la pantalla los parámetros de la ruta; la pantalla está en ConfirmApplication.jsx.
 */
export default function ConfirmApplicationPage() {
  const { id, perfilId } = useParams();
  useTituloDocumento('Confirmación de postulación');
  return <ConfirmApplication proyectoId={id} perfilId={perfilId} />;
}

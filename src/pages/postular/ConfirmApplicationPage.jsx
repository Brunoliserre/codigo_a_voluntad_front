import { useParams } from 'react-router-dom';
import { useEnMuestra } from '../../catalogo/enMuestra.js';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import ConfirmApplication from './ConfirmApplication.jsx';

/**
 * Ruta /proyectos/:id/postular/:perfilId (N-204, D8). Solo persona colaboradora (RutaPrivada, X-09). Pone el título de
 * la pestaña (no en una muestra de /catalogo, que ya tiene la suya) y le pasa a la pantalla los parámetros de la
 * ruta; la pantalla está en ConfirmApplication.jsx.
 */
export default function ConfirmApplicationPage() {
  const { id, perfilId } = useParams();
  const enMuestra = useEnMuestra();
  return (
    <>
      <TituloDePestana titulo={enMuestra ? null : 'Confirmación de postulación'} />
      <ConfirmApplication proyectoId={id} perfilId={perfilId} />
    </>
  );
}

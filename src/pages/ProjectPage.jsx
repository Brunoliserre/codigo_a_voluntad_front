import { useParams } from 'react-router-dom';
import ProjectView from './proyecto/ProjectView.jsx';

/**
 * Ruta /proyectos/:id (decisión 23: una sola ruta, las secciones van por hash). Lee el id y dibuja la pantalla de
 * src/pages/proyecto/ (N-203), que también usa /catalogo con un id fijo.
 */
export default function ProjectPage() {
  const { id } = useParams();
  return <ProjectView id={id} />;
}

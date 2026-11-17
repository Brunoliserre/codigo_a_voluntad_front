import { Link, Outlet, useParams } from 'react-router-dom';
import SectionNav from '../layout/SectionNav.jsx';
import CabeceraDeGestion from './mis-proyectos/CabeceraDeGestion.jsx';
import styles from './PlaceholderPage.module.css';
import marco from './ProjectManagementLayout.module.css';

/**
 * Marco de la gestión de un proyecto (decisión 6, mapa del sitio regla 4): una ruta por sección y la sección elegida
 * en el <Outlet />. Provisorio: las secciones las construyen Tomás y Bruno (fichas de N-114 y N-115).
 */
export default function ProjectManagementLayout() {
  const { id } = useParams();
  const base = `/mis-proyectos/${encodeURIComponent(id)}`;
  const secciones = [
    { texto: 'Postulaciones', ruta: `${base}/postulaciones` },
    { texto: 'Perfiles y búsquedas', ruta: `${base}/perfiles` },
    { texto: 'Equipo y contactos', ruta: `${base}/equipo` },
    { texto: 'Avance y logros', ruta: `${base}/avance` },
    { texto: 'Editar proyecto', ruta: `${base}/editar` },
  ];
  return (
    <>
      <CabeceraDeGestion />
      <SectionNav etiqueta="Secciones del proyecto" items={secciones} />
      <Outlet />
      <p className={styles.nota}>
        <Link to={`/proyectos/${encodeURIComponent(id)}`} className={marco.enlacePublico}>
          Ver la página pública del proyecto
        </Link>
      </p>
    </>
  );
}

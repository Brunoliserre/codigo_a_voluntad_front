import { Outlet } from 'react-router-dom';
import SectionNav from '../layout/SectionNav.jsx';

// N-205: Mi actividad tiene una ruta por sección. Mensajes no es una sección: es un destino propio (decisión 22).
const SECCIONES = [
  { texto: 'Mis postulaciones', ruta: '/mi-actividad/postulaciones' },
  { texto: 'Mis colaboraciones', ruta: '/mi-actividad/colaboraciones' },
];

/** Marco de Mi actividad: las secciones arriba y la sección elegida en el <Outlet />. Lo completa Nico en N-205. */
export default function MyActivityLayout() {
  return (
    <>
      <SectionNav etiqueta="Secciones de Mi actividad" items={SECCIONES} />
      <Outlet />
    </>
  );
}

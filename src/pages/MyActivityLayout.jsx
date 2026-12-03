import { Outlet } from 'react-router-dom';
import SectionNav from '../layout/SectionNav.jsx';

// N-205: Mi actividad tiene una ruta por sección (U1), cada una con su propio <h1>. Mensajes no es una sección: es
// un destino propio (decisión 22). Mis colaboraciones es de Tomás; su lugar en la navegación ya está.
const SECCIONES = [
  { texto: 'Mis postulaciones', ruta: '/mi-actividad/postulaciones' },
  { texto: 'Mis colaboraciones', ruta: '/mi-actividad/colaboraciones' },
];

/**
 * Marco de Mi actividad: las secciones arriba (enlaces reales, la actual con aria-current) y la sección elegida en
 * el <Outlet />. No lleva <h1>: lo pone cada sección, así hay uno solo por pantalla. Los contadores no van en la
 * navegación: salen de la lista de cada sección (U6) y la navegación no la tiene.
 */
export default function MyActivityLayout() {
  return (
    <>
      <SectionNav etiqueta="Secciones de Mi actividad" items={SECCIONES} />
      <Outlet />
    </>
  );
}

import SectionNav from '../layout/SectionNav.jsx';
import useSeccionActiva from '../layout/useSeccionActiva.js';
import PlaceholderPage from './PlaceholderPage.jsx';

// Decisión 23: una sola ruta. Las secciones van por hash; #perfiles es la de entrada.
const SECCIONES = [
  { id: 'perfiles', texto: 'Perfiles' },
  { id: 'equipo', texto: 'Equipo' },
  { id: 'avance', texto: 'Avance y logros' },
];
const IDS = SECCIONES.map((seccion) => seccion.id);

/**
 * Página de proyecto provisoria. Ya muestra cómo se arma la navegación por secciones (N-203 la completa): en
 * escritorio, el índice de anclas con todas las secciones a la vista; en el celular, pestañas con el hash en la URL
 * y una sección por vez.
 */
export default function ProjectPage() {
  const { activa, unaPorVez } = useSeccionActiva(IDS);
  return (
    <PlaceholderPage
      titulo="Página de proyecto"
      descripcion="Datos del proyecto, perfiles con su cupo y quién ocupa cada lugar, equipo, avance y enlaces al repositorio y al sitio."
      responsable="Nico"
      item="N-203"
    >
      <SectionNav modo="anclas" etiqueta="Secciones del proyecto" items={SECCIONES} />
      {SECCIONES.map(({ id, texto }) => (
        <section
          key={id}
          id={id}
          aria-labelledby={`titulo-${id}`}
          hidden={unaPorVez && activa !== id}
        >
          <h2 id={`titulo-${id}`}>{texto}</h2>
          <p>Sección provisoria.</p>
        </section>
      ))}
    </PlaceholderPage>
  );
}

import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import ProjectCard from '../../components/ProjectCard/ProjectCard.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { Link } from 'react-router-dom';
import { useProyectos } from '../../api/proyectos.js';
import { FILTROS_DE_DESTACADOS, LIMITE_DE_DESTACADOS } from './destacados.js';
import LandingSection from './LandingSection.jsx';
import styles from './FeaturedProjects.module.css';

const ENLACE_A_EXPLORAR = { texto: 'Ver todos los proyectos', ruta: '/proyectos' };

/**
 * Proyectos destacados de la portada: «Búsquedas abiertas». Qué es un destacado está en destacados.js: los activos
 * que reciben postulaciones, los más recientes primero, hasta 3 (useProyectos con `aceptaPostulaciones: true`).
 *
 * Estados: cargando (Skeleton de tarjetas), con datos (ProjectCard en una grilla), vacío (EmptyState con el camino a
 * Explorar) y error (Banner con «Reintentar»: la frase sale de `error.frase`, también si la API responde 403 o 404).
 *
 * Props
 * - `nivelTitulo`  nivel del encabezado de la sección. Las tarjetas bajan un nivel más (hasta h4, el tope de
 *                  ProjectCard). Por defecto 2.
 */
export default function FeaturedProjects({ nivelTitulo = 2 }) {
  const { data, isPending, isError, error, refetch, isFetching } =
    useProyectos(FILTROS_DE_DESTACADOS);
  const proyectos = data?.resultados ?? [];
  const vacio = !isPending && data !== undefined && proyectos.length === 0;
  const conError = !isPending && isError && data === undefined;

  return (
    <LandingSection
      titulo="Búsquedas abiertas"
      nivel={nivelTitulo}
      bajada="Los más recientes entre los proyectos que reciben postulaciones."
      enlace={vacio ? undefined : ENLACE_A_EXPLORAR}
    >
      <Skeleton
        cargando={isPending}
        etiqueta="Cargando proyectos…"
        forma="lista"
        cantidad={LIMITE_DE_DESTACADOS}
      >
        {conError && (
          <Banner
            titulo="No pudimos cargar los proyectos"
            onReintentar={() => refetch()}
            reintentando={isFetching}
          >
            {error?.frase}
          </Banner>
        )}
        {vacio && (
          <EmptyState
            titulo="Por ahora ningún proyecto recibe postulaciones"
            descripcion="Podés mirar todos los proyectos, también los que ya no buscan gente."
            nivel={nivelTitulo + 1}
          >
            <Button as={Link} to="/proyectos" variante="principal">
              Ver todos los proyectos
            </Button>
          </EmptyState>
        )}
        {proyectos.length > 0 && (
          <ul className={styles.grilla}>
            {proyectos.map((proyecto) => (
              <li key={proyecto.id}>
                <ProjectCard proyecto={proyecto} nivelTitulo={Math.min(4, nivelTitulo + 1)} />
              </li>
            ))}
          </ul>
        )}
      </Skeleton>
    </LandingSection>
  );
}

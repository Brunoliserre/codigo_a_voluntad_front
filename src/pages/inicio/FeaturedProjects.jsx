import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import ProjectCard, { ListaDeProyectos } from '../../components/ProjectCard/ProjectCard.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { Link } from 'react-router-dom';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import { useProyectos } from '../../api/proyectos.js';
import { FILTROS_DE_DESTACADOS, LIMITE_DE_DESTACADOS } from './destacados.js';
import { fraseDeLaPortada } from './fraseDeLaPortada.js';
import LandingSection from './LandingSection.jsx';
import styles from './FeaturedProjects.module.css';

// «Ver todos los proyectos» lleva al mapa en cualquier ancho (pedido de Nico): sin `vista`, en el celular Explorar
// abriría en la lista (decisión 74).
const RUTA_A_EXPLORAR = '/proyectos?vista=mapa';
const ENLACE_A_EXPLORAR = { texto: 'Ver todos los proyectos', ruta: RUTA_A_EXPLORAR };

/**
 * Proyectos destacados de la portada: «Búsquedas abiertas». Qué es un destacado está en destacados.js: los activos
 * que reciben postulaciones, los más recientes primero, hasta 3 (useProyectos con `aceptaPostulaciones: true`).
 *
 * Estados: cargando (Skeleton de tarjetas), con datos (ProjectCard en una grilla), vacío (EmptyState con el camino a
 * Explorar) y error (Banner con «Reintentar»: la frase sale de `error.frase`, también si la API responde 403 o 404).
 *
 * Sin props: la sección es un <h2> y sus tarjetas, <h3> (hasta h4, el tope de ProjectCard); dentro de una muestra de
 * /catalogo bajan dos niveles.
 */
export default function FeaturedProjects() {
  const nivelDeLasTarjetas = useNivelDeTitulo(3);
  const { data, isPending, isError, error, refetch, isFetching } =
    useProyectos(FILTROS_DE_DESTACADOS);
  const proyectos = data?.resultados ?? [];
  const vacio = !isPending && data !== undefined && proyectos.length === 0;
  const conError = !isPending && isError && data === undefined;

  return (
    <LandingSection
      titulo="Búsquedas abiertas"
      nivel={2}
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
            {fraseDeLaPortada(error)}
          </Banner>
        )}
        {vacio && (
          <EmptyState
            titulo="Por ahora ningún proyecto recibe postulaciones"
            descripcion="Podés mirar todos los proyectos, también los que ya no buscan gente."
            nivel={nivelDeLasTarjetas}
          >
            <Button as={Link} to={RUTA_A_EXPLORAR} variante="principal">
              Ver todos los proyectos
            </Button>
          </EmptyState>
        )}
        {proyectos.length > 0 && (
          <ListaDeProyectos className={styles.grilla}>
            {proyectos.map((proyecto) => (
              <li key={proyecto.id}>
                <ProjectCard proyecto={proyecto} nivelTitulo={Math.min(4, nivelDeLasTarjetas)} />
              </li>
            ))}
          </ListaDeProyectos>
        )}
      </Skeleton>
    </LandingSection>
  );
}

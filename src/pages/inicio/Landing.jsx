import { useId } from 'react';
import useSesion from '../../sesion/useSesion.js';
import FeaturedProjects from './FeaturedProjects.jsx';
import PlatformFigures from './PlatformFigures.jsx';
import ProjectSearch from './ProjectSearch.jsx';
import RoleEntrances from './RoleEntrances.jsx';
import styles from './Landing.module.css';

/**
 * Portada (N-201, ruta `/`). Patrón de ecommerce: portada de tienda (lineamientos, sección 2): buscador arriba,
 * accesos por rol, destacados y cifras reales con su fecha.
 *
 * De arriba hacia abajo:
 *   1. Título, bajada y buscador (lleva a /proyectos?q=…, Explorar).
 *   2. Cifras de la plataforma al día de hoy (D23): `total` de GET /proyectos y GET /colaboradoras.
 *   3. Accesos por rol (D28): sin sesión, registrarse como persona que colabora o como colectivo; con sesión, ir a Mi
 *      actividad / Postulaciones o a Mis proyectos.
 *   4. Proyectos destacados (qué es un destacado: destacados.js) con ProjectCard.
 *
 * Voz (D22): neutra en toda la pantalla, salvo la bajada de la portada, que usa la excepción de marca «los que
 * saben de software».
 *
 * Datos: solo con los hooks de src/api (ninguna llamada suelta). Cada sección que pide datos dibuja su carga, su
 * error y su vacío: si una falla, la portada sigue entera.
 *
 * Esta vista no pone el título de la pestaña ni da foco: lo hace LandingPage. Así /catalogo puede mostrarla varias
 * veces en una página sin que se pisen.
 *
 * Props
 * - `nivelTitulo`  nivel del encabezado de la portada (1 por defecto). Las secciones bajan uno y las tarjetas, otro.
 *                  Solo se cambia en /catalogo, donde la vista ya tiene su <h1> y un <h2> por variante.
 */
export default function Landing({ nivelTitulo = 1 }) {
  const { usuario } = useSesion();
  const idTitulo = useId();
  const Titulo = `h${nivelTitulo}`;
  const nivelSeccion = nivelTitulo + 1;

  return (
    <>
      <section className={styles.hero} aria-labelledby={idTitulo}>
        <div className={styles.ilustracion} aria-hidden="true">
          {/* Dos hojas, en verde y mostaza: son decorativas y toman el color de los tokens. */}
          <svg viewBox="0 0 320 200" focusable="false">
            <path
              className={styles.hojaVerde}
              d="M40 170C40 100 90 50 160 46c-4 70-54 120-120 124z"
            />
            <path className={styles.nervio} d="M46 166c30-40 60-70 108-114" />
            <path
              className={styles.hojaMostaza}
              d="M166 178c20-60 70-90 134-86-10 62-60 100-134 86z"
            />
            <path className={styles.nervio} d="M172 174c40-30 80-55 122-78" />
            <circle className={styles.sol} cx="262" cy="42" r="22" />
            <path className={styles.tallo} d="M20 186h280" />
          </svg>
        </div>
        <div className={styles.texto}>
          <Titulo id={idTitulo} className={styles.titulo}>
            Una red que junta causas con quienes saben programar.
          </Titulo>
          {/* D22: voz neutra en toda la interfaz; esta bajada es la excepción de marca («los que saben de software»). */}
          <p className={styles.bajada}>
            Los colectivos publican sus proyectos, los que saben de software se postulan y, cuando
            hay acuerdo, el equipo trabaja y muestra su avance. Sumate desde el lado que te toque.
          </p>
          <ProjectSearch conAyuda={!usuario} />
        </div>
      </section>

      <PlatformFigures nivelTitulo={nivelSeccion} />
      <RoleEntrances nivelTitulo={nivelSeccion} />
      <FeaturedProjects nivelTitulo={nivelSeccion} />
    </>
  );
}

import { useId } from 'react';
import Encabezado from '../../catalogo/Encabezado.jsx';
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
 *   2. Cifras de la plataforma al día de hoy (N-402): GET /cifras. Si falla, la sección no se muestra.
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
 * Sin props. Los encabezados se escriben con el nivel que tienen en la app (el título <h1>, las secciones <h2>, las
 * tarjetas <h3>); dentro de <MuestraDePantalla> bajan solos (src/catalogo/enMuestra.js).
 */
export default function Landing() {
  const { usuario } = useSesion();
  const idTitulo = useId();

  return (
    <>
      <section className={styles.hero} aria-labelledby={idTitulo}>
        <div className={styles.ilustracion} aria-hidden="true">
          {/* Decisión 93, «Ramas que se unen»: un grafo de git en el que dos ramas, cada una con su hoja (verde y
              la de apoyo), se juntan en un mismo commit. Es decorativa y toma el color de los tokens. */}
          <svg viewBox="0 0 320 200" focusable="false">
            <circle className={styles.sol} cx="160" cy="40" r="22" />
            <path className={styles.suelo} d="M20 186h280" />
            <path className={styles.rama} d="M160 186V150" />
            <path className={styles.rama} d="M160 150C160 126 104 136 104 104" />
            <path className={styles.rama} d="M160 150C160 126 216 136 216 104" />
            <path
              className={styles.hojaVerde}
              d="M104 104C121.5 70.6 80.9 27.7 34 30C36.5 69.7 77.1 112.6 104 104z"
            />
            <path className={styles.nervio} d="M99.8 99.6L46.6 43.3" />
            <path
              className={styles.hojaApoyo}
              d="M216 104C241.6 113.8 283.4 74.4 288 36C242.6 31.2 200.8 70.6 216 104z"
            />
            <path className={styles.nervio} d="M220.3 99.9L275 48.2" />
            <circle className={styles.nodo} cx="104" cy="104" r="7" />
            <circle className={styles.nodo} cx="216" cy="104" r="7" />
            {/* El commit de la unión (merge), relleno; debajo, el anterior en el tronco. */}
            <circle className={`${styles.nodo} ${styles.union}`} cx="160" cy="150" r="9" />
            <circle className={styles.nodo} cx="160" cy="176" r="7" />
          </svg>
        </div>
        <div className={styles.texto}>
          <Encabezado nivel={1} id={idTitulo} className={styles.titulo}>
            Una red que junta causas con quienes saben programar.
          </Encabezado>
          {/* D22: voz neutra en toda la interfaz; esta bajada es la excepción de marca («los que saben de software»). */}
          <p className={styles.bajada}>
            Los colectivos publican sus proyectos, los que saben de software se postulan y, cuando
            hay acuerdo, el equipo trabaja y muestra su avance. Sumate desde el lado que te toque.
          </p>
          <ProjectSearch conAyuda={!usuario} />
        </div>
      </section>

      <PlatformFigures />
      <RoleEntrances />
      <FeaturedProjects />
    </>
  );
}

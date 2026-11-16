import { useId } from 'react';
import { Link } from 'react-router-dom';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import styles from './LandingSection.module.css';

/**
 * Bloque de la portada: una <section> nombrada por su encabezado, con una bajada y un enlace de salida opcionales.
 * Lo usan las secciones de la portada (cifras, accesos, destacados) para tener el mismo ritmo y la misma cabecera.
 *
 * Props
 * - `titulo`        (obligatorio) el encabezado de la sección.
 * - `nivel`         nivel del encabezado en la app, de 2 a 6 (por defecto 2). Dentro de una muestra de /catalogo baja solo.
 * - `tituloOculto`  el encabezado solo lo leen los lectores de pantalla (la sección se explica sola, como las cifras).
 * - `bajada`        una línea debajo del título. Opcional.
 * - `enlace`        `{ texto, ruta }`: enlace de salida a la derecha del título («Ver todos los proyectos»). Opcional.
 * - `children`      el contenido.
 */
export default function LandingSection({
  titulo,
  nivel = 2,
  tituloOculto = false,
  bajada,
  enlace,
  children,
}) {
  const idTitulo = useId();
  const Encabezado = `h${useNivelDeTitulo(Math.min(6, Math.max(2, nivel)))}`;
  return (
    <section className={styles.seccion} aria-labelledby={idTitulo}>
      {tituloOculto ? (
        <Encabezado id={idTitulo} className="visually-hidden">
          {titulo}
        </Encabezado>
      ) : (
        <div className={styles.cabeza}>
          <div className={styles.titulos}>
            <Encabezado id={idTitulo} className={styles.titulo}>
              {titulo}
            </Encabezado>
            {bajada && <p className={styles.bajada}>{bajada}</p>}
          </div>
          {enlace && (
            <Link to={enlace.ruta} className={styles.enlace}>
              {enlace.texto}
            </Link>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

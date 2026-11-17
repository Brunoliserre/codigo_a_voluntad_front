import { useId } from 'react';
import { Link } from 'react-router-dom';
import useSesion from '../sesion/useSesion.js';
import Logo from './Logo.jsx';
import styles from './Footer.module.css';

/**
 * Pie del sitio, en columnas (variante B del boceto, elegida por Nico, sin la franja de abajo):
 *
 * - **Marca**: el logo de la cabecera (Logo.jsx) y «Código a Voluntad», que llevan a la portada, y qué es el sitio.
 * - **En el sitio**: Explorar proyectos y, sin sesión, Crear cuenta e Ingresar. Con sesión queda solo Explorar
 *   proyectos (la cuenta ya está en la cabecera y en la barra inferior).
 * - **Sobre este trabajo**: materia, facultad y grupo.
 *
 * Tres columnas desde 48em; dos entre 30em y 48em (la marca arriba, a todo el ancho); una en el celular, donde los
 * enlaces de «En el sitio» van en fila para que el pie no quede alto. Sin «Volver arriba» ni «Usar el tema del
 * sistema» (pedido de Nico).
 *
 * Títulos de columna: <h2>. El pie va después del <main> y su <h1>, así que sus secciones quedan debajo del título
 * de la página sin saltar niveles (un <h3> sin <h2> antes lo haría en las pantallas que no tienen <h2>), y quien usa
 * lector de pantalla llega a ellas navegando por encabezados. «En el sitio» además nombra al <nav>
 * (aria-labelledby), para que no sea un segundo «navegación» sin nombre al lado de «Principal».
 *
 * Lee la sesión con useSesion(). Va dentro de un Router.
 *
 * Props
 * - `conBarraInferior` hay barra inferior fija en el celular (con y sin sesión): el pie deja abajo su alto
 *                      para que no tape su final. Desde 48em la barra no está y el aire vuelve a lo normal.
 */
export default function Footer({ conBarraInferior = false }) {
  const { usuario } = useSesion();
  const idEnElSitio = useId();

  return (
    <footer className={`${styles.pie} ${conBarraInferior ? styles.conBarra : ''}`}>
      <div className={`contenedor ${styles.grilla}`}>
        <div className={styles.presentacion}>
          <Link to="/" className={styles.marca} aria-label="Código a Voluntad, inicio">
            <Logo />
            <span>Código a Voluntad</span>
          </Link>
          <p className={styles.frase}>
            Junta a colectivos y organizaciones sociales con personas que programan como
            voluntarias.
          </p>
        </div>

        <nav aria-labelledby={idEnElSitio}>
          <h2 id={idEnElSitio} className={styles.titulo}>
            En el sitio
          </h2>
          <ul className={styles.lista}>
            <li>
              <Link to="/proyectos" className={styles.enlace}>
                Explorar proyectos
              </Link>
            </li>
            {!usuario && (
              <>
                <li>
                  <Link to="/registro" className={styles.enlace}>
                    Crear cuenta
                  </Link>
                </li>
                <li>
                  <Link to="/ingresar" className={styles.enlace}>
                    Ingresar
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>

        <div>
          <h2 className={styles.titulo}>Sobre este trabajo</h2>
          <dl className={styles.creditos}>
            <dt className="visually-hidden">Materia</dt>
            <dd>
              <strong>Desarrollo de Software</strong>
            </dd>
            <dt className="visually-hidden">Facultad</dt>
            <dd>UTN Facultad Regional Buenos Aires</dd>
            <dt className="visually-hidden">Grupo</dt>
            <dd>Trabajo práctico del grupo 7</dd>
          </dl>
        </div>
      </div>
    </footer>
  );
}

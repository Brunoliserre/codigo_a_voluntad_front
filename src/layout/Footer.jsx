import SelectorDeTema from '../tema/SelectorDeTema.jsx';
import styles from './Footer.module.css';

/**
 * Pie del sitio: qué es Código a Voluntad, de quién es el trabajo y el selector de tema (N-401). El selector va acá
 * porque el pie está con y sin sesión (decisión 60 de la maqueta). Sin enlaces a páginas que no existen.
 *
 * Props
 * - `conBarraInferior` hay barra inferior fija en el celular (con sesión): el pie deja abajo el alto de la barra
 *                      para que no tape su final. Desde 48em la barra no está y el aire vuelve a lo normal.
 */
export default function Footer({ conBarraInferior = false }) {
  return (
    <footer className={`${styles.pie} ${conBarraInferior ? styles.conBarra : ''}`}>
      <div className="contenedor">
        <p>
          <strong>Código a Voluntad</strong> junta a colectivos y organizaciones sociales con
          personas que programan como voluntarias.
        </p>
        <p>Trabajo práctico de Desarrollo de Software, UTN FRBA, grupo 7.</p>
        <SelectorDeTema />
      </div>
    </footer>
  );
}
